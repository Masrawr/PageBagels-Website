# Page Bagels & Deli — pickup ordering prototype

Phase 1 is a local, buildless demo. Open **index.html** in a current browser. No installation, account, build step, or internet connection is needed. The existing cream/terracotta branding, hero, catering, address, hours, map, and delivery links are preserved.

**No real order is sent, no payment is collected, and no pickup slot is reserved.** The 12 menu items and prices were transcribed from the existing site's **sample menu**, not verified against the restaurant's actual menu. Keep all demo/sample notices until a separately tested production system exists.

## Try it with your father

1. Open `index.html` and choose **Try pickup demo** or **Explore the menu**.
2. Choose **Customize & add** on Bacon, egg & cheese. Choose Bagel or Roll, optionally request no cheese, add item instructions, and choose quantity.
3. Add the same item with a different bread or instruction. It becomes a separate cart entry. Identical choices and trimmed instructions merge, up to 20 units per entry.
4. Open the floating **Demo cart**. Increase/decrease quantities or remove a line. Refresh the page to check persistence.
5. Continue to **Demo checkout**. Try submitting blank fields to see validation, then use `Demo Guest` and `212-555-0100`.
6. Choose an ASAP preference or request a later time. The latter is free-text only, not a booked slot or operational promise.
7. Select **Preview demo confirmation**. Check the demo number, customer name, items, estimated total, and pickup preference. Nothing is sent to the restaurant. The cart is retained so you can repeat the demo.

Cart storage belongs to the current browser and origin/path behavior. `file://`, `localhost`, and `127.0.0.1` may have different carts. If local storage is blocked or full, a visible notice explains that the cart will only last for the current page. For predictable development storage, optionally run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765`. Stop the server with Ctrl+C. This is a local development server, not production hosting.

## Files and responsibilities

| File | Purpose |
| --- | --- |
| `index.html` | Business copy, existing static menu fallback, modal markup, checkout form, demo notices, local script loading. |
| `styles.css` | Original design and breakpoints, with a commented pickup-demo section for forms, cart, buttons, and dialogs. |
| `script.js` | Existing navigation, menu filters, delivery/contact placeholders, copyright year. |
| `menu-data.js` | Canonical interactive menu, per-product options, integer-cent prices, availability, optional image, demo settings. |
| `cart.js` | Pure validation, line identity, merging, pricing, storage recovery, tax estimates, and customer validation. |
| `ordering.js` | Menu rendering, modal interaction, cart persistence, demo checkout, local confirmation. No network submission. |
| `store-placeholder.svg` | Existing illustrated store image, unchanged. |
| `tests/cart.test.js` | Dependency-free Node tests for data and cart rules. |
| `docs/ORDERING-ARCHITECTURE.md` | Proposed production backend, authenticated admin, sourced Toast research, and launch milestones. |
| `docs/TESTING.md` | Verified checks, known limits, and a manual regression checklist. |

Classic deferred scripts are intentional: ES module fetch restrictions can complicate opening a site directly from disk. `cart.js` has no DOM dependency, so it can also be tested with Node. No React, package manager, runtime dependency, API credential, database, or payment SDK was added.

## Edit menu items and options

Edit `menu-data.js` for the live menu. Each product has a unique stable `id`, `name`, `category`, `description`, `priceCents`, `image` (local filename or `null`), `available`, `taxable`, `allowInstructions`, and `optionGroups`. `pricePrefix` preserves starting-price wording. For example, $7.50 is `750`, never `7.50`.

- Existing categories are `breakfast`, `sandwiches`, and `sides`. A new category also needs a matching group and filter in `index.html`.
- To add a product, copy a product object, give it a new ID, and edit its real details. To remove it from ordering, set `available: false` (shows Sold out) or remove the object. Saved unavailable or invalid entries are dropped with a visible review message on reload.
- Images are optional; use local filenames and put the actual image in the folder. Do not insert credentials or tracking URLs.
- Keep the static `.menu-item` articles in `index.html` in sync as the readable no-JavaScript fallback. These are replaced from data when ordering initializes. This intentional duplication avoids a build dependency; a future server can render both from one database.
- Do not change IDs for simple name/price edits. Prices are recalculated from current menu data, not trusted from storage.

Each product's `optionGroups` defines its own controls. A group has `id`, `name`, `type` (`single` for a select or `multi` for checkboxes), `required`, and `choices`. Each choice has a unique ID within its group, a display `name`, and an integer `priceCents` surcharge. Use stable, simple lowercase IDs. Required single choices have an empty prompt; required multiple choices need at least one selection. Optional groups can be left as described.

The supplied choices only reference bread/ingredients already named in the sample menu. No extra topping price, cheese variety, bagel variety, or egg preparation has been invented. Add owner-confirmed choices and surcharges in this schema later; the renderer and calculator already support them. Until then, free-text requests are **not priced extras** and do not promise availability. Build-your-own, deli salads, and chips/drinks still need a real catalog of choices before launch.

`config.orderingEnabled: false` disables new additions and checkout in the demo. It is a local configuration flag, not a secure operational/admin control. `config.demo` documents the current mode; changing it does not enable real payments or submission.

## Tax and estimates

`config.tax` and each product's `taxable` flag start as `null`. Unknown tax is displayed as **Not configured**, with **Estimated total before tax**; it is never presented as a confirmed tax-free total. Unconfigured extras are excluded.

After the restaurant's actual tax rules are confirmed, the simple demo calculation accepts `tax: { label: 'Sales tax', rateBasisPoints: <confirmed integer> }` and boolean `taxable` flags on every relevant product. One basis point is 0.01 percentage point. The calculator rounds once on the taxable subtotal. This is a limited demonstration of configuration, not tax advice or a production tax engine. Product-specific exemptions, modifier taxability, jurisdiction rules, and legally required rounding must be implemented/verified server-side before launch.

## Business details and appearance

Edit business text, catering, address, phone, hours, and outbound links in `index.html`. Those details are carried over unchanged from your current files and still need owner review. The existing phone link remains a `#` placeholder; set an owner-confirmed `tel:` destination to activate it. Existing configured delivery links remain outbound services and are separate from the direct pickup demo.

Replace `store-placeholder.svg` in the hero's `src` with your photo filename, update the alt text, and remove the placeholder caption when ready. Change colors and fonts in the `:root` variables in `styles.css`. Ordering styles reuse those variables; the original responsive page remains intact.

The previous `.gitignore` excluded `README.md`; that rule was removed so the guide can be committed with the project.

Two existing issues were repaired: the missing `delivery-note` status element (which caused a JavaScript error) is restored, and the navigation's `Our shop` link now points to the existing visit section instead of missing `#about`.

## Privacy and accessibility

Only product IDs, option IDs, quantities, and item instructions are saved under `page-bagels-demo-cart-v1`. Avoid personal details in item instructions. Contact information and pickup instructions stay in page memory/DOM and are cleared when closing the cart or refreshing; browser-managed autofill is outside this app's storage. There are no card fields and no order-submission requests.

Text is inserted with `textContent`, not interpreted as HTML. Restored carts are validated, unknown fields/prices ignored, and quantities are bounded (20 per entry; 50 entries). These browser checks are usability safeguards, not a production security boundary.

Native modal dialogs provide focus containment and Escape handling, with focus restored to the opener. Controls have labels, keyboard focus styles, readable text, and touch targets. Checkout uses associated field errors and a focused error summary; cart updates have a live region. The menu remains readable without JavaScript; ordering requires JavaScript and a current browser supporting `<dialog>`.

## Validation and next steps

With Node installed, run:

```sh
node --test tests/cart.test.js
node --check script.js
node --check menu-data.js
node --check cart.js
node --check ordering.js
```

See [test evidence and checklist](docs/TESTING.md). See [architecture and Toast plan](docs/ORDERING-ARCHITECTURE.md) for the path to December 31, 2026. First collect the real menu/options, tax decisions, pickup hours/capacity, and restaurant notification workflow. Then choose hosted Toast ordering or a custom backend and payment provider. Neither production integration is implemented here.
