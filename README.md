# Page Bagels & Deli

A responsive bagel shop and deli website built with HTML, CSS, and vanilla JavaScript. It combines a browsable menu, catering and store information, and an interactive pickup-ordering demo in a static site with no build step.

> **Demo status:** Menu items and prices are samples, and business details need owner review. Checkout generates a local preview only. No order is sent, no payment is collected, and no pickup time is reserved.

## Features

- Responsive layout with mobile navigation, a cream and terracotta color palette, and an illustrated hero placeholder.
- Filterable menu with 12 sample items across breakfast, sandwiches, and sides and drinks.
- Product customization with item-specific options, special instructions, and quantities.
- Shopping cart with quantity controls, separate customized items, and browser storage persistence.
- Demo checkout with customer validation, pickup preferences, and a confirmation preview.
- Catering, store hours, contact information, map links, and external delivery links.
- Keyboard focus styles, labeled controls, native modal dialogs, and live status messages.
- A readable static menu when JavaScript is disabled.

## Tech stack

| Technology | Use |
| --- | --- |
| HTML5 | Page structure, static menu fallback, and forms |
| CSS3 | Responsive layouts, theme variables, and component styles |
| Vanilla JavaScript | Navigation, menu rendering, cart logic, and demo checkout |
| Local Storage | Cart persistence in the current browser |
| Node.js built-in test runner | Dependency-free tests for menu and cart behavior |

The website runs entirely in the browser. It has no framework, package installation, backend, database, or payment integration. Node.js is only needed to run the tests and JavaScript syntax checks.

## Run locally

Download or clone this repository, then open `index.html` in a modern browser. No installation or build command is required.

For a local HTTP preview with a consistent storage origin, run this command from the project folder with Python 3 installed:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765). Stop the server with `Ctrl+C`.

The page and pickup demo use local assets. External map and delivery destinations require an internet connection. Ordering requires JavaScript and a browser that supports native `<dialog>` elements.

## Try the pickup demo

1. Select **Try pickup demo** or **Explore the menu**.
2. Choose **Customize & add** on an item, select any required options, and add it to the cart.
3. Add another variation or adjust quantities in **Demo cart**. Identical choices and trimmed instructions merge; different choices or instructions create separate entries.
4. Refresh the page to check that the cart persists.
5. Continue to **Demo checkout** and enter sample details, such as `Demo Guest` and `212-555-0100`.
6. Choose an ASAP preference or enter a later pickup request, then select **Preview demo confirmation**.

The confirmation is generated locally, and the cart is retained so the demo can be repeated. Pickup preferences are requests only. Totals show **Estimated total before tax** while tax is unconfigured.

## Project structure

```text
.
├── index.html                    # Page content, static menu, and dialogs
├── styles.css                    # Theme, responsive layout, and ordering styles
├── script.js                     # Navigation, filters, and placeholder links
├── menu-data.js                  # Sample catalog, options, and configuration
├── cart.js                       # Validation, pricing, merging, and storage recovery
├── ordering.js                   # Menu UI, cart persistence, and demo checkout
├── store-placeholder.svg         # Illustrated hero placeholder
├── tests/
│   └── cart.test.js              # Menu and cart logic tests
└── docs/
    ├── ORDERING-ARCHITECTURE.md   # Proposed production architecture and roadmap
    └── TESTING.md                 # Recorded checks, limitations, and manual checklist
```

Scripts use classic deferred loading so the site can also run directly from disk. The menu data and cart logic expose CommonJS exports for Node.js tests.

## Customization

### Business details and design

Edit `index.html` to update the business name, page metadata, catering copy, address, hours, phone number, and map and delivery links. Search for `EDIT:` comments to find common editing points. Review the existing details before publishing; some links are still placeholders.

Replace `store-placeholder.svg` with a store photo, update the image's `src` and alt text, and remove its placeholder caption. Adjust colors and fonts through the `:root` variables in `styles.css`.

### Menu and product options

Edit `menu-data.js` to change the interactive menu. Each product defines a stable `id`, name, category, description, price, availability, optional image, taxability, instructions setting, and option groups.

- Store prices and option surcharges as integer cents: `$7.50` becomes `750`.
- Keep product and option IDs stable when changing display names or prices.
- Set `available: false` to display an item as sold out.
- Use `single` option groups for select controls and `multi` groups for checkboxes. Each group can require a selection.
- Keep the static `.menu-item` articles in `index.html` synchronized with the catalog for visitors without JavaScript.
- Adding a category also requires a matching menu group and filter in `index.html`.

Saved carts are checked against the current catalog on reload. Invalid or unavailable entries are removed with a review notice, and prices are recalculated from current menu data.

Free-text instructions do not add priced extras or guarantee availability. Replace the sample menu and incomplete option lists with owner-confirmed products, choices, and prices before real use.

### Ordering and tax settings

Set `config.orderingEnabled` to `false` in `menu-data.js` to disable new additions and checkout. This is a local demo setting, not an authenticated store control. Changing `config.demo` does not enable real ordering.

Tax configuration and product `taxable` flags initially use `null`, which means unknown rather than tax-free. The demo supports a configured `rateBasisPoints` and boolean product taxability flags, with rounding on the taxable subtotal. Production tax calculation and validation still require server-side implementation and review.

## Data handling

Cart data is stored under `page-bagels-demo-cart-v1` in Local Storage. It contains product IDs, selected option IDs, quantities, and item instructions. Avoid including personal information in item instructions.

Customer contact details and pickup instructions remain in page memory and form fields; the app clears them when the cart closes or the page refreshes. Browser autofill is managed separately by the browser. There are no card fields or order-submission requests.

If browser storage is unavailable, a notice explains that the cart may disappear on refresh. `file://`, `localhost`, and `127.0.0.1` can have different storage behavior or separate carts.

User-entered text is displayed as text rather than HTML. Restored cart entries are validated, with limits of 20 units per entry and 50 entries per cart. These client-side checks support the demo; a production backend must independently validate orders and prices.

## Testing

With a recent Node.js version installed, run the existing test suite:

```sh
node --test tests/cart.test.js
```

Check JavaScript syntax:

```sh
node --check script.js
node --check menu-data.js
node --check cart.js
node --check ordering.js
```

The tests cover catalog data, customized-item merging, storage recovery, current-price recalculation, quantity and option validation, tax estimates, modifier surcharges, customer validation, and empty-cart totals.

See [testing notes](docs/TESTING.md) for recorded browser checks, known coverage limits, and a manual regression checklist.

## Production roadmap

The current implementation is a frontend prototype. Real pickup ordering still needs a verified menu and business information, server-side order validation and storage, payment processing, pickup availability, restaurant notifications, and authenticated administration.

See [ordering architecture and roadmap](docs/ORDERING-ARCHITECTURE.md) for proposed implementation stages and Toast integration research. These integrations are planned, not implemented.
