# Validation — November 30, 2026

## Verified in this run

- **8 Node menu tests passed:** all 105 imports remain draft/unavailable with null prices, no beverage entries; default inclusion/removal; required and product-specific options; missing versus explicitly free charges; catering units/minimums/serving counts; unavailable variants; quantity limits; no static sample-price/checkout remnants.
- **12 PostgreSQL scenarios passed** using a temporary PGlite instance running the actual migrations and generated seed. Tests cover anonymous/non-admin draft isolation, write denial and admin self-enrollment denial, authorized publication, relationship visibility, missing-price/choice/removal validation, unresolved-review publication rejection, portion bounds, unavailable variants, atomic edits and rollback, option/category creation, audit/history immutability and replay-safe import.
- **4 DOM scenarios passed** using a temporary jsdom installation: local owner review and disabled writes; customization and ingredient removal; owner sign-in UI, save payload conversion to integer cents, escaped database text and session-expiry handling; public unconfigured state and configured catalog rendering.
- JavaScript syntax checks passed. Both HTML pages passed unique-ID, label/ARIA-reference and local-asset checks. The local admin page returned HTTP 200. The static package excludes draft data and contains the referenced assets, including the restored missing hero placeholder.

The PGlite tests execute PostgreSQL, but emulate Supabase's `auth.users`, `auth.uid()` and role claims. They do not exercise the Supabase Auth service or PostgREST HTTP layer. The DOM checks mock authentication/API calls and dialog methods; they are **not** a browser, responsive-layout, focus or screen-reader test.

## Verification limits

The browser access host was unavailable, so this run could not visually inspect desktop/mobile layouts or perform browser interaction checks. No real Supabase credentials were provided; real login, session expiry, API grants/default privileges, hosted RLS requests and deployment remain unverified. No real order/payment/provider integration exists or was tested. No photos were copied from the temporary Photos export path; source filenames and transcription provenance are retained.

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
```

Both harnesses create isolated in-memory test state. They never connect to a Supabase project, create real users, deploy migrations remotely or submit orders. The Node logic tests need no dependencies.

## Before production

1. In a development Supabase project, test no-login, ordinary-authenticated and authorized-owner sessions with the actual Auth/PostgREST endpoints. Check direct table/RPC requests, not only hidden buttons.
2. Confirm public isolation for draft/unavailable products, unpublished categories, unavailable choices/portions, review/source tables and all order history. Verify direct non-admin writes, admin self-enrollment, owner RPC calls and order writes fail.
3. Save an item with defaults, choices and portions; resolve notes; approve; publish its category/item. Check public reads, empty-price behavior and server quote errors. Unpublish/sell out and verify immediate hiding on the next read. Test admin revocation and expired sessions.
4. Test the browser at 320, 375, 768 and 1440 CSS pixels plus 200% zoom. Check long names, option labels, category/editor panels and scrolling. Use keyboard only to navigate the menu, open/close dialogs, uncheck ingredients and choose options; verify focus returns and announcements are useful.
5. Check disabled JavaScript (honest menu-unavailable notice), failed network requests, no matching items, no published menu, empty optional groups, missing prices, required selections, all unavailable portions, quantity errors, duplicate options and unknown IDs.
6. Confirm all transcription, current prices, option applicability and catering minimums with the owner. Resolve uncertain entries before publication. Do not infer allergen safety from ingredient removals.
7. Package with `node scripts/package-static.cjs` and inspect `dist/`: no draft JSON, SQL, credentials, source photos or tests. Host only that directory over HTTPS. Confirm that checkout remains disabled and no customer data is submitted.
