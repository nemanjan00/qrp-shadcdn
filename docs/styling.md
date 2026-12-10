---
title: Styling
description: Theme tokens, dark mode, and the looks that restyle every component.
---

# Styling

## Theme tokens

The theme is shadcn's: CSS variables such as `--background`, `--primary`,
`--border` and `--radius`, set in `@nemanjan00/qrp-shadcdn/theme.css`. To
re-skin everything, override them after the theme import. Any theme from
[ui.shadcn.com/themes](https://ui.shadcn.com/themes) pastes straight in.

```css
@import "@nemanjan00/qrp-shadcdn/theme.css";

:root {
	--primary: oklch(0.55 0.2 260);
	--radius: 0.75rem;
}
```

## Dark mode

Add the `dark` class to `<html>`. The theme defines the dark values under
`.dark`.

```js
document.documentElement.classList.toggle("dark", true);
```

## Classes

A component's `class` prop is merged with its own classes, and yours win
conflicts (`cn()` resolves them the way tailwind-merge does). `cn` and
`variants` (the cva equivalent) are exported for your own components.

```js
import { Button, cn, buttonVariants } from "@nemanjan00/qrp-shadcdn";

Button({ class: "w-full rounded-full" }, "Wide and round");
el("a", { href: "/", class: cn(buttonVariants({ variant: "outline" }), "gap-2") }, "Home");
```

In a wrapper of your own, join the caller's `class` with `cn()` rather than
`+`. When any piece is a thunk, `cn` returns a thunk, so a live class stays live:

```js
const Row = (props, ...children) => el("div", { class: cn("flex items-center gap-2", props.class) }, ...children);

Row({ class: () => (s.selected ? "bg-accent" : "") }, "Inbox");   // follows s.selected
```

`"flex " + props.class` would turn the thunk into its source text instead.

## Looks

new-york is the default look. The <!-- stats:extra-looks-word -->eight<!-- /stats --> looks of shadcn create and ReUI (vega,
nova, maia, lyra, mira, luma, sera and rhea) restyle every component and ReUI
primitive. Use the look switcher on any page of this site to compare them.

To use a look, import it once before anything renders:

```js
import "@nemanjan00/qrp-shadcdn/styles/nova.js";
```

Then install the look's font (table below) and tw-animate-css, and add the
look's tokens, font and classes to your Tailwind build:

```bash
npm i -D tw-animate-css @fontsource-variable/geist
```

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@nemanjan00/qrp-shadcdn/theme.css";
@import "@nemanjan00/qrp-shadcdn/styles/nova.css";
@import "@fontsource-variable/geist";

@source "../node_modules/@nemanjan00/qrp-shadcdn/components";
@source "../node_modules/@nemanjan00/qrp-shadcdn/reui";
@source "../node_modules/@nemanjan00/qrp-shadcdn/styles/data/nova.js";
```

| Look | Font (npm package) |
| :-- | :-- |
| new-york | your own |
| vega, mira, luma, rhea | `@fontsource-variable/inter` |
| nova | `@fontsource-variable/geist` |
| maia | `@fontsource-variable/figtree` |
| lyra | `@fontsource-variable/jetbrains-mono` |
| sera | `@fontsource-variable/noto-sans`, `@fontsource-variable/playfair-display` |

A look replaces each part's default classes slot by slot (by `data-slot`).
The `class` you pass still wins. Pick the look before rendering: nodes
rendered under one look keep it.

`@nemanjan00/qrp-shadcdn/styles` also exports `setStyle`, `getStyle` and
`lookClasses(data, base, slot, variants)`, which returns a part's classes in a
look without a DOM.

### What a look costs

A look's module carries the classes for every component and ReUI primitive,
so it adds the same JavaScript whatever you render; bundlers cannot
tree-shake it. Measured with esbuild (bundled, minified, gzip -9):

| Bundle | min+gzip |
| :-- | --: |
| Rating (`@nemanjan00/qrp-shadcdn/reui/rating`), with qrp's core | 11.3 KB |
| Rating + `styles/nova.js` | 65.4 KB |
| added by nova | 54 KB |
| added by vega / the other looks | 39 KB / 54 to 59 KB |

A large app pays it once. For a page with a few components, new-york (no look
import) is the light option, and an ejected component has its look
written into its source instead (below).

## Looks in the registry

Each look is also a registry style. With `"style": "radix-nova"` (or
`base-nova`) in components.json, the shadcn CLI installs sources with the
look's classes written in, and the `qrp-setup` item adds the look's CSS lines
and font. See [Registry](/docs/registry/).
