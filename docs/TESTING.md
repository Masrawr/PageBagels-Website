# Validation — November 24, 2026

## Verified

- All 9 Node tests pass: catalog IDs/prices, customized-line merging, separate variants, storage recovery, price recalculation, quantities/options, unavailable items, configured/unconfigured tax, modifier surcharges, checkout validation, and empty totals.
- JavaScript syntax checks pass for all four scripts.
- HTML checks pass for unique IDs, internal anchor destinations, label/ARIA targets, and all referenced local assets.
- Local HTTP preview responds with HTTP 200.
- Chrome desktop: customize Bacon, egg & cheese with Bagel and “Cut in half”; add at $7.50; increase to two at $15.00; refresh and reopen with the correct saved choices, quantity, and total.
- Chrome checkout: blank submission exposes field messages and focuses the error summary. Sample name and phone produce a `DEMO-…` confirmation with the same $15.00 before-tax estimate, item details, customer name, pickup information, and explicit no-order/no-payment notices.
- Closing the cart clears checkout fields. Escape closes the dialog. Removing the last item shows the empty state and disables checkout.
- Chrome responsive preview: menu inspected at 400 CSS pixels; cart and checkout inspected at 320 CSS pixels with wrapping, vertical dialog scrolling, readable controls, and no observed horizontal clipping. This is browser emulation, not a physical-phone test.
- Opening `index.html` directly with `file://` loads all 12 ordering controls. Added a $2.50 coffee and refreshed: the cart persisted. Removed test items afterward.
- Existing sandwich filter updates its pressed state and status message. Unconfigured Uber Eats link now shows its unavailable message without a missing-element error. No external delivery order was attempted.

## Limits

No Safari/Firefox, physical iPhone/Android, screen-reader session, or full automated browser regression suite was run. Keyboard checks covered Escape and focused checkout errors, not an exhaustive accessibility audit. Corrupt carts and tax/surcharge configuration were tested in pure logic; unavailable/full browser storage, cross-tab changes, all option combinations, and no-JavaScript appearance still deserve manual regression checks. No payment, tax compliance, restaurant notification, database, admin access, POS hardware, or Toast integration is implemented or verified.

## Repeatable checks

```sh
node --test tests/cart.test.js
node --check script.js
node --check menu-data.js
node --check cart.js
node --check ordering.js
```

Manual regression checklist after editing:

1. Try all three category filters, mobile Menu toggle, delivery placeholders, and visit links. Confirm the real delivery URL is unchanged before publishing.
2. Add a required-choice item with no choice; it must not be added. Add multiple identical and different options/notes. Check merging and separate entries.
3. Check increase/decrease, 1/20 bounds, removal, empty cart, and the item count after every action. Verify unit/line/subtotal arithmetic.
4. Refresh; close/reopen the browser. Block storage, corrupt the saved demo cart in browser developer tools, and change availability/price in a temporary copy. Check visible recovery and current menu pricing.
5. Open two tabs on the same origin, edit the cart in one during checkout in the other. The second should return to cart review rather than retain a stale checkout.
6. Submit empty and malformed checkout fields. Choose Later without a request; then enter one. Try punctuation/long instructions and HTML-looking text; it should display literally.
7. Tab/Shift+Tab through each dialog, check focus containment, close with Escape, and confirm focus returns to the opener. Test with a screen reader.
8. Test widths 320/375/400/768/1440, 200% zoom, keyboard on a real phone, and reduced motion. Scroll long carts/forms and verify all controls remain reachable.
9. Disable JavaScript: all sample menu groups and navigation remain readable, and a notice explains that the demo needs JavaScript.
10. Review every confirmation: DEMO identifier, customer name, accurate item/option quantities, estimate before tax when unknown, unconfirmed pickup request, and no-real-order/payment language. Refresh or close the cart and confirm checkout information is cleared.
