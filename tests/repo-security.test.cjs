const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync, spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pagebagels-security-test-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  fs.mkdirSync(path.join(dir, 'scripts'));
  for (const name of ['.gitignore', '.gitleaks.toml', 'scripts/check-repo-security.cjs']) fs.copyFileSync(path.join(root, name), path.join(dir, name));
  const tool = path.join(root, '.local-tools/gitleaks');
  if (fs.existsSync(tool)) {
    fs.mkdirSync(path.join(dir, '.local-tools'));
    fs.symlinkSync(tool, path.join(dir, '.local-tools/gitleaks'));
  }
  const git = (...args) => execFileSync('git', args, {cwd:dir, stdio:'pipe'});
  git('init', '-q');
  git('config', 'core.hooksPath', path.join(dir, 'unused-hooks'));
  git('config', 'user.name', 'Security Test');
  git('config', 'user.email', 'security-test@example.invalid');
  const write = (file, content) => fs.writeFileSync(path.join(dir, file), content);
  const scan = mode => spawnSync(process.execPath, ['scripts/check-repo-security.cjs', mode], {cwd:dir, encoding:'utf8'});
  return {dir, git, write, scan};
}

test('ignore rules protect local secrets while keeping public application source', t => {
  const f = fixture(t);
  for (const name of ['.env', '.env.production', '.aws/credentials', 'secrets/customer.csv', 'exports/orders.csv', 'private/notes.txt', 'backup.dump', 'server.key', '.DS_Store']) {
    assert.equal(spawnSync('git', ['check-ignore', '--quiet', name], {cwd:f.dir}).status, 0, name);
  }
  for (const name of ['.env.example', 'supabase-config.js', 'supabase/seed.sql', 'data/transcription.cjs']) {
    assert.equal(spawnSync('git', ['check-ignore', '--quiet', name], {cwd:f.dir}).status, 1, name);
  }
});

test('force-added ignored files are rejected without exposing their contents', t => {
  const f = fixture(t);
  f.write('.env', 'PRIVATE_NOTE=do-not-print-this-value\n');
  f.git('add', '-f', '.env');
  const result = f.scan('--staged');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ignored\/private file paths/);
  assert.ok(!result.stderr.includes('do-not-print-this-value'));
});

test('ordinary menu source passes the staged scan', t => {
  const f = fixture(t);
  f.write('menu.js', "const menu = ['Bagel', 'Cream Cheese'];\n");
  f.git('add', 'menu.js');
  const result = f.scan('--staged');
  assert.equal(result.status, 0, result.stderr);
});

test('a server secret in an ordinary JS file fails and is redacted', t => {
  const f = fixture(t);
  const fake = ['sb', 'secret', 'TestOnly0123456789AbCdEfGhIjKlMnOp'].join('_');
  f.write('config.js', `const value = '${fake}';\n`);
  f.git('add', 'config.js');
  const result = f.scan('--staged');
  assert.equal(result.status, 1, result.stderr);
  assert.ok(!`${result.stdout}${result.stderr}`.includes(fake));
});

test('history scanning catches a deleted secret from the initial commit', t => {
  const f = fixture(t);
  const fake = ['sb', 'secret', 'HistoryTest0123456789AbCdEfGhIjKlMn'].join('_');
  f.write('config.js', `const value = '${fake}';\n`);
  f.git('add', 'config.js');f.git('commit', '-qm', 'Synthetic fixture');
  f.write('config.js', 'const value = null;\n');
  f.git('add', 'config.js');f.git('commit', '-qm', 'Remove synthetic fixture');
  const result = f.scan('--history');
  assert.equal(result.status, 1, result.stderr);
  assert.ok(!`${result.stdout}${result.stderr}`.includes(fake));
});
