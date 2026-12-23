# Validation

## December 22, 2026 — Setup handoff after Stripe account setup

- The owner reported completing Stripe setup. This is not evidence that website credentials, webhooks, tax configuration, business activation or bank details have been verified.
- **4 setup-check tests passed**: menu versus payment requirements, invalid key types/origins, test/live classification, and non-disclosure of valid or malformed setting values. Command: `node --test tests/setup.test.cjs`.
- `npm run setup:check` correctly reported missing Supabase and Stripe application settings in the local checkout. It makes no network requests and checks format/presence only; exit code 1 means settings still need attention.
- JavaScript syntax, static packaging and whitespace checks passed. The README, private environment template and setup guides now direct setup through Supabase, menu publication, Stripe test checkout, then hosting/live launch.

No Supabase project, migrations, owner accounts, payment, refund or deployment was changed or tested remotely during this documentation update. Follow [SUPABASE-SETUP.md](SUPABASE-SETUP.md) next. Earlier test runs below remain historical evidence.

## December 21–22, 2026 — Pickup ordering and storefront branding

- **62 automated checks passed**: 26 Node checks (menu, checkout service, HTTP routes and repository security), 14 DOM scenarios and 22 PostgreSQL scenarios. Commands: `npm test`, `npm run test:ui`, `npm run test:db`.
- Payment tests cover authoritative database prices, stable checkout retries, paused pickup, rejected invalid selections, immutable order snapshots, signed-webhook rejection, payment/session/amount matching, refund reconciliation, owner-only controls and denied public order access. Stripe API responses are mocked; no real payment was made.
- Chrome verified the actual local page and read-only owner menu, including Page Special at $11.99. An isolated menu fixture verified adding a $14.99 wrap without bacon, cart contents and contact fields at desktop and 320px width. The fixture did not connect Stripe or change publication data. Upright red lettering was checked after receiving the storefront banner photo.
- 33 base prices now reflect the owner's photo-price approval; 102 products still require base or portion pricing. Cropped values were not inferred. Confirmed-price seed updates preserve non-null owner prices and run only once.
- Production dependency audit reported **0 known vulnerabilities** at the time of the check. Gitleaks found no exposed secrets in the tracked/nonignored source snapshot. JavaScript syntax, HTML IDs/local assets, static packaging and whitespace checks passed.

Remaining launch requirements: connect real Supabase Auth/PostgREST and Stripe test accounts, verify tax treatment, register and test the webhook, review/publish menu items, test a real counter workflow, then configure live accounts and hosting. No deployment, bank connection or live charge occurred. See [SETUP.md](SETUP.md).

## December 20, 2026 — Interaction design

- **6 interaction scenarios passed**: four menu families and category filtering; original card/dialog identity and focus restoration; immediate pending, confirmed save success and failed-save feedback; preserved editor controls and reopening invalid collapsed fields; reduced animation with repeated use, interrupted toggles and reduced-motion/storage restrictions; mobile navigation and bounded elastic dragging.
- **6 existing DOM scenarios and 13 menu logic tests passed**. JavaScript syntax, whitespace checks and static packaging passed; `motion.js` is included in the deployment allowlist.
- Chrome was checked through native UI automation: the actual local owner preview opened, expanded ingredients, accepted removal/choice changes and returned focus on Escape. An isolated temporary public catalog fixture verified filtering, card expansion/return and mobile navigation at 320px. The fixture did not modify source data, Supabase configuration or publication state.
- Save requests were simulated in DOM tests. Real Supabase writes, screen-reader announcements, touch-device behavior and production network latency remain unverified. Immediate feedback is implemented; no measured network response-time guarantee is implied.

## December 20, 2026 — Public repository safeguards

- Gitleaks 8.30.1 with default rules plus a Supabase server-secret rule found no secret matches in the available Git history or the tracked/nonignored working-tree snapshot. GitHub main matched the local HEAD at the start of the audit.
- **5 security tests passed**: private file ignore rules, rejection of force-added ignored files without printing contents, acceptance of ordinary menu code, rejection/redaction of a synthetic server key in JavaScript, and detection of a deleted synthetic secret in initial-commit history.
- `.DS_Store` is untracked locally, the commit/push hooks are enabled, and future commits in this checkout use a GitHub no-reply email. Existing history is unchanged.
- GitHub Actions configuration was prepared with read-only permissions, pinned checkout and checksum-verified Gitleaks. The hosted workflow and GitHub account/repository security settings were not changed or executed remotely.

## December 20, 2026 — Breakfast board

- **13 Node menu tests passed**, including nine new breakfast dishes, nine linked reviews instead of repeated omelets/platters, two-piece stuffed toast with required filling, three-piece pancakes with optional toppings, and breakfast bread/side choices with unconfirmed charges.
- **14 PostgreSQL scenarios passed** with temporary PGlite, including upgrading the 126-product sandwich import to 135 products, adding cross-source product review notes, retaining owner edits/deletions, and enforcing note resolution before publication.
- **6 DOM scenarios passed** with temporary jsdom, including the new source-review text in the existing Western editor, two-piece portion selection, Nutella filling, pending-price feedback and breakfast side controls.
- Changed JavaScript files passed syntax checks. Every previously generated row was compared with a snapshot from before this addition and remained unchanged. The import adds nine products, one category, one source and 34 review notes; totals are 135 products, 14 categories, six sources and 137 notes. `git diff --check` passed.

No live import, publication, deployment or visual browser verification was performed. Photo prices and unconfirmed choices still require owner review. Linked unresolved notes also gate public visibility of affected existing dishes.

## December 20, 2026 — Special Sandwiches

- **11 Node menu tests passed**, including all 21 unique special sandwiches, photo-price references, removable ingredients, required chicken/dressing alternatives, and the confirmed Roll/Wrap/Hero charges of $0/$3/$3.
- **13 PostgreSQL scenarios passed** with temporary PGlite, including upgrading the original 105-product import to 126 products and replaying both batches without changing owner prices, option charges or intentionally removed ingredients.
- **5 DOM scenarios passed** with temporary jsdom, including the Special Sandwiches category, 21 rendered items, ingredient descriptions, switching among bread choices and disabled checkout.
- Changed JavaScript files passed syntax checks. All original rows in the generated JSON were compared against the prior committed import and remained unchanged; the update only adds data. `git diff --check` passed.

These checks run locally with simulated database roles and API data. No live Supabase import, publication, deployment or visual browser verification was performed.

## November 30, 2026 — original foundation

### Verified in that run

- **8 Node menu tests passed:** all 105 imports remain draft/unavailable with null prices, no beverage entries; default inclusion/removal; required and product-specific options; missing versus explicitly free charges; catering units/minimums/serving counts; unavailable variants; quantity limits; no static sample-price/checkout remnants.
- **12 PostgreSQL scenarios passed** using a temporary PGlite instance running the actual migrations and generated seed. Tests cover anonymous/non-admin draft isolation, write denial and admin self-enrollment denial, authorized publication, relationship visibility, missing-price/choice/removal validation, unresolved-review publication rejection, portion bounds, unavailable variants, atomic edits and rollback, option/category creation, audit/history immutability and replay-safe import.
- **4 DOM scenarios passed** using a temporary jsdom installation: local owner review and disabled writes; customization and ingredient removal; owner sign-in UI, save payload conversion to integer cents, escaped database text and session-expiry handling; public unconfigured state and configured catalog rendering.
- JavaScript syntax checks passed. Both HTML pages passed unique-ID, label/ARIA-reference and local-asset checks. The local admin page returned HTTP 200. The static package excludes draft data and contains the referenced assets, including the restored missing hero placeholder.

The PGlite tests execute PostgreSQL, but emulate Supabase's `auth.users`, `auth.uid()` and role claims. They do not exercise the Supabase Auth service or PostgREST HTTP layer. The DOM checks mock authentication/API calls and dialog methods; they are **not** a browser, responsive-layout, focus or screen-reader test.

## Verification limits

The original foundation run could not visually inspect layouts because the browser access host was unavailable. The later interaction-design checks above used native Chrome automation. No real Supabase credentials were provided; real login, session expiry, API grants/default privileges, hosted RLS requests and deployment remain unverified. No real order/payment/provider integration exists or was tested. No photos were copied from the temporary Photos export path; source filenames and transcription provenance are retained.

## Repeatable checks

```sh
node scripts/build-menu-import.cjs
node --test tests/menu.test.cjs
```

Run `node --check` for each root `.js` and `scripts/*.cjs`, plus `scripts/test-database.mjs`.

Optional development-only dependencies (do not ship them):

```sh
npm install --prefix /tmp/pagebagels-check --no-audit --no-fund @electric-sql/pglite jsdom
node scripts/test-database.mjs /tmp/pagebagels-check/node_modules/@electric-sql/pglite/dist/index.js
node scripts/test-ui.cjs /tmp/pagebagels-check/node_modules/jsdom
node scripts/test-interactions.cjs /tmp/pagebagels-check/node_modules/jsdom
```

These harnesses create isolated in-memory test state. They never connect to a Supabase project, create real users, deploy migrations remotely or submit orders. The Node logic tests need no dependencies.

## Before production

1. In a development Supabase project, test no-login, ordinary-authenticated and authorized-owner sessions with the actual Auth/PostgREST endpoints. Check direct table/RPC requests, not only hidden buttons.
2. Confirm public isolation for draft/unavailable products, unpublished categories, unavailable choices/portions, review/source tables and all order history. Verify direct non-admin writes, admin self-enrollment, owner RPC calls and order writes fail.
3. Save an item with defaults, choices and portions; resolve notes; approve; publish its category/item. Check public reads, empty-price behavior and server quote errors. Unpublish/sell out and verify immediate hiding on the next read. Test admin revocation and expired sessions.
4. Test the browser at 320, 375, 768 and 1440 CSS pixels plus 200% zoom. Check long names, option labels, category/editor panels and scrolling. Use keyboard only to navigate the menu, open/close dialogs, uncheck ingredients and choose options; verify focus returns and announcements are useful.
5. Check disabled JavaScript (honest menu-unavailable notice), failed network requests, no matching items, no published menu, empty optional groups, missing prices, required selections, all unavailable portions, quantity errors, duplicate options and unknown IDs.
6. Confirm all transcription, current prices, option applicability and catering minimums with the owner. Resolve uncertain entries before publication. Do not infer allergen safety from ingredient removals.
7. Package with `node scripts/package-static.cjs` and inspect `dist/`: no draft JSON, SQL, credentials, source photos or tests. Host only that directory over HTTPS. Confirm that checkout remains disabled and no customer data is submitted.
