# Pickup ordering architecture

The browser handles menu selection. Supabase holds the menu and immutable order-item snapshots. The Node service creates Stripe Checkout sessions and verifies payments. The owner dashboard reads paid orders through authenticated database RPCs.

## Price and payment flow

1. The public menu reads only published, available, approved items from Supabase, with published categories and resolved product review notes.
2. The cart submits product, portion, choice and removal IDs plus quantity and pickup contact details. Browser prices and names are not accepted as authoritative.
3. `prepare_pickup_order` runs only for the server role. It locks the menu during validation, calls `quote_menu_item`, and snapshots names, portions, included/removed ingredients, options and prices in one database transaction. Retry keys are serialized and bound to their original payload.
4. Stripe Checkout receives the stored line prices and the configured exclusive tax rate. A stable Stripe idempotency key prevents retries from creating another session for the same order. Contact information stays out of browser storage.
5. A signed Stripe webhook retrieves the Checkout Session from Stripe, verifies paid status/currency, and records payment only if session, subtotal, tax and total match the order. Repeated events do not reset order progress.
6. The confirmation page independently retrieves verified status through the server. Visiting a success URL cannot mark an order paid. Its response contains only order number, status, total/refund amount and estimated time, not contact data or item details.
7. Only paid orders enter the authenticated owner queue. Owners move them through accepted → preparing → ready → completed, or cancel. Full refunds received from Stripe mark the order refunded/cancelled. Partial refunds are displayed; refunds cannot be initiated by the public API.

The older `quote_menu_item` response still has `checkout_enabled: false`: a standalone quote is not payment authorization. The new `/api/checkout` service is the only path to a paid pickup order.

## Operations

- Pickup starts closed. An owner opens it for a 12-hour window and chooses a preparation estimate. Pausing stops new order creation, but already reserved checkout sessions can still complete for about 31 minutes.
- Orders are paid before kitchen preparation. This release does not reserve limited inventory or require separate staff acceptance before payment. Staff must keep availability accurate and refund any order they cannot fulfill.
- The owner queue polls every 15 seconds while its tab is visible. No printer, text notification or background alarm is connected. Use a dedicated counter screen.
- Stripe handles card entry and configured email receipts. The store handles fulfillment and refunds. No delivery charge, marketplace commission or application markup is added by this code; Stripe processing fees still apply to the merchant.
- One owner-confirmed exclusive Stripe tax rate applies to all online items. Different product tax classes require an extension before those products are enabled online.

## Access and hosting

`SUPABASE_SECRET_KEY`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are private server environment values. The browser receives only the Supabase URL and publishable key. Owner authentication tokens stay in page memory, and server/SQL authorization is independent of UI controls.

Customer order tables have no public read or write access. Payment functions are executable only by `service_role`; owner operations check `private.is_admin()`. Snapshot rows cannot be edited after creation. Owner accounts should be limited to trusted staff, with backups and periodic review of access and order retention.

The Node server serves an explicit `dist/` allowlist, with security headers and same-origin checkout requests. Rate limits are in memory for one server instance. Set trusted proxy hops correctly; a multi-instance deployment should use a shared limiter before scaling. Stripe webhook failures return errors so Stripe can retry.

Local read-only menu preview is restricted to an unconfigured local origin and loopback connection. It never becomes a hosted public fallback for draft menu items.

The Stripe plugin/MCP connection is for development assistance only; the website authenticates separately with its private environment settings. Hosted Checkout needs a server secret key, webhook signing secret and tax-rate ID, but no Stripe publishable key in this implementation.

Run `npm run setup:check` to check local setting formats without printing values or contacting either provider. It is not a connectivity or launch-readiness test. Start with [SUPABASE-SETUP.md](SUPABASE-SETUP.md), then [SETUP.md](SETUP.md) for payment testing and deployment.
