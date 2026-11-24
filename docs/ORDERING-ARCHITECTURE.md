# Production ordering plan — not implemented

Prepared November 24, 2026, for the December 31, 2026 target. Phase 1 is a browser-only demo. The recommendations below are design proposals; no service, POS purchase, provider account, payment integration, or admin route has been provisioned.

## Existing architecture and smallest practical evolution

The existing site is one HTML page, one stylesheet, a small vanilla-JavaScript interaction script, and a local illustration. Menu content originally lived in HTML. The demo adds a provider-neutral menu data file, pure cart rules, and a UI adapter. Keep this frontend. There is no need to migrate it to React to accept orders.

If you choose a custom system, start with one small Node.js service serving same-origin JSON endpoints alongside the static site, and one relational database. SQLite can work on one persistent server with tested backups; managed PostgreSQL is a better fit for multiple service instances or ephemeral hosting. Choose the host before the database. Avoid queues/microservices as separate infrastructure initially: a database-backed outbox and a worker in the same deployment can provide durable retries.

```mermaid
flowchart LR
    Customer[Existing vanilla JS site] --> API[Node service: validate and quote]
    API --> DB[(Menu, orders, payments, outbox)]
    API --> Pay[Provider hosted payment page]
    Pay --> Hook[Verified payment webhook]
    Hook --> DB
    DB --> Staff[Authenticated store dashboard]
    DB --> Worker[Notification worker]
    Worker --> Notify[Store alert provider]
    Worker -. approved access only .-> Toast[Optional Toast adapter]
```

## Secure order and payment flow

1. The browser requests the current published menu and operating state. Treat the local cart as a draft only. Submit product IDs, modifier IDs, quantities, customer fields, and requested pickup time, not authoritative prices.
2. The server validates request size/schema, available products, required options, valid combinations, stock, ordering enablement, store-local hours (`America/New_York`), lead time, capacity, and customer input. Calculate prices and taxes from the database in integer cents; return an expiring quote and menu version. A changed quote requires customer review.
3. Create an order draft and immutable line-item snapshots transactionally. Use a client attempt ID with a server-enforced unique idempotency key, so repeated taps or retries return the same draft. Set an expiry; do not fulfill an unpaid draft.
4. After a payment provider is selected, the server creates its hosted checkout using the server quote. Keep secrets on the server. The customer enters card data only on provider-controlled payment surfaces. Never collect, store, or log raw card numbers or CVV in this site/backend.
5. A signed provider webhook is the payment authority. Verify the signature against the raw request body and provider replay rules; check merchant/account, expected order reference, currency, and amount. Deduplicate event IDs, tolerate retries and out-of-order delivery, and commit payment state plus an outbox event in one transaction. A browser success redirect is not proof of payment.
6. Decide with the owner whether payment is authorized then captured on acceptance (if supported) or captured immediately with refunds on rejection. Model payment and fulfillment separately. Reconcile pending/failed events and abandoned checkout sessions. Publish cancellation/refund terms before launch.
7. Staff see paid/authorized eligible orders on the authenticated dashboard, acknowledge them, and set acceptance/ready status. Notifications retry independently; a failed email/SMS cannot lose the database order. Provide an unresolved-alert queue, audible/visible dashboard alerts, and escalation when staff do not acknowledge. Do not assume email alone is a reliable kitchen workflow.
8. Customers receive a server-issued opaque tracking link scoped to their order. Never expose orders by guessing sequential numbers. Send confirmation only after the chosen payment/acceptance conditions are satisfied, with accurate status language.

Proposed service contracts (our application, **not Toast endpoints**): public menu read, expiring quote creation, idempotent checkout creation, scoped order-status read, signed provider webhook, and authenticated menu/order/settings mutations. Final URLs and provider payloads should be chosen during backend implementation.

## Data, status, and operational reliability

Suggested tables: products; modifier groups/choices and product assignments; menu versions; store settings and holiday hours; orders; order lines and modifier snapshots; payments; webhook receipts; order status events; notification outbox; admin users/roles; audit log. Store currency, amounts, tax breakdown, quote/menu version, UTC timestamps, requested/accepted pickup times, and internal provider reference mappings. Restrict customer data, redact logs, set a retention policy, and test backup restoration.

Keep fulfillment statuses such as `awaiting_payment → pending_acceptance → accepted → preparing → ready → completed`, with explicit `rejected` and `cancelled` branches. Keep payment statuses separate (`pending`, `authorized`, `paid`, `failed`, `refund_pending`, `refunded`). A refund can fail even after an order is rejected; surface that exception. Enforce allowed transitions and optimistic concurrency on the server; record actor, time, and reason.

Use HTTPS, environment/secret-manager credentials, parameterized queries, rate limits, request size limits, least-privilege database access, and structured logs without unnecessary personal data. Protect cookie-authenticated writes against CSRF; use secure HttpOnly SameSite sessions, session expiry, and per-action authorization. Monitor missing staff acknowledgement, queue failures, stale menus, payment mismatches, and backup health. Test internet/device failure at the deli and agree on how ordering is paused and customers are contacted.

## Father-friendly admin plan

No unauthenticated admin interface is included in the prototype. Future controls must read and write through authenticated, authorized server APIs; hiding an HTML link or putting a password in JavaScript is not access control.

| Screen | Owner workflow | Server behavior |
| --- | --- | --- |
| New orders | Large cards with time, name, items, options, and pickup request; Accept or Reject with a reason | Verify status/version; prevent duplicate handling; trigger approved capture/refund policy and notifications |
| In progress | Preparing, Ready, Picked up buttons; oldest orders first | Enforce transitions; append audit events; update customer status |
| Menu | Search items, edit prices, add/archive products, edit choices, mark sold out | Validate cents/options; preserve stable IDs/history; publish a new menu version |
| Store controls | Prominent Open/Paused switch, pause reason, hours, lead time, capacity | Enforce on every quote/checkout, not just in the UI; handle pending orders explicitly |
| Exceptions | Unacknowledged orders, failed messages, refunds needing attention | Durable retries and clear escalation; no silent dismissal |

Start with owner and staff roles: owner manages pricing/settings/accounts; staff handles orders and perhaps sold-out toggles. Prefer managed authentication with MFA for the owner, explicit role checks on every route, short unattended-device sessions, recovery procedures, and an audit trail. Provide draft/preview/publish for price changes and soft-archive menu items used by past orders. Confirm destructive operational changes with clear consequences within the eventual app.

## Toast research and two future paths

The deli currently has ordinary registers and no Toast account/equipment. Nothing in this prototype depends on Toast IDs, credentials, or API calls. The following reflects Toast's official documentation reviewed November 24, 2026; eligibility, packages, hardware, pricing, and granted permissions must be confirmed with Toast before committing.

### Option A: link to Toast-hosted ordering

Keep the custom website and change the primary ordering link to the restaurant's actual Toast ordering URL once the account is configured. Let Toast handle menu selection, checkout/payment, and the operational order flow. Toast documents an online-ordering URL for each restaurant and offers ordering integrated with POS/kitchen workflows. Do not guess or construct the restaurant URL. Sources: [Restaurant URLs](https://doc.toasttab.com/openapi/restaurants/tag/Data-definitions/schema/URLs/), [Toast Online Ordering](https://pos.toasttab.com/products/online-ordering/).

Operational setup includes a Toast account/appropriate package, actual menu/modifiers/prices, online ordering availability and pickup policies, payment onboarding, and supported in-store devices. Configure approval behavior and kitchen routing with Toast. Automatic kitchen firing needs a configured Autofire device; Toast recommends one hardwired terminal left signed in during ordering hours. Manual approval has different requirements, and scheduled orders still need Autofire. Source: [Configuring an Autofire device](https://doc.toasttab.com/doc/platformguide/platformConfiguringAutoFireDevice.html).

For tickets, configure prep stations and assign the purchased kitchen printer or KDS, then route menus/items/modifiers to those stations. An ordinary cash register or generic printer is not automatically a Toast kitchen endpoint. Verify compatible equipment and run real-device test orders, including reconnects, reprints, and cancellations, with Toast support. Source: [Kitchen routing overview](https://doc.toasttab.com/doc/platformguide/platformKitchenRoutingOverview.html).

**Tradeoff:** This is likely the lower-maintenance route to the deadline if onboarding/hardware can be completed in time (our assessment, not a Toast guarantee). The ordering experience and operational rules depend on Toast's product and commercial terms. The custom site's displayed menu can drift if separately maintained; either keep it intentionally limited with a link to the authoritative menu, or arrange supported read synchronization. Do not try to transfer this demo cart into hosted Toast checkout without an explicitly supported mechanism.

### Option B: custom checkout and backend, optional Toast integration

Build the Node/database/payment/notification flow above. This can operate without Toast: staff need a dedicated authenticated tablet/computer dashboard and a reliable acknowledgement procedure. A printer connection would be a separate supported integration, not direct printing from a customer's browser. Choose payment processing and in-store workflow together before writing payment code.

Toast **standard API access is read-only** and does not provide permission to create orders. Toast describes custom integrations as scoped to the customer's needs and requested through an account representative; credentials are issued after approval. Partner access also involves review. Do not assume that purchasing a POS or standard API access grants write-order, payment, menu-management, or kitchen privileges. Sources: [Integration types](https://doc.toasttab.com/doc/devguide/apiIntegrationTypes.html), [Custom integration overview](https://doc.toasttab.com/doc/devguide/apiCustomIntegrationOverview.html), [Authentication and access](https://doc.toasttab.com/doc/devguide/authentication.html).

If compatible access is granted, put Toast behind a server adapter with internal-to-Toast ID mappings. Get written confirmation of allowed order creation, externally processed payment/tender representation, refunds, menu/stock access, restaurant scope, sandbox, certification, rate limits, and support expectations. Do not mark a Toast order paid by inventing payment data. The current docs do not establish that this restaurant will receive the required access.

For menu synchronization, choose one source of truth. If Toast owns the menu, import supported IDs/prices/modifiers into an internal normalized catalog. Toast's menus webhook indicates published changes; their guide recommends checking menu metadata every 30 minutes as a missed-event fallback. Availability/stock requires separate consideration; do not infer every sold-out change from publication events. Source: [Menus webhook](https://doc.toasttab.com/doc/devguide/apiMenusWebhook.html).

Order acceptance at the API is not proof a kitchen ticket printed. Toast warns that offline restaurants can still accept API orders while kitchen firing is delayed, and documents restaurant-availability signals. Gate submission using verified operating/availability state and reconcile fulfillment; distinguish API order autofiring from hosted ordering approval rules. Source: [Restaurant availability webhook](https://doc.toasttab.com/doc/devguide/apiRxAvailabilityWebhook.html).

**Tradeoff:** Greater control and continued independence from a POS, but you own security, tax correctness, payment reconciliation, alerts, admin access, uptime, support, and failure recovery. Optional Toast access is a dependency to investigate, never an assumption. Keep the backend useful without it.

## Suggested path to December 31, 2026

| Target | Reviewable outcome |
| --- | --- |
| Nov 24–30 | Demo with your father; owner-approved real menu/options/prices; pickup hours/capacity; decide who monitors incoming orders; request Toast eligibility/package/hardware details if interested |
| Dec 1–7 | Choose A or B, provider and hosting if B; confirm tax/refund policies; obtain any required accounts/access; establish a realistic fallback if Toast approval is delayed |
| Dec 8–20 | Configure hosted ordering (A), or implement server pricing, durable orders, hosted payment sandbox/webhooks and authenticated dashboard (B); rehearse restaurant acknowledgement |
| Dec 21–27 | Limited staff pilot: complete successful, declined, duplicate, cancelled/refunded, sold-out, closed-store, notification failure, and offline scenarios; verify actual kitchen receipt |
| Dec 28–31 | Launch only after the owner can reliably receive/accept/complete orders and payment reconciliation is verified; keep a pause switch and a customer-support procedure |

These dates are planning targets, not a promise that provider onboarding or a production system is complete. Do not relabel the current demo as live ordering by removing its notices.
