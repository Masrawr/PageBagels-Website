# Page Bagels & Deli

Buildless HTML/CSS/JavaScript website with a Supabase PostgreSQL menu foundation. The existing paper, navy and rust design is retained. **Nothing has been deployed or connected to a real Supabase project.** Online checkout and payment are disabled.

The four historical menu photographs were manually transcribed into **105 draft food products across 12 categories**, with **73 review notes**. Beverages are omitted. All base prices, portion prices and option charges are `NULL`. Printed historical prices were not used. Products and categories begin unpublished; products also begin unavailable.

## Start here

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

- Open `http://127.0.0.1:8080/` for the public site. With no Supabase configuration, it shows an honest menu-coming-soon message rather than draft items or old prices.
- Open `http://127.0.0.1:8080/admin.html` for a **local, read-only owner review** of all imported items, review notes, editable-form design and customer customization previews. Saving and publishing require a configured Supabase project and an authorized owner account.
- Read [Supabase setup](docs/SUPABASE-SETUP.md) for migrations, import, owner enrollment, public configuration and publication.
- Read [transcription review](docs/MENU-REVIEW.md) for source coverage and ambiguities.
- Read [architecture](docs/ORDERING-ARCHITECTURE.md) for schema, access boundaries and the separate future checkout service.
- Read [validation](docs/TESTING.md) for checks and remaining limits.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css`, `script.js` | Existing public design, store content, navigation and placeholder links |
| `ordering.js` | RLS-filtered public catalog and responsive category filters |
| `customizer.js`, `menu-model.js` | Default ingredient removal, product-specific options, portions, quantities and pending-price handling |
| `admin.html`, `admin.js` | Owner login, product editing, source review, categories, draft approval and publication |
| `menu-api.js` | Supabase Auth and PostgREST requests; session access token stays in memory |
| `supabase-config.js` | Public project URL and publishable key only; deliberately blank |
| `data/transcription.cjs` | Human-edited historical transcription with stable IDs and source notes |
| `data/menu-import.json` | Generated normalized draft import and local review data |
| `supabase/migrations/` | PostgreSQL tables, RLS, audit/history protection and owner/quote RPCs |
| `supabase/seed.sql` | Generated transaction-safe historical import; batch ledger prevents replay |
| `scripts/build-menu-import.cjs` | Regenerates local JSON and SQL without contacting a database |
| `scripts/package-static.cjs` | Builds a safe static `dist/` allowlist, excluding draft JSON, photos, SQL and tests |
| `tests/menu.test.cjs`, `scripts/test-database.mjs` | Menu logic and actual PostgreSQL/RLS checks |

The previous sample catalog/cart was removed from the active site, including its invented prices and beverage items. The new customization view does not collect customer contact or payment details and does not submit orders.

## Owner workflow after setup

1. Sign in at `/admin.html` with an explicitly authorized Supabase account.
2. Search for an item. Review its source locator, product name, description, default ingredients, portions and choices.
3. Set prices and extra charges. Leave unknown values blank; explicitly enter `0` only when the owner confirms an option is included at no charge.
4. Save as draft. Saving resets review approval and unpublishes the product.
5. Correct each flagged ambiguity and record the resolution. Add any confirmed missing option groups through the form. Preview the **saved** customization.
6. Approve the transcription, mark the item available, publish its category, and then publish the reviewed item.

Published items may be browsed while prices are pending, but they cannot produce a complete quote. Real checkout remains disabled even after every price is entered, until a separately implemented payment/order service is ready.

## Editing the public design

Business contact details, hours, hero text and delivery links remain in `index.html`; colors and spacing remain in `styles.css`. Confirm existing placeholders with the owner before launch. The food menu is now managed through Supabase and the owner studio. Do not add a second hard-coded price list to the public HTML.

The admin screen follows the existing palette and works as a two-column studio on larger screens, with stacked panels on narrow screens. Native dialogs support keyboard focus containment and Escape. Text from the database is rendered using DOM text APIs, not HTML injection.

## Local checks and packaging

```sh
node scripts/build-menu-import.cjs
node --test tests/menu.test.cjs
node scripts/package-static.cjs
```

Publish **only `dist/`**, after setup and review. Do not publish the repository root: it contains unpublished transcription data and database development artifacts. Packaging does not register a Site, upload files, or deploy anything. There is no Toast dependency or selected payment provider.
