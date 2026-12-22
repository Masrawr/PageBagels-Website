# Current pricing update — December 21, 2026

The owner confirmed readable prices in the two latest attachments. `data/confirmed-prices.cjs` applies 33 base prices, breakfast bread/side/topping charges and included required alternatives. Special Sandwiches retain +$3 for either wrap or hero. The seed fills previously blank prices once and preserves existing owner edits. Cropped prices remain blank, and recipe differences still require review. The older notes below document the import history; references to all photo prices being excluded are superseded by this approval.

# Historical menu transcription review

Six user-supplied photographs are the source of the food catalog. Known original filenames are stored in `menu_sources`; the December 20 attachments are labeled by subject and date because their original filenames are unavailable. Each product includes a source ID and printed item number or named section locator. Overlapping breakfast-board rows link to existing products through review notes with their own source IDs. The actual photos remain in the original attachments. Keep your originals for owner review. No image files are included in public packaging.

| Source | Readable content represented |
| --- | --- |
| `photo-1` · `42b24fbd-3564-4605-a101-085cc6dc0e76.jpeg` | 3 breakfast catering packages, 3 platters, 8 catering heros; person minimums, serving ranges, 3–6-foot hero limits and special shapes |
| `photo-2` · `21a76544-d4fa-4f21-ba3a-bfd40327948f.jpeg` | 16 appetizers, 6 catering salads, 15 pasta/rice entries; small/large, medium wings, half/full salads, dozen clams |
| `photo-3` · `1c59c989-e57d-43eb-ad85-c25154cdd90b.jpeg` | Sandwiches 24–47 and six salad/continuation records; printed sandwich subheadings retained in source locators |
| `photo-4` · `9ab9f5c6-b6ca-4ddb-8a41-a8dd34cee2d3.jpeg` | Breakfast sandwiches and unnumbered egg items, 10 omelets, 3 platters, 2 pancake sizes and deluxe breakfast; printed add-on 22 modeled as pancake toppings |
| `photo-5` · user attachment supplied December 20, 2026 | 21 unique Special Sandwiches from 22 printed rows, removable ingredients, bread and dressing choices; Chicken Parm deduplicated |
| `photo-6` · breakfast board supplied December 20, 2026 | 7 breakfast rows, 5 omelets and 6 platter rows: nine additions and nine linked reviews; breakfast sides and extra charges recorded |

There are 135 draft products in 14 categories and 137 review notes. Six salad records include ambiguous/continued rows intentionally retained for correction instead of discarded. Even an entry with no ambiguity note begins pending review and unpublished.

## Transcription rules

- Product names retain readable wording, including abbreviated or awkward names such as `L/F/ Swiss`, `with Fresh Mozzarella`, `Penne with Zucchini Sauce Red`, and the printed `Heros` heading. Serving/presentation descriptions are preserved as text or structured fields.
- Base and portion prices remain `NULL`. Photo 5's roll prices are reference text in item review notes, not current prices. Its bread choices use the user-confirmed charges: Roll `0`, Wrap `300`, Hero `300` cents. All other option charges remain `NULL`.
- Food ingredients explicitly listed for sandwiches and omelets are split into individually removable defaults. Required alternatives such as Reuben meat/dressing or Parmigiana choice are selectable groups rather than being simultaneously included. Named dishes are not expanded into guessed recipes; allergens and full recipes are not inferred.
- Photo 3's explicit Roll/Wrap/Hero header supports its bread choice. Fixed breads such as the Everything Bagel Nova Lox and named wraps are retained rather than given unrelated options. Breakfast bread/cheese/extras are limited to the applicable egg sandwiches. Protein already lists egg whites, so it has no redundant egg-white substitution.
- Pancake additions, alternate cheeses, dressings, preparation choices and hero shapes have unknown charges. A required choice may ultimately be included at no charge, but only the owner can confirm that by setting zero.
- Breakfast catering descriptions omit coffee/juice inclusions as requested. A source note records that omission; no beverage products or options are imported.
- Small/large/half/full labels do not imply invented numbers of servings. Unknown minimums/units remain null and block quoting until confirmed. The stated person minimums, platter serving ranges and hero foot limits are structured.
- Foot minimums do not establish whether letters, circles or bagel wheels follow identical portion rules. Confirm special shapes before resolving those notes; create appropriate option/variant rules if needed.

## Owner decisions needed

Repeated Tomato, Fresh Mozzarella and Bacon are preserved in source wording but represented once as a default ingredient, with a review note. The second salad number 49, items 51–52, Fried Eggplant combinations 26–28, Buffalo Chicken/Chicken Caesar wording and a Grilled Chicken entry under Fried Chicken remain flagged.

Cream cheese flavors for breakfast packages, eligible platter varieties, slash-separated side salads, unspecified smaller buffet sizes and egg preparation styles must be confirmed. Catering tray sizes have no invented serving counts or minimums. Cropped neighboring columns are recorded as gaps; unreadable names are not invented.

Use the owner studio to correct names/descriptions/defaults, add confirmed missing option groups, enter current prices and resolve each note with a reason. A review note is evidence for an owner decision, not an instruction from the photograph. Confirm all details before publication; photographs are historical references, not current menu authority.

## Special Sandwiches — December 20 addition

Reuben, Blazer, Americano, Cuban, Tottenville, Page Special, Chop Cheese, Mustang, Chicken Parm, Peter Lugar, Cheesestake, 10307, Buffalo Bill, Body Builder, Hello Honey, Yankees, Italiano, Siscilian, Hail Ceaser, Don Carleone and God Father are represented. Existing numbered sandwiches remain separate because their recipes differ; the new Reuben does not replace item 45.

The user confirmed the handwritten **+$3 for both Wrap and Hero**, superseding the printed footer's +$2/+$4. The listed roll prices ($9.99–$12.99) still need current-price confirmation. Reuben requires Russian or 1000 Island; Siscilian requires Italian or Caesar; 10307 requires grilled or fried chicken; Mustang and Yankees require a dressing choice. The footer's 18 dressings are optional additions on other items, with unknown charges pending review.

Printed product spellings are preserved and flagged where appropriate. Ingredient spelling and mozzarella abbreviations are normalized with a source review note. God Father's “Sun Dried Peppers” is retained and flagged instead of silently changing it to tomatoes. Cropped prices along the left edge cannot identify other products and are omitted.

## Breakfast board — December 20 addition

New items are Cream Cheese Bagel / Roll, Butter Bagel / Roll, Flavored Cream Cheese Bagel, Eggs & Cheese on Bagel / Roll, Eggs & Meat on Bagel / Roll, Eggs, Meat & Cheese, Deluxe Breakfast Combination, Stuffed French Toast (2 Pieces), and Pancakes (3 Pieces). The three bagel/spread entries have their own category; other additions use the existing breakfast categories.

The two-piece stuffed toast offers Cream Cheese or Nutella as a required filling. Three-piece pancakes have optional Chocolate Chips or Blueberries. Egg sandwich additions offer Bagel, Roll, Wrap, Hero or Croissant and an optional Home Fries or Hash Brown side. Meat, cheese types and flavored cream cheese varieties are not enumerated in this photo; they remain owner decisions rather than invented options. The Deluxe line's separator is unclear: confirm whether French toast and pancakes are combined or alternatives, and merge it with `pancakes-23` if it is the same dish. No breakfast base or pancake count is assumed for that draft.

Two Eggs on Roll, Western, Irish, Italian, Protein, Garden, Monte Cristo, Hungry Man and Nova Lox are linked to existing records. The notes preserve the new source wording without overwriting recipes: all five pictured omelets mention toast, Italian omits the older mozzarella, Garden omits zucchini, and Protein abbreviates egg whites as EW. Monte Cristo omits the earlier precise egg count; Hungry Man does not give quantities; Nova Lox does not specify an everything bagel. Review these differences in each item's editor. Unresolved linked notes can hide an already-published affected item until resolved.

Readable breakfast and omelet prices are retained in review notes. All six platter prices are cropped at the right edge, so no missing digits are inferred. The board lists Wrap +$1, Hero +$3, Croissant +$2, Home Fries / Hash Brown +$1.50 and pancake toppings +$1; these remain reference notes with `NULL` charges until confirmed. The previously confirmed +$3 upgrades apply only to Special Sandwiches.
