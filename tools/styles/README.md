# styles

Extracts the eight looks of ReUI / shadcn create (vega, nova, maia, lyra,
mira, luma, sera, rhea) from their registries into data qrp-shadcdn ships,
so every component (`components/`) and ReUI primitive (`reui/`) can render
in any of them. new-york stays qrp-shadcdn's default.

ReUI and shadcn publish each look twice, `base-<look>` and `radix-<look>`.
The two differ only in the React primitive library (Base UI or Radix), which
qrp-shadcdn replaces, so a look is one style here, read from `radix-<look>`
(the same family as qrp-shadcdn's parts and the harness's reference).

Nothing in this folder ships; its output in `styles/` does.

## Running it

```sh
node tools/styles/bin/extract.js             # every look (cached downloads)
node tools/styles/bin/extract.js nova lyra   # some looks
node tools/styles/bin/extract.js --refresh   # re-download everything
STYLES_OUT=/tmp/looks node tools/styles/bin/extract.js   # write elsewhere, to diff against styles/
```

Downloads are throttled (one request at a time, a pause in between; reui.io
throttles bursts) and cached in `tools/styles/cache/` (gitignored), so a re-run
works offline. A refresh is ~1,500 requests, a few minutes.

## Sources

| What | Where |
|---|---|
| shadcn's stock components, per look | `https://ui.shadcn.com/r/styles/radix-<look>/<name>.json` (names from that style's `registry.json`, `registry:ui` items) |
| the default look, new-york | `https://ui.shadcn.com/r/styles/new-york-v4/<name>.json` |
| ReUI's primitives, per look | `https://reui.io/r/radix-<look>/<name>.json` (names: `registry:ui` items of ReUI's index, `tools/reui-port/src/registry`) |
| a look's theme | `https://ui.shadcn.com/init?base=radix&style=<look>&…`: the `registry:base` item `shadcn init` applies for the look's preset (tokens, fonts) |
| fonts | `https://ui.shadcn.com/r/styles/radix-<look>/font-<name>.json` |

The presets (font, heading font, base color per look) are shadcn create's, as
the shadcn CLI lists them (`src/sources` `PRESETS`): vega Inter, nova Geist,
maia Figtree, lyra JetBrains Mono, mira / luma / rhea Inter, sera Noto Sans
with Playfair Display headings on the taupe palette. Radius is the default
(0.625rem) for all. Icon libraries differ per preset (hugeicons, phosphor…);
qrp-shadcdn keeps lucide.

## What is extracted

`src/parse` reads every `.tsx` file of an item with Babel:

- every `cva()`: base, `variants`, `compoundVariants`, `defaultVariants`;
- every element with a static `data-slot`, and what its `className` gives it:
  string literals (and constant strings they name) are the slot's `base`, a
  call to one of the item's cvas is its `cva` (with any static variant props,
  `buttonVariants({ variant: "outline" })`). Conditional classes
  (`cond && "…"`, ternaries) and the caller's `className` are left out: they
  are not the slot's own.

- the unslotted elements right inside a slot (`inner`, in order); a Base UI
  part that renders another element (`render={<span className="…" />}`, the
  ComboboxItem indicator) counts with that element's classes.

- a component's root element that has no `data-slot` (shadcn's
  `ButtonGroupText`) is keyed `@<Component>` (`@ButtonGroupText`), for stock
  components only; qrp-shadcdn's matching part names it with `part()`'s
  `name` option.

The first element with classes defines a slot; a later different one is
reported as defined twice (ReUI's views repeat a few slots).

`src/emit` then rewrites what the shadcn CLI rewrites on install (`cn-font-heading`
becomes `font-heading`, the other `cn-*` markers go), renames Radix's CSS
variables to qrp's in stock slots (`--radix-*-content-transform-origin` →
`--qrp-transform-origin`…, as `components/` does), and writes:

| File | What |
|---|---|
| `styles/data/base.js` | the default look, everything: new-york for `ui`, radix-vega for `reui` (what `reui/` is ported from) |
| `styles/data/<look>.js` | the slots and cvas that look changes from `base` (vega's `reui` is empty: `reui/` already is vega) |
| `styles/<look>.css` | the look's theme: `:root` / `.dark` tokens, `--font-sans` / `--font-heading` / `--font-mono`, and the radius scale (radix looks multiply `--radius`; new-york subtracts pixels) |
| `styles/<look>.js` | the module an app imports: `setStyle(data, base)` |

## Data shape

```js
export default {
	look: "nova",
	ui: {                                  // shadcn's stock components
		slots: {
			"card-header": { base: "group/card-header … px-(--card-spacing)" },
			"button": { cva: "buttonVariants" },
			"pagination-link": { cva: "buttonVariants", props: { variant: "ghost" }, base: "…" },
			"accordion-content": { base: "…", inner: ["pt-0 pb-4"] },   // unslotted children it wraps, in order
			"@ButtonGroupText": { base: "…" }                           // a root without a data-slot
		},
		cva: {
			buttonVariants: { base, variants: { variant: {…}, size: {…} }, compoundVariants, defaultVariants }
		}
	},
	reui: {                                // ReUI's primitives
		slots: {…}, cva: {…},
		// per ReUI file, its class strings this look changes, as [vega, look]
		// pairs; a third entry is the slot whose className holds the string
		// ("" for an unslotted element), none for a constant (any of `slots`)
		swaps: { "cascader/cascader.tsx": { slots: ["cascader-trigger", …], pairs: [["…", "…", "cascader-chip"], …] } },
		names: [...]                       // base.js only: every slot ReUI writes
	}
};
```

`swaps` exist because qrp-shadcdn's ReUI ports (`reui/`) copy radix-vega's
strings however ReUI composes them (constants, `cn()` pieces): the runtime
swaps a vega string for the look's where a node carries it whole, on the
slots the string belongs to; on unslotted elements under one of the item's
slots when it is two classes or longer (a cascader trigger's chevron); and on
unslotted elements anywhere when it is four classes or longer.

`ui` and `reui` are separate because ReUI reuses a few stock slot names
(`alert`, `badge`, `scroll-area-viewport`).

## Using the data: `classesFor(look, slot, variants)`

For tools that write source, such as a registry builder copying a component
into an app with one look's classes inlined:

```js
import styles from "./tools/styles/index.js";

styles.classesFor("nova", "button", { variant: "outline", size: "sm" });
styles.classesFor("lyra", "card-header");
styles.classesFor("nova", "reui:badge", { variant: "success-light" }); // ReUI's Badge, not the stock one
styles.classesFor("new-york", "button");                             // qrp-shadcdn's default
styles.classesFor("mira", "@ButtonGroupText");                       // a part without a data-slot
styles.cvaFor("maia", "buttonVariants");    // the whole cva, to emit a variants() call
styles.slotsOf("lyra");                     // { ui: [...], reui: [...] }
```

`classesFor` returns the slot's full class string in that look: the cva's base,
the variant classes for the values given (cva defaults for the rest, and the
slot's own static props), compound variants that match, then the slot's own
classes. It returns null for a slot no look defines. A slot the look does not
change returns the default's classes, which is what qrp-shadcdn renders.

The same function ships for apps as `lookClasses(data, base, slot, variants)`
from `@nemanjan00/qrp-shadcdn/styles` (`styles/classes.js`, no DOM needed).

## How a look is applied at runtime

See `styles/index.js`. In short: `import "@nemanjan00/qrp-shadcdn/styles/nova.js"`
registers a hook (`utils/style-hook.js`) that `part()` and `variants()` consult
by slot, so the look's classes replace the default's and the caller's `class`
still wins; elements that set their own classes (an `el()` with a data-slot)
are patched by a MutationObserver that swaps the default's classes for the
look's and keeps the rest. Without a look import none of this loads, and
`part()` pays one null check.

Tailwind must see the look's classes, and the theme must load after qrp-shadcdn's:

```css
@import "tailwindcss" source(none);
@import "tw-animate-css";
@import "@nemanjan00/qrp-shadcdn/theme.css";
@import "@nemanjan00/qrp-shadcdn/styles/nova.css";
@import "@fontsource-variable/geist";          /* the look's font, npm install it */

@source "../node_modules/@nemanjan00/qrp-shadcdn/components";
@source "../node_modules/@nemanjan00/qrp-shadcdn/reui";
@source "../node_modules/@nemanjan00/qrp-shadcdn/styles/data/nova.js";
```

## Checking a look

`tools/reui-port` compares the ports against ReUI's React app in any look:
`node bin/look-reference.js nova --sample` installs a reference app in that
look, `REUI_STYLE=nova npm run compare` runs the qrp side in it (see that
README).
