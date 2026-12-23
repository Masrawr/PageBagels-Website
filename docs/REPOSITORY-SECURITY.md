# Public repository security

The repository is public. Every tracked file and its committed history can be downloaded, even when the website does not display it. Menu transcriptions, review notes, SQL schema and generated seed contain menu/development information, not account credentials; they remain tracked so the project can be rebuilt. Draft/unpublished menu status controls the website, not access to GitHub files. Keep customer/order exports and private business records outside the repository.

## Protections in this checkout

- `.gitignore` excludes environment files, credentials, private keys, local tools, database exports/backups, logs, editor state and OS metadata. `.DS_Store` is removed from Git's index while its local copy remains.
- `.githooks/pre-commit` runs `scripts/check-repo-security.cjs`. It rejects ignored files that were already tracked or force-added, then scans the staged changes with Gitleaks. Missing Gitleaks blocks the commit instead of silently skipping the scan.
- `.githooks/pre-push` scans locally available commit history before a push, including secrets removed by later commits. Both hooks are enabled in this checkout.
- `.gitleaks.toml` extends Gitleaks' default secret rules and explicitly detects Supabase server secret keys. Scanner output is redacted. No secret reports are uploaded.
- `.github/workflows/secret-scan.yml` runs on pushes and pull requests with read-only permissions, complete Git history, a commit-pinned checkout action and a checksum-verified Gitleaks 8.30.1 download. It starts protecting GitHub only after this workflow is committed and pushed. CI reports a leak after a push; the local hook and GitHub push protection are the earlier defenses.
- This checkout uses GitHub's ID-based no-reply address for future commits. This repository-local setting does not alter other repositories, old commit metadata or GitHub account settings.

## New clone setup

Install [Gitleaks](https://github.com/gitleaks/gitleaks#installing) 8.30.1 or newer on your PATH, or place the appropriate verified executable in ignored `.local-tools/gitleaks` (`gitleaks.exe` on Windows). Do not commit the executable. This working copy already has a checksum-verified macOS ARM64 executable there.

Enable the hook for each clone:

```sh
git config --local core.hooksPath .githooks
```

Use your own GitHub no-reply email from your account settings when configuring other clones. Do not copy another contributor's identity. [GitHub's email privacy guidance](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) explains how future commits differ from existing history.

Run checks manually:

```sh
node scripts/check-repo-security.cjs --staged
node scripts/check-repo-security.cjs --history
node --test tests/repo-security.test.cjs
```

The staged check examines the index; stage intended edits before relying on it. History scanning examines locally fetched refs, so fetch other branches/tags when auditing a larger repository. Neither scanning nor ignore rules can guarantee detection of all sensitive information.

## Public browser configuration

`supabase-config.js` deliberately remains tracked as an empty fallback. Leave it blank when using `npm start`: the server generates its response from `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the private environment. Only that URL and **publishable** key go to the browser. Never put a Supabase secret/service-role key, database password, access token, private key or customer export in any browser-delivered file. Ignoring a secret-containing file does not make it safe to ship to browsers. Keep Supabase RLS and owner authorization enabled; hiding admin HTML or SQL source is not an access-control mechanism.

Use `npm run setup:check` for a local check that reports setting names and format status without printing values. It does not verify credentials remotely or replace a secret scan. The Stripe plugin/MCP login is separate from the website's server credentials; never add MCP OAuth tokens to application configuration.

Continue to publish only `dist/`, built by `node scripts/package-static.cjs`. The allowlist keeps drafts, SQL, tests, documentation, security tooling and credentials out of the deployed files. A public GitHub repository still exposes its tracked source separately.

## GitHub settings and existing history

The connected GitHub app could confirm the public repository and main commit, but did not expose secret-scanning/push-protection settings or provide an administration tool to change them. Check **Settings → Code security / Secret protection** and enable secret scanning and push protection where offered. See [GitHub's security settings documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-security-and-analysis-settings-for-your-repository). Optionally require the Repository security check before merging through a branch rule.

In **your account Settings → Emails**, enable email privacy and the setting that blocks command-line pushes exposing your personal email. The repository-local no-reply setting protects future commits from this checkout; it cannot update account-wide settings.

The December 20 audit found no Gitleaks secret matches in the locally available history, whose main tip matched GitHub at the start of the audit. It did find a tracked `.DS_Store` and personal author/committer email metadata. Removing a tracked file only changes the next commit; the previous file and email remain in old commits. No history was rewritten, no credentials were rotated, and no changes were pushed by this audit.

If a real secret is ever exposed, revoke or rotate it first. Then remove it from current files and decide whether a coordinated history cleanup is necessary. Do not rely on `.gitignore`, deleting the latest file, or rewriting history to invalidate a credential. Follow [GitHub's sensitive-data removal guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository); old clones and caches may retain copies.
