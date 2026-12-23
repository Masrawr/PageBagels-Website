'use strict';

// Local presence/format checks only. Never print values or make account requests.
function checkSetup(env) {
  const checks = [];
  const add = (group, name, value, valid, help) => {
    const status = !value ? 'missing' : valid(value) ? 'format OK' : 'invalid';
    checks.push({group, name, status, help});
  };
  const key = prefix => value => value.startsWith(prefix) &&
    /^[A-Za-z0-9_-]+$/.test(value) && value.length > prefix.length &&
    !/placeholder|replace|your[_-]|paste|example/i.test(value);
  const port = env.PORT || '8080';
  add('Website', 'PORT', port, v => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 65535,
    'Use a port from 1 to 65535; default 8080.');
  add('Website', 'SITE_URL', env.SITE_URL || `http://localhost:${port}`, value => {
    try {
      const url = new URL(value);
      return url.origin === value && (url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)));
    } catch { return false; }
  }, 'Use the exact browser origin, with HTTPS when hosted and no path or trailing slash.');
  if (env.TRUST_PROXY_HOPS) add('Website', 'TRUST_PROXY_HOPS', env.TRUST_PROXY_HOPS,
    v => /^\d+$/.test(v) && Number.isSafeInteger(Number(v)),
    'Use the host-documented proxy-hop count; leave blank locally.');

  add('Menu', 'SUPABASE_URL', env.SUPABASE_URL,
    v => /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(v),
    'Copy the Supabase HTTPS project URL from Connect.');
  add('Menu', 'SUPABASE_PUBLISHABLE_KEY', env.SUPABASE_PUBLISHABLE_KEY, key('sb_publishable_'),
    'Copy the new publishable key from Supabase Settings > API Keys.');
  add('Payments', 'SUPABASE_SECRET_KEY', env.SUPABASE_SECRET_KEY, key('sb_secret_'),
    'Copy the same project\'s new secret key into the private environment only.');
  add('Payments', 'STRIPE_SECRET_KEY', env.STRIPE_SECRET_KEY,
    v => key('sk_test_')(v) || key('sk_live_')(v),
    'Use the Stripe secret API key; start with a sandbox/test key.');
  add('Payments', 'STRIPE_WEBHOOK_SECRET', env.STRIPE_WEBHOOK_SECRET, key('whsec_'),
    'Use the signing secret from stripe listen locally or the hosted webhook destination.');
  add('Payments', 'STRIPE_TAX_RATE_ID', env.STRIPE_TAX_RATE_ID, key('txr_'),
    'Use an active, exclusive, owner-confirmed tax rate from the same Stripe environment.');

  const passed = groups => checks.filter(c => groups.includes(c.group)).every(c => c.status === 'format OK');
  return {
    checks,
    menuConfigured: passed(['Website', 'Menu']),
    paymentConfigured: passed(['Website', 'Menu', 'Payments']),
    stripeMode: env.STRIPE_SECRET_KEY?.startsWith('sk_live_') ? 'live' :
      env.STRIPE_SECRET_KEY?.startsWith('sk_test_') ? 'test' : 'unknown'
  };
}

function formatReport(report) {
  const lines = ['Page Bagels setup check — local configuration only; values are never displayed.'];
  let group;
  for (const check of report.checks) {
    if (group !== check.group) { group = check.group; lines.push(`\n${group}`); }
    lines.push(`  ${check.name}: ${check.status}`);
    if (check.status !== 'format OK') lines.push(`    ${check.help}`);
  }
  lines.push(`\nMenu settings: ${report.menuConfigured ? 'format complete' : 'incomplete'}.`,
    `Payment settings: ${report.paymentConfigured ? 'format complete' : 'incomplete'}. Stripe mode: ${report.stripeMode}.`,
    'No network checks or account changes were made. Format OK does not prove a key works.',
    'Next: docs/SUPABASE-SETUP.md, then docs/SETUP.md step 3.',
    'Still verify migrations, owner login, menu publication, tax, webhook delivery and a full test order/refund.');
  return lines.join('\n');
}

if (require.main === module) {
  const report = checkSetup(process.env);
  console.log(formatReport(report));
  process.exitCode = report.paymentConfigured ? 0 : 1;
}

module.exports = {checkSetup, formatReport};
