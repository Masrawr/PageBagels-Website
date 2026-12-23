# Supabase: your next setup step

Stripe handles payments. Supabase stores the menu, owner logins and pickup orders. This setup is done once; your dad will make everyday changes in `/admin.html`.

## 1. Create a project

Open the [Supabase dashboard](https://supabase.com/dashboard), create a project, and wait for it to finish provisioning. Save its database password privately; this website does not need that password in its configuration.

Use Supabase's **SQL Editor** for the following steps. Supabase uses PostgreSQL, so you do not need MySQL Workbench, Docker or the Supabase CLI for this guide.

## 2. Install the database and menu

For a **new, empty project**, open each file below on your computer. Copy its entire contents into a new SQL Editor query and click **Run**. Wait for success before continuing:

| Order | File |
| --- | --- |
| 1 | [202611300001_menu_foundation.sql](../supabase/migrations/202611300001_menu_foundation.sql) |
| 2 | [202611300002_admin_options.sql](../supabase/migrations/202611300002_admin_options.sql) |
| 3 | [202612210001_pickup_orders.sql](../supabase/migrations/202612210001_pickup_orders.sql) |
| 4 | [seed.sql](../supabase/seed.sql) |

These are SQL files, not terminal commands. The migrations create tables, permissions and ordering functions. The seed imports the food menu as drafts; it does not publish anything or open pickup.

**Already have a database?** Run only migrations you have not applied, then rerun the seed. Do not reset the database or rerun the original table-creation migrations. Seed batches preserve existing owner edits and fill confirmed prices only where blank. Keep a record of migrations run manually; SQL Editor execution does not populate the Supabase CLI migration history.

After all four files succeed, run this read-only check:

```sql
select count(*) as food_items from public.products;
select count(*) as categories from public.categories;
select id from private.menu_import_batches order by id;
select accepting_until, prep_minutes from public.pickup_settings;
```

A fresh import has **135 food items, 14 categories and four import batches**. Existing edited menus may have different item counts. Pickup starts closed.

## 3. Create your dad's login

1. In **Authentication → Users**, use **Add user → Create new user** to create an email/password account for your dad. Use a strong password and confirm the email through the dashboard's creation controls for this owner account.
2. Copy that account's **User UID**. This is the website login, separate from your Supabase dashboard login.
3. In SQL Editor, replace the placeholder below with that UID and run:

```sql
insert into public.menu_admins (user_id)
values ('PASTE_DADS_USER_ID_HERE'::uuid)
on conflict (user_id) do nothing;
```

Repeat for your own account if you also need menu access. Keep email/password sign-in enabled; disable public signups in Auth settings if you do not need them. Customers check out as guests.

Use an account with an established password. The website currently has sign-in only, with no invitation-acceptance or password-reset screen; do not rely on an invitation link to finish this setup. Handle owner password changes through Supabase administration until a recovery flow is added.

## 4. Add the project settings

In this website's folder, create `.env` from [.env.example](../.env.example) **only if `.env` does not already exist**. Preserve any Stripe values you have already entered. On macOS/Linux, this command copies without replacing an existing file:

```sh
cp -n .env.example .env
```

Open `.env` in your editor. Use the project's **Connect** dialog for the project URL and **Settings → API Keys** for the keys. Fill in:

| Setting | What to copy |
| --- | --- |
| `SUPABASE_URL` | HTTPS project URL, not the dashboard URL or database connection string |
| `SUPABASE_PUBLISHABLE_KEY` | Key starting `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | Key starting `sb_secret_`; server only |
| `SITE_URL` | Keep `http://localhost:8080` while testing locally |

All Supabase values must belong to the same project. This application expects the new publishable/secret keys, not the legacy `anon`/`service_role` JWTs. [Supabase key instructions](https://supabase.com/docs/guides/getting-started/api-keys).

**Leave `supabase-config.js` blank.** The Node server supplies the public URL and publishable key automatically. Never put the server secret, database password or Stripe secret in browser files, GitHub or chat. `.env` is already ignored by Git; production values go in the hosting service's private environment settings.

## 5. Start and publish one item

With Node.js 22.13+ installed, run in this folder:

```sh
npm ci
npm run setup:check
npm run build
npm start
```

The checker reports missing settings without showing their values. It only checks format/presence, not connectivity or permissions. It exits with code 1 until all required settings have valid formats; missing payment settings are expected until the Stripe connection step and do not prevent menu setup. Restart `npm start` after changing `.env`; stop the old server with Ctrl+C first.

1. Open **http://localhost:8080/admin.html** and sign in with the account from step 3.
2. Select one item. Check its ingredients, price, portions, required choices and extra charges. The supplied import contains 33 confirmed base prices; the other 102 items still need base or portion pricing.
3. Mark it available and **Save as draft**. Resolve its review notes, then **Approve transcription**.
4. In the category controls, check **Published** for its category and **Save category**.
5. Select the item again and **Publish reviewed item**. Refresh **http://localhost:8080** to verify it appears.

Blank prices mean unknown; `0` means genuinely free/included. Unpriced optional extras should be priced or made unavailable before selling. Special Sandwiches include a roll, with **+$3 for either a wrap or hero**. Do not change this to the conflicting printed surcharge.

For later changes, your dad can use **Update price / availability** on a published item without editing code or redeploying. Full recipe edits return the item to draft for review. Checkout validates current database prices even if a customer has an older menu open.

## If something does not work

| What you see | What to check |
| --- | --- |
| Local review / Supabase not connected | Fill `.env`, run `setup:check`, restart Node, then refresh. Do not double-click `index.html`. |
| Connection or API error | Project is active; URL and both keys come from that project; all migrations succeeded. |
| Login rejected | Correct email/password, email confirmed, password sign-in enabled. |
| Not an authorized administrator | The Auth user's actual UID was added to `public.menu_admins`. |
| Owner sees items, customers do not | Category published; item available, approved and published; review notes resolved. |
| Menu visible, payment unavailable | Continue to the Stripe connection steps; menu setup alone does not enable payments. |

**Next: [SETUP.md, step 3 — connect your existing Stripe account](SETUP.md#3-connect-your-existing-stripe-account).**
