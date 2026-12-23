# Setup and launch

Your next step is **Supabase**. You have reported completing Stripe setup; its connection to this website and successful payment delivery still need verification. Your dad's daily instructions are in [README.md](../README.md).

| Stage | Next action |
| --- | --- |
| Stripe account / Codex connection | Already set up according to you; keep using that account. MCP access is a developer tool, not the website payment connection. |
| Supabase | Create the database, import the menu and create owner logins below. |
| Customer menu | Review and publish the items you want to sell. |
| Website payments | Configure test credentials, tax and webhook; complete a test order and refund. |
| Public launch | Deploy Node with HTTPS, configure live payments, then open pickup. |

## 1. Create the menu database

Follow **[SUPABASE-SETUP.md, steps 1–3](SUPABASE-SETUP.md)**. It gives the exact SQL file order, a read-only import check and instructions for your dad's email/password login. Do not reset an existing database.

## 2. Connect the website and publish the menu

Continue with **[SUPABASE-SETUP.md, steps 4–5](SUPABASE-SETUP.md#4-add-the-project-settings)**. Preserve existing `.env` values, fill in the three Supabase settings, run `npm run setup:check`, start the server and publish one reviewed item. Leave `supabase-config.js` blank; Node generates its public settings.

You can finish menu setup while payments are disabled. Do not open pickup until the payment tests below pass.

## 3. Connect your existing Stripe account

1. Open your existing [Stripe dashboard](https://dashboard.stripe.com). Use the deli's sandbox/test environment first. No second account or Toast subscription is needed for this integration.
2. Put that environment's secret API key in `STRIPE_SECRET_KEY` in `.env` or the host's private environment settings. Use a fresh key if a secret was shared in chat. This hosted Checkout integration does **not** require a Stripe publishable key. Connecting the Stripe plugin/MCP does not fill these application settings.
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

Copy the listener's `whsec_…` signing secret into your private `.env`, then run `npm run setup:check` and restart `npm start` in a second terminal. Keep the listener running during local payments and refunds. Test cards belong only in Stripe's test checkout; see [Stripe testing](https://docs.stripe.com/testing).

Use the API key, tax-rate ID and webhook from the **same Stripe test environment**. A listener signing secret is different from a hosted destination signing secret. Do not create a hosted webhook pointing at `localhost`; use the listener locally and the HTTPS destination once deployed. A generic `stripe trigger` fixture is not a replacement for a real test cart order, because this server requires a matching database order.

This uses [Stripe hosted Checkout](https://docs.stripe.com/checkout/quickstart?lang=node). The site does not collect or store card numbers. Tax behavior follows [Stripe tax rates](https://docs.stripe.com/tax/tax-rates). Payment handling follows [Stripe webhooks](https://docs.stripe.com/webhooks).

## 4. Put the site online

Use a Node web-service host. One option is [Render's Node/Express hosting](https://render.com/docs/deploy-node-express-app):

1. Create a **Web Service**, connect the GitHub repository, choose Node.
2. Build command: **`npm ci && npm run build`**. Start command: **`npm start`**.
3. Use Node 22.13+ and a service that stays awake for payment webhooks and orders.
4. Add the `.env.example` settings in the host's **private environment**. Do not upload `.env` to GitHub. The host cannot read your computer's `.env`; copy the values into its dashboard separately. Do not set `PORT=8080` if the host supplies its own port.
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
7. Pause pickup. Confirm Stripe business verification and bank setup are complete **inside Stripe**, then replace the test secret key, tax ID and webhook signing secret with matching **live** values. Restart/redeploy, verify the live endpoint, and do an owner-controlled small live payment/refund before opening broadly. Keep testing separate from real orders, ideally with a separate Supabase test project. Do not delete real orders to clear a test queue.

New pickup checkouts close automatically 12 hours after opening. Previously started checkouts keep their quoted prices for about 31 minutes and can complete after pickup is paused. Preparation time starts after confirmed payment. Estimates are not scheduled pickup reservations.

Orders support up to 30 lines, 25 units per line and $1,000 before tax; larger/catering orders should be arranged by phone. Keep a staff member watching the dashboard. This release has no POS printer, text alerts, background audio alarm, inventory reservation or automatic kitchen acceptance. Refunds are issued in Stripe; the website records them. Keep customer order access limited to authorized owners and use Supabase backups.
