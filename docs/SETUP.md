# Setup and launch

Do these once. Your dad's daily instructions are in [README.md](../README.md).

## 1. Create the menu database

Create a project at [Supabase](https://supabase.com/dashboard). In its **SQL Editor**, run these files in order:

1. `supabase/migrations/202611300001_menu_foundation.sql`
2. `supabase/migrations/202611300002_admin_options.sql`
3. `supabase/migrations/202612210001_pickup_orders.sql`
4. `supabase/seed.sql`

If the first two migrations are already installed, run only the new pickup migration and the seed. Do not reset an existing database. The seed imports once and preserves existing owner prices and edits; its new price-confirmation batch fills only previously blank prices.

In **Authentication → Users**, create/invite your dad's account. Finish his password setup through Supabase. Copy his user ID, then run:

```sql
insert into public.menu_admins(user_id)
values ('PASTE_DADS_USER_ID_HERE'::uuid);
```

You may add your own account the same way. These accounts can edit the store menu and see customer orders. Disable public account signup if you do not need it. Customers check out as guests.

## 2. Connect the website and publish the menu

Copy `.env.example` to `.env` in this folder. Fill in the following from Supabase's project connection/API key settings:

| Setting | Value |
| --- | --- |
| `SUPABASE_URL` | Your project HTTPS URL |
| `SUPABASE_PUBLISHABLE_KEY` | Public key beginning `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | Server key beginning `sb_secret_`; keep private |
| `SITE_URL` | `http://localhost:8080` for local testing; your exact HTTPS origin when hosted |

Run `npm run build` and `npm start`. Open `/admin.html` and sign in.

Select each item you want to sell. Confirm ingredients, required choices, option charges, prices and availability. Resolve its remaining review notes, approve it, publish its category, then publish the item. A blank price means unavailable for checkout; `0` means genuinely included/free. Optional dressings whose charges were not stated still need confirmation. Missing/cropped prices were not guessed.

The public page reads published items automatically. Updating prices later does not require another website deployment. The public page must be refreshed to fetch the latest menu; checkout always validates current prices again.

## 3. Set up Stripe payments

1. Create the deli's account at [Stripe](https://dashboard.stripe.com/register). Complete business verification and connect the business bank account **inside Stripe**. Never put bank details in this repository.
2. Start in a Stripe sandbox/test environment. Copy its secret API key into `STRIPE_SECRET_KEY` in `.env` or the host's private environment settings.
3. Have the owner/accountant confirm the tax treatment for the items sold online. In Stripe, create an **active, exclusive tax rate** and put its `txr_…` ID in `STRIPE_TAX_RATE_ID`. This implementation applies that one rate to every online item. If items require different tax treatment, keep them unpublished until per-item tax handling is added; do not guess a rate.
4. Enable successful-payment email receipts in Stripe's customer email settings. The website sends the customer's email to Checkout; Stripe sends the receipt when configured.
5. Register a **snapshot webhook** for these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `charge.refunded`

For a hosted site, its endpoint is **`https://YOUR-DOMAIN/api/stripe/webhook`**. Save its signing secret in `STRIPE_WEBHOOK_SECRET`. Test and live endpoints have different signing secrets. The webhook verifies Stripe's signature before recording payments or refunds.

For local testing, install the official [Stripe CLI](https://docs.stripe.com/stripe-cli), log in to your test account, then run:

```sh
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,charge.refunded --forward-to localhost:8080/api/stripe/webhook
```

Copy the listener's signing secret into your private `.env`, then restart `npm start`. Keep the listener running. Test cards belong only in Stripe's test checkout; see [Stripe testing](https://docs.stripe.com/testing).

This uses [Stripe hosted Checkout](https://docs.stripe.com/checkout/quickstart?lang=node). The site does not collect or store card numbers. Tax behavior follows [Stripe tax rates](https://docs.stripe.com/tax/tax-rates). Payment handling follows [Stripe webhooks](https://docs.stripe.com/webhooks).

## 4. Put the site online

Use a Node web-service host. One option is [Render's Node/Express hosting](https://render.com/docs/deploy-node-express-app):

1. Create a **Web Service**, connect the GitHub repository, choose Node.
2. Build command: **`npm ci && npm run build`**. Start command: **`npm start`**.
3. Use Node 22.13+ and a service that stays awake for payment webhooks and orders.
4. Add the `.env.example` settings in the host's **private environment**. Do not upload `.env` to GitHub.
5. Set `SITE_URL` to the exact HTTPS origin, without a trailing slash or path. It must match the site customers open. Use a canonical domain and redirect alternate hostnames to it.
6. If the host is behind a proxy, set `TRUST_PROXY_HOPS` to its documented proxy-hop count so per-customer rate limits use the correct IP. Do not set it blindly to a large value.
7. Add your domain and HTTPS using the host's dashboard, then register the Stripe webhook for that final origin.

The Node server serves only `dist/` as public files. SQL, tests, `.env` and menu source JSON are not deployed as static assets. Local source review works only on a loopback connection in an unconfigured local installation. The public GitHub repo still contains the menu transcription; it must never contain credentials or customer exports.

## 5. Test, then open for customers

Before live orders:

1. Publish one complete item. In the owner dashboard, set preparation time and open pickup. Keep that dashboard visible on the counter device.
2. In Stripe test mode, order that item with a bread choice and an ingredient removed. Check the store price, tax and final total on Stripe's page.
3. Complete the test payment. Confirm it appears **once** in the owner queue with the correct options and removals. Verify the customer's confirmation page.
4. Mark it preparing, ready and collected. Verify status changes on the customer's page.
5. Test cancelling checkout, retrying checkout, pausing pickup, changing a price, and selling an item out. Never prepare an unpaid order.
6. Refund a test payment in Stripe and verify the refund reaches the order record. Monitor failed/retried webhook deliveries in Stripe.
7. Replace test API keys, tax ID and webhook signing secret with the matching **live** values. Complete Stripe activation/bank setup. Restart/redeploy, verify the live endpoint, and do an owner-controlled small live payment/refund before opening broadly.

New pickup checkouts close automatically 12 hours after opening. Previously started checkouts keep their quoted prices for about 31 minutes and can complete after pickup is paused. Preparation time starts after confirmed payment. Estimates are not scheduled pickup reservations.

Orders support up to 30 lines, 25 units per line and $1,000 before tax; larger/catering orders should be arranged by phone. Keep a staff member watching the dashboard. This release has no POS printer, text alerts, background audio alarm, inventory reservation or automatic kitchen acceptance. Refunds are issued in Stripe; the website records them. Keep customer order access limited to authorized owners and use Supabase backups.
