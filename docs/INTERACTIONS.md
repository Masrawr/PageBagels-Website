# Interaction design

The public menu and owner studio share `motion.js`. The existing paper, navy and rust styling remains in `styles.css`.

| Principle | Implementation |
| --- | --- |
| Confirm success | Successful owner actions pulse the persistent status area. Saving a draft also pulses the same save button; pending and failed requests never show success. |
| Expand the same element | The original food card moves into the native customization dialog, expands from its old position, then returns to its original slot. Navigation and optional fields expand without replacing their contents. |
| Morph icons | Menu/close and save-state icons crossfade with a short blur. Text and ARIA state communicate the same change. |
| Resist the edge | The horizontal food filter rail resists dragging beyond an edge, moving no more than 24px before settling. Vertical page scrolling and keyboard controls remain available. |
| Reveal with weight | Menu filtering and owner editor selection use a short wipe with vertical movement. |
| Stage focus | The dialog dims and blurs its backdrop; mobile navigation dims the page. Keyboard focus emphasizes the current customization section. |
| Reduce repeated motion | Each action becomes faster after three and eight uses. Counts stay in session storage for the current tab; no data is sent anywhere. |
| Make controls easy to reach | Main controls and ingredient rows have at least 48px targets. Dialog close and owner save controls stay nearby while scrolling. |
| Reduce choices | Four main menu families lead to a category picker. Ingredients and optional choices are expandable; required choices stay visible. Invalid owner fields reopen their containing panel. |
| Respond immediately | Selection and pending states update synchronously. Animations never delay starting a request. Network completion still determines success. |

Animations last at most 320ms; repeated actions settle at 160ms and then 90ms. `prefers-reduced-motion` removes animation and elastic displacement while preserving feedback text, focus and state changes. Storage being unavailable does not prevent interaction.

Use `/admin.html` on the local server to preview imported food items. The public menu still requires configured Supabase access and reviewed, published products. The motion layer does not decide prices or authorize payment. Pickup checkout is handled by the server described in [SETUP.md](SETUP.md).

For verification commands and remaining limits, see [Testing](TESTING.md).
