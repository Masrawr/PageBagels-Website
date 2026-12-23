const test = require('node:test');
const assert = require('node:assert/strict');
const {checkSetup, formatReport} = require('../scripts/check-setup.cjs');

// Deliberately nonfunctional fixture values, never credentials.
const menu = {SUPABASE_URL:'https://fixture.supabase.co', SUPABASE_PUBLISHABLE_KEY:'sb_publishable_LOCAL_ONLY'};
const payment = {SUPABASE_SECRET_KEY:'sb_secret_LOCAL_ONLY', STRIPE_SECRET_KEY:'sk_test_LOCAL_ONLY',
  STRIPE_WEBHOOK_SECRET:'whsec_LOCAL_ONLY', STRIPE_TAX_RATE_ID:'txr_LOCAL_ONLY'};

test('setup distinguishes a browsable menu from configured payment settings', () => {
  assert.equal(checkSetup({}).menuConfigured, false);
  const report = checkSetup(menu);
  assert.equal(report.menuConfigured, true);
  assert.equal(report.paymentConfigured, false);
  assert.equal(checkSetup({...menu, ...payment}).paymentConfigured, true);
  assert.match(formatReport(report), /No network checks/);
});

test('setup rejects wrong key types, placeholders and unsafe site origins', () => {
  for (const values of [
    {SUPABASE_PUBLISHABLE_KEY:'sb_secret_LOCAL_ONLY'},
    {SUPABASE_SECRET_KEY:'legacy-jwt'},
    {STRIPE_SECRET_KEY:'pk_test_LOCAL_ONLY'},
    {STRIPE_WEBHOOK_SECRET:'whsec_PASTE_HERE'},
    {SITE_URL:'http://store.example'},
    {SITE_URL:'https://store.example/path'},
    {SITE_URL:'https://store.example/'},
    {PORT:'not-a-port'},
    {TRUST_PROXY_HOPS:'-1'}
  ]) assert.equal(checkSetup({...menu, ...payment, ...values}).paymentConfigured, false);
});

test('setup reports live mode without claiming verified payment readiness', () => {
  const report = checkSetup({...menu, ...payment, STRIPE_SECRET_KEY:'sk_live_LOCAL_ONLY', SITE_URL:'https://store.example'});
  assert.equal(report.stripeMode, 'live');
  assert.equal(report.paymentConfigured, true);
  assert.match(formatReport(report), /Format OK does not prove a key works/);
});

test('setup report never exposes supplied values, including malformed values', () => {
  const env = {...menu, ...payment, SITE_URL:'private-url-with-secret', PORT:'private-invalid-port'};
  const output = formatReport(checkSetup(env));
  for (const value of Object.values(env)) assert.equal(output.includes(value), false);
  const malformed = formatReport(checkSetup({...env, STRIPE_SECRET_KEY:'sensitive\nlog injection'}));
  assert.equal(malformed.includes('sensitive'), false);
  assert.equal(malformed.includes('log injection'), false);
});
