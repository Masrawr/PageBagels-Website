# Page Bagels & Deli — pickup ordering

Customers choose food, customize sandwiches, pay through Stripe, and pick up at the deli. Your dad manages prices and paid orders in **`/admin.html`**, without editing code.

**Next: set up Supabase.** You have reported completing Stripe setup. The website still needs its database, owner login, published menu, payment connection and an end-to-end test before taking customer orders. Connecting Stripe to Codex does not configure the website's checkout.

## What is included

- 135 food items, including 21 Special Sandwiches and the breakfast board.
- 33 readable photo prices applied with your approval. Special Sandwiches: roll included; wrap or hero **+$3**. Cropped/missing prices remain blank; recipe questions remain flagged.
- Ingredient removal, options, quantities, cart, Stripe payment and pickup status.
- Owner controls for menu items, prices, availability, pickup hours and order progress.
- Store prices with no delivery-platform markup added by this website. Tax is shown at payment; Stripe still charges the business processing fees.
- Upright red storefront-style lettering with smaller outlined “& DELI,” based on your banner photo. This is editable text, not a traced logo image.

## 1. Set up Supabase first

Follow **[the Supabase guide](docs/SUPABASE-SETUP.md)** in order:

1. Create a Supabase project.
2. Run the three supplied migrations, then the menu seed, in its SQL Editor.
3. Create your dad's email/password login and authorize it as a menu administrator.
4. Copy `.env.example` to a private `.env` and fill in the three Supabase settings.

Supabase stores the menu and orders. Stripe takes payments. Your dad will use this website's `/admin.html`, not either service's developer tools, to manage the menu.

## 2. Run the website and publish the menu

Install Node.js 22.13 or newer, then run in this folder:

```sh
npm ci
npm run setup:check
npm run build
npm start
```

Open **http://localhost:8080/admin.html** and sign in. Review prices and ingredients, resolve review notes, mark items available, approve them, and publish their categories and items. Then open **http://localhost:8080** to check the customer menu.

`setup:check` lists missing or incorrectly formatted settings without printing keys. Payment settings can remain missing while you set up the menu. It checks local configuration only; it does not verify accounts, migrations or successful payments. If Supabase is not connected yet, `/admin.html` offers local read-only review.

**Do not double-click `index.html`.** The menu needs a server and database connection. Without setup, the public page shows a phone-order message.

The supplied import has 33 confirmed photo prices. **The remaining 102 items need a base or portion price before they can be ordered.** Never enter `0` to mean “unknown.” Start with one fully reviewed item; publish the rest when ready.

## 3. Connect payments and launch

Follow [SETUP.md](docs/SETUP.md), steps 3–5:

1. Use your existing Stripe account. Add a test secret key, the store's confirmed tax-rate ID and a webhook signing secret to the private settings.
2. Test locally with the Stripe CLI listener. The guide includes the exact command. This hosted Checkout flow does not need a Stripe publishable key.
3. Deploy this as a **Node web service**, using the private environment settings. GitHub Pages alone cannot run checkout.
4. Complete a Stripe test payment, check the order on your dad's screen, and test a refund.
5. Confirm business verification/bank setup, switch to matching live Stripe settings and test them, then open pickup ordering in the owner dashboard.

Keep keys in `.env` locally and the host's private environment when deployed. Leave `supabase-config.js` blank; the Node server supplies its public settings automatically. Restart the server after changing `.env`.

You do not need Toast for this implementation. Orders appear in this website's owner dashboard; they are not sent to a POS printer, DoorDash, Uber Eats or Grubhub.

## Your dad's daily instructions

Bookmark **`https://YOUR-DOMAIN/admin.html`**. Sign in, then:

- **Change a price / mark sold out:** select an item → use **Update price / availability**. Changes to an already published item go live immediately.
- **Change a recipe:** edit ingredients/options → **Save as draft** → resolve any notes → **Approve transcription** → **Publish reviewed item**.
- **Add food:** **Add a menu item** → fill in its details → review and publish it.
- **Take orders:** set preparation time → **Open pickup for 12 hours**. Keep the order screen visible at the counter; it refreshes every 15 seconds.
- **Finish orders:** **Start preparing → Mark ready → Mark collected**.
- **Stop orders:** **Pause pickup**. Checkouts already started can still finish within their payment window.
- **Cancel/refund:** cancel in this dashboard, refund in Stripe, and call the customer. Cancelling alone does not return money.

Only paid orders enter the queue. There is no automatic SMS, kitchen printing or background alarm; staff must monitor the screen. Enable Stripe email receipts during setup.

## Checks

The security tests also require Gitleaks; installation is covered in [REPOSITORY-SECURITY.md](docs/REPOSITORY-SECURITY.md).

```sh
npm test
npm run test:ui
npm run test:db
```

Setup details: [SETUP.md](docs/SETUP.md). Test evidence: [TESTING.md](docs/TESTING.md). Secret handling: [REPOSITORY-SECURITY.md](docs/REPOSITORY-SECURITY.md).
