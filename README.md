# Page Bagels & Deli — pickup ordering

Customers choose food, customize sandwiches, pay through Stripe, and pick up at the deli. Your dad manages prices and paid orders in **`/admin.html`**, without editing code.

**The code is implemented; real ordering still needs account setup and testing.** No bank account, Stripe account, Supabase project or live website has been connected.

## What is included

- 135 food items, including 21 Special Sandwiches and the breakfast board.
- 33 readable photo prices applied with your approval. Special Sandwiches: roll included; wrap or hero **+$3**. Cropped/missing prices remain blank; recipe questions remain flagged.
- Ingredient removal, options, quantities, cart, Stripe payment and pickup status.
- Owner controls for menu items, prices, availability, pickup hours and order progress.
- Store prices with no delivery-platform markup added by this website. Tax is shown at payment; Stripe still charges the business processing fees.
- Upright red storefront-style lettering with smaller outlined “& DELI,” based on your banner photo. This is editable text, not a traced logo image.

## 1. Preview on your computer

Install Node.js 22.13 or newer, then run in this folder:

```sh
npm ci
npm run build
npm start
```

Open **http://localhost:8080**. Open **http://localhost:8080/admin.html** to review the imported menu locally. Local review cannot save changes until Supabase is connected.

**Do not double-click `index.html`.** The menu needs a server and database connection. Without setup, the public page shows a phone-order message.

## 2. Make the menu accessible

Follow [SETUP.md](docs/SETUP.md), steps 1–2:

1. Create a Supabase project and run the supplied database files.
2. Create an owner login for your dad.
3. Add the project settings to your private environment.
4. In `/admin.html`, confirm missing prices and review notes, mark items available, and publish their categories and items.

Confirmed photo prices are already entered. **The remaining 102 items need a base or portion price before they can be ordered.** Never enter `0` to mean “unknown.”

## 3. Connect payments and launch

Follow [SETUP.md](docs/SETUP.md), steps 3–5:

1. Create a Stripe account for the deli and connect its bank account in Stripe.
2. Configure the store's confirmed tax rate and payment webhook.
3. Deploy this as a **Node web service**, using the private environment settings. GitHub Pages alone cannot run checkout.
4. Complete a Stripe test payment, check the order on your dad's screen, and test a refund.
5. Switch to live Stripe settings, verify them, then open pickup ordering in the owner dashboard.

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
