/* Requires Gitleaks on PATH or in ignored .local-tools/. Never prints secret values. */
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync, execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const mode = process.argv[2] || '--staged';
if (!['--staged', '--history'].includes(mode)) {
  console.error('Usage: node scripts/check-repo-security.cjs [--staged|--history]');
  process.exit(2);
}

// .gitignore alone cannot protect files already tracked or force-added with git add -f.
const ignored = execFileSync('git', ['ls-files', '--cached', '--ignored', '--exclude-standard', '-z'], {cwd:root, encoding:'utf8'})
  .split('\0').filter(Boolean);
if (ignored.length) {
  console.error('Blocked: ignored/private file paths are still tracked:');
  ignored.forEach(file => console.error(`  ${JSON.stringify(file)}`));
  console.error('Untrack these files with git rm --cached; keep private local copies outside Git.');
  process.exit(1);
}

const localTool = path.join(root, '.local-tools', process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks');
const scanner = fs.existsSync(localTool) ? localTool : 'gitleaks';
const args = ['git', '--config', path.join(root, '.gitleaks.toml'), '--redact', '--no-banner', '--no-color',
  ...(mode === '--history' ? ['--log-opts=--all --full-history --root'] : ['--pre-commit', '--staged']), root];
const result = spawnSync(scanner, args, {cwd:root, stdio:'inherit'});
if (result.error) {
  console.error('Gitleaks is required. See docs/REPOSITORY-SECURITY.md for installation.');
  process.exit(2);
}
process.exit(result.status === null ? 2 : result.status);
