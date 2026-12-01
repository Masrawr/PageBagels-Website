# Menu and ordering architecture

Implemented November 30, 2026. Supabase PostgreSQL is the menu authority once configured; the static site reads published data, and the owner studio uses Supabase Auth plus RLS for edits. This replaces the previous priced sample-cart prototype. The payment provider remains undecided; Toast is neither assumed nor integrated.

## Schema proposal implemented

| Relation | Responsibility |
| --- | --- |
| `categories` → `products` | Menu organization, independent category publication, product availability, draft approval, nullable current price |
| `ingredients` + `product_ingredients` | Deduplicated ingredient names and ordered, individually removable defaults |
| `option_groups` + `option_choices` | Bread/cheese/topping/sauce/etc. choices with nullable additional charges and availability |
| `product_option_groups` | Explicit applicability, minimum/maximum selections and ordering per product |
| `product_variants` | Complete portion price, unit, quantity minimum/maximum/step, serving range, pieces and variety count |
| `menu_sources` + `import_issues` | Historical filename/section provenance, uncertainty, written resolutions |
| `private.menu_import_batches` | One-time import identity; seed replay cannot restore owner-deleted defaults |
| `menu_admins` | Trusted membership in the administrator allowlist; inaccessible to client table writes |
| `menu_audit` | Append-only actor/time/before/after records for menu and review mutations |
| `orders` | Future order identity, idempotency, monetary totals and independent fulfillment/payment status |
| `order_items` | Immutable names, variant/portion snapshot, quantity, unit price, line total and instructions |
| `order_item_ingredients` | Immutable included and removed default ingredient snapshots |
| `order_item_options` | Immutable selected group/choice labels and charges |

Prices are integer USD cents and may be null in the catalog. No historical prices are imported. A variant's complete price replaces its parent base price. Option charges add to that unit price before multiplying by quantity; removals have no automatic refund. Unknown prices/charges are never coalesced to zero. History prices are nonnull and snapshot tables have no cascading catalog foreign keys, so catalog changes cannot rewrite previous purchases. The future trusted order writer must populate all snapshots transactionally.

## Read and write boundaries

Every public table has RLS enabled. Public readers can see only approved, published, available products under published categories and with no unresolved product review issues. Defaults, groups, ingredients, choices and portions are scoped through visible product relationships; unavailable choices/portions are hidden. Draft source material/review notes and audit/history are not public.

A private security-definer helper checks the server-controlled administrator table with a pinned empty search path. Browser-supplied user metadata cannot grant access. Enrolled administrators have menu editing rights; ordinary authenticated accounts do not. Browser roles have no order/history write privileges. Snapshot/audit mutations are blocked even for otherwise privileged edits by immutability triggers.

`save_menu_product` saves the product, defaults, group limits, choice charges/availability and portion fields in one database transaction and returns the product to pending/unpublished. The owner can resolve notes, approve transcription and publish it separately. The publication trigger refuses unresolved product issues. RLS also hides a published product if a new unresolved issue is later added. All menu changes are audited.

The admin page is a public static shell; its content is not a security boundary. Authenticated requests and RLS protect actual data. The special unconfigured preview reads local draft JSON only on localhost; packaging excludes that JSON entirely. Admin sessions use memory-only access tokens with reauthentication after expiry/reload; there are no client secrets.

## Customization and authoritative pricing

The customer interface uses native dialogs, starts every default ingredient checked, and records unchecked ingredients as removals. Only assigned option groups appear. It enforces group counts, choice availability, integer quantity, portion minimum/maximum and quantity increments. A blank charge displays as pending. No client path can submit an order.

`quote_menu_item` independently validates IDs, public visibility, variant applicability, all min/max rules, option availability, ingredient removal permissions and required prices in PostgreSQL. It rejects unrelated/duplicate choices, unknown prices and unknown portion units/minimums. Products with all portions unavailable cannot fall back to their base price. It always returns checkout disabled and tax unknown. Client estimates are for presentation only; this quote is not an expiring reservation or payment authorization.

## Separate future checkout service

No payment SDK, checkout endpoint, Toast adapter or secret is included. Do not enable a button alone to make ordering live. A later trusted service must:

1. Re-read and validate the catalog in its order transaction, including capacity, pickup windows, preparation lead times and operational availability.
2. Compute authoritative taxes/fees, validate the complete configuration and issue an expiring quote with a menu version.
3. Create an idempotent order, item snapshots, default/removal snapshots and selected-option snapshots transactionally; no browser-supplied totals may be trusted.
4. Use a separately selected provider for hosted payment; verify signed callbacks and reconcile retries, refunds and failures. A success redirect is not payment proof.
5. Implement staff acceptance, operational alerts, payment/fulfillment state transitions and customer order authorization before fulfillment.

The history schema is a foundation, not a complete operational ordering system. Tax rules, contact-data handling, retention, customer tracking, store hours/capacity, payment records/webhook deduplication and kitchen/POS delivery require separate implementation and testing. Backend secret keys, if needed later, belong only in a server secret store.
