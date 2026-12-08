# Adapting installed code (reuse-first)

Blocks, templates and `c-*` examples ship finished. Your job is to wire real data and fit the app, not to redesign. The output should look like the block's author built it for this product.

## Preserve the design

- Change **data, copy and props**; keep the **structure and classes**. Make the smallest change that wires the real data. If your diff touches `class` strings and element structure more than data and props, stop and reuse.
- Do not swap components for hand-rolled ones, restructure the layout, re-skin spacing, radius or colors, or add decorative chrome.
- Want a different look? Switch the look (see [styles.md](./styles.md)) or `search` for a block whose design already fits.

## Reuse the parts

- **Examples are building parts.** A `c-*` example is one correct pattern. Before composing from scratch, `get_examples(component)` and reuse the closest one's wiring.
- **Reuse a block's own elements.** Need more rows, cards or sections? Map real data through the block's existing element (a `Row`/`Card` function), never parallel markup.

## Don't invent

- Never write a prop, variant, export or `@qrp/` name you did not read in `get_component`, an installed file or a tool result. `validate_usage` checks them.
- If a getter returns `found: false` or `search` returns nothing, say so and fall back (compose from components, or ask); never fabricate an install command or an API.

## What to change vs leave alone

- **Change:** the item's own data, copy and props, and its layout to fit the app.
- **Leave alone:** `components/ui`, `components/reui` and `lib/qrp-shadcdn` (ejected sources) unless the user wants to own a change; the theme CSS.
- Blocks are plain ES modules with a default export; keep them framework-free (no router or fetch library baked into the block; pass data in).

## Sample data -> real data

- Replace every placeholder. Model data as arrays of plain objects; render changing arrays with `list(() => s.rows, (row) => row.id, Row)`, never by duplicating markup per row.
- Put fetched data into `state()` and let the bindings update; never rebuild the page to show new data.
- Don't read the clock or `Math.random()` while building a list row's markup; compute it in the data.
- Keep small formatters next to the data (`Intl.NumberFormat`, `date-fns` when the app already has it).

## Believable content

- Realistic labels, counts, timestamps and statuses that map to a real workflow ("Mara Lind", `$1,284.50`, 37 open orders), not "John Doe" and round numbers.
- No decorative buttons, fake tabs, meaningless toggles, equal-weight card walls or ornamental icons. Every element does something, and the layout holds with long names, empty values and crowded data.
