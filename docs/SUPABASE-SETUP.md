# Supabase setup — owner/developer checklist

No Supabase credentials were supplied. No project was created, migration applied remotely, owner enrolled, or production deployment performed. The repository is ready for you to connect to a development Supabase project first.

## 1. Create a development project or start Supabase locally

Use your own Supabase account/project. For local development, install the official Supabase CLI and Docker, then run `supabase start` from this folder. The checked-in `supabase/config.toml` identifies only a local project; it does not select a remote project.

For a fresh local database, `supabase db reset --local` applies the migrations and seed. **This resets that local development database; do not use it on data you need to keep.** Do not run a remote reset or production push as a shortcut.

For a fresh hosted development project, apply these files in order using its SQL editor or your normal migration process:

1. `supabase/migrations/202611300001_menu_foundation.sql`
2. `supabase/migrations/202611300002_admin_options.sql`
3. `supabase/seed.sql`

These are first-install migrations, not scripts to replay against existing tables with the same names. Review conflicts before applying to an established database. The seed itself is replay-safe through `private.menu_import_batches`: each of `historical-photos-v1`, `special-sandwiches-photo-v1` and `breakfast-board-photo-v1` is skipped once imported. This also protects defaults and choices intentionally removed by the owner.

For a database that already imported the original menu, run the updated **`supabase/seed.sql` only** to add the 21 Special Sandwiches and nine breakfast-board drafts. No schema change or reset is needed. Completed batches are skipped. The breakfast batch also adds linked source-review notes to nine existing dishes; unresolved notes hide affected dishes from public reads until the owner resolves them. Review the source differences and new drafts in the owner studio. Running the seed alone does not publish new items.

To change transcription before first import, edit `data/transcription.cjs`, then run `node scripts/build-menu-import.cjs`. After import, use the owner dashboard. A later import revision needs a reviewed migration/diff with a new batch identity; regenerating the same seed will not overwrite owner edits.

## 2. Create and authorize the owner

Create or invite the owner's email/password user through Supabase Auth and finish any required email confirmation/password setup in Supabase. There is no public sign-up control in this app. Disable public self-registration if you do not need customer accounts.

Copy the actual owner's Auth UUID. In the trusted project SQL editor, run:

```sql
insert into public.menu_admins (user_id)
values ('REPLACE_WITH_ACTUAL_OWNER_AUTH_UUID'::uuid);
```

This placeholder is intentionally not a valid credential. Browser users cannot insert, read or modify `menu_admins`; only trusted database administration can enroll or revoke owners. Remove the row to revoke menu access immediately. Authorization is checked against this table on each database request, not against editable user metadata or an email address embedded in JavaScript.

The first release treats each enrolled administrator as a full menu owner. It does not introduce a weaker staff role, customer order access, MFA challenge flow, account recovery UI or order-management screen. Use Supabase's account recovery process. If you require MFA/AAL2 before launch, implement its challenge screen and enforce AAL2 in the authorization helper as a separate tested change.

## 3. Add public configuration

Fill in `supabase-config.js`:

```js
window.PageBagelsConfig = Object.freeze({
  url: 'YOUR_SUPABASE_PROJECT_HTTPS_URL',
  publishableKey: 'YOUR_SB_PUBLISHABLE_KEY'
});
```

Use a key whose actual prefix is `sb_publishable_`. The client deliberately rejects secret keys and legacy JWT-style keys. The URL and publishable key are designed to be public; RLS protects the database. No service-role key, secret key, database password or owner access token belongs in this file, `.env` committed to Git, HTML, build output or browser storage.

The app calls the Supabase password-token, logout, PostgREST table and RPC endpoints directly. Admin access tokens remain only in page memory; refreshing or an expired token requires sign-in again. There is no persisted refresh token. Serve the site over HTTPS in production, configure the Supabase project URL/redirect allowlist for your actual site, and use a private device/session for administration.

Official references: [Supabase API keys](https://supabase.com/docs/guides/api/api-keys), [row-level security](https://supabase.com/docs/guides/database/postgres/row-level-security), [password authentication](https://supabase.com/docs/guides/auth/passwords), [local development](https://supabase.com/docs/guides/local-development).

## 4. Review and publish the menu

Visit `/admin.html`, sign in, and select a product. The dashboard supports names/descriptions, category assignment, availability, base prices, defaults, choice availability/charges, minimum/maximum selections and structured portion fields. It also supports adding a product-specific option group and new menu categories.

- Ingredients start included. One line represents one removable ingredient; do not put an entire sandwich recipe on one line.
- Option group types include bread, cheese, topping, sauce, extra, preparation, filling, side and shape. Assign them only where the owner confirms they apply.
- Enter dollar prices in the form; the database stores integer cents. Blank is `NULL`, not free. Explicitly confirmed free options may be entered as `0`.
- Portion prices are complete prices per unit, replacing the base price. A per-person package multiplies its price by person quantity. A hero multiplies its price by feet. A dozen/tray/platter price multiplies by the number of those units. Serving ranges and pieces per portion are descriptive structured fields, not multipliers.
- An unknown portion unit or minimum quantity blocks quoting that portion. Maximum blank means no menu-specific maximum; the quote interface still caps one line at 999 units as a technical bound.
- Saving a product makes it a draft and resets review approval. Review notes require a nonempty written resolution. Confirm corrected fields have actually been saved before resolving a note.
- Approve the transcription, set availability, publish the category, then publish the item. Missing prices may be visible as pending, but cannot be quoted as zero.
- Global source notes document cropped neighboring panels and deliberate beverage omissions. Product-specific unresolved notes block publication. A new unresolved note also hides an already published item immediately through RLS.

Changes to choices and defaults through the dashboard are atomic. The original seeded groups are owned by a single product, so changing one sandwich's charges does not alter another. If you manually share option groups in SQL, edits to those choices will affect every assignment; this first dashboard assumes product-specific groups.

## 5. Verify security on your development project

Run the local database test harness described in `docs/TESTING.md`. Then test actual Supabase Auth/PostgREST with three sessions: no login, an ordinary authenticated user, and the authorized owner.

Confirm no-login and ordinary users see only published, available, approved products with published categories and resolved item notes. Check direct table requests as well as the UI. Try editing a product and calling each owner RPC as the ordinary account: the writes must fail or affect zero rows. Confirm no client can enroll itself as admin or insert/edit orders/history.

Verify password login, logout, token expiry, revoked admin access, source-note resolution, atomic save rollback, public category hiding, sold-out choices/portions and server quote errors. The automated PostgreSQL tests emulate `auth.uid()` and role claims; they do not replace this real Supabase API integration check.

## 6. Prepare public hosting without exposing drafts

Run `node scripts/package-static.cjs`, then inspect `dist/`. Host **only `dist/`**, not the repository root. The allowlist excludes `data/`, SQL, tests and documentation. The production admin requires authentication and reads draft information through RLS; the localhost-only review fixture is not shipped.

Use an HTTPS static host. Configure a restrictive CSP/security headers appropriate to that host, allowing connections only to your configured Supabase origin and any retained external assets. Avoid adding third-party scripts to the admin page. Add backup/restore procedures and review logs before enabling operational use. No hosting service was selected or configured in this change.

## 7. Keep real ordering separate

The public quote RPC validates current price completeness but never creates an order and always reports `checkout_enabled: false`. Client checkout controls are disabled. No customer contact data is collected.

Before enabling real checkout, implement a trusted service that revalidates the catalog, computes authoritative taxes/fees, creates order/header/default/option snapshots in one transaction, enforces idempotency, integrates the selected provider, verifies signed payment callbacks and handles store acceptance. Never trust client totals or use a quote response alone as permission to fulfill an order. See the architecture document for this boundary. Toast is not selected and no Toast calls or keys exist.
