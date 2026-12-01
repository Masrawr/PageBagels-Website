# Historical menu transcription review

Four user-supplied photographs are the source of the food catalog. Their original filenames are stored in `menu_sources`; each product includes a source ID and printed item number or named section locator. The actual photos remain in the original attachments; copying them from the temporary Photos export path was not available during this run. Keep your originals for owner review. No image files are included in public packaging.

| Source | Readable content represented |
| --- | --- |
| `photo-1` · `42b24fbd-3564-4605-a101-085cc6dc0e76.jpeg` | 3 breakfast catering packages, 3 platters, 8 catering heros; person minimums, serving ranges, 3–6-foot hero limits and special shapes |
| `photo-2` · `21a76544-d4fa-4f21-ba3a-bfd40327948f.jpeg` | 16 appetizers, 6 catering salads, 15 pasta/rice entries; small/large, medium wings, half/full salads, dozen clams |
| `photo-3` · `1c59c989-e57d-43eb-ad85-c25154cdd90b.jpeg` | Sandwiches 24–47 and six salad/continuation records; printed sandwich subheadings retained in source locators |
| `photo-4` · `9ab9f5c6-b6ca-4ddb-8a41-a8dd34cee2d3.jpeg` | Breakfast sandwiches and unnumbered egg items, 10 omelets, 3 platters, 2 pancake sizes and deluxe breakfast; printed add-on 22 modeled as pancake toppings |

There are 105 draft products. Six salad records include ambiguous/continued rows intentionally retained for correction instead of discarded. The 73 review notes include product ambiguities, unspecified catering quantities and five source-level notes. Even an entry with no ambiguity note begins pending review and unpublished.

## Transcription rules

- Product names retain readable wording, including abbreviated or awkward names such as `L/F/ Swiss`, `with Fresh Mozzarella`, `Penne with Zucchini Sauce Red`, and the printed `Heros` heading. Serving/presentation descriptions are preserved as text or structured fields.
- Historical prices are absent from the structured import and seed. Every base, portion and option charge starts `NULL`.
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
