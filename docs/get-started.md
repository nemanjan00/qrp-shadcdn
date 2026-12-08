---
title: Get Started
description: Install qrp-shadcdn, set up Tailwind, and render your first component.
---

# Get Started

## Prerequisites

- A bundler such as Vite, esbuild, Rollup or webpack. The CDN bundle (at the
  end of this page) is for prototypes only.
- Tailwind CSS v4, if you write your own classes or install patterns and
  blocks. The prebuilt stylesheet covers the components alone.
- qrp's own docs. Every component is built on qrp, so its rules apply to your
  code too: read [SHARP-EDGES](https://github.com/nemanjan00/qrp/blob/master/docs/SHARP-EDGES.md),
  [API](https://github.com/nemanjan00/qrp/blob/master/docs/API.md) and
  [RECIPES](https://github.com/nemanjan00/qrp/blob/master/docs/RECIPES.md) first.

## Install

```bash
npm i @nemanjan00/qrp @nemanjan00/qrp-shadcdn
```

qrp is a peer dependency, so your app and the components share one copy of
qrp's reactive core.

Importing anything from the ReUI entry (`@nemanjan00/qrp-shadcdn/reui`), even
just `Rating`, needs its optional peers installed. Vite and Rollup link every
module the entry re-exports before they tree-shake, and fail with
`MISSING_EXPORT` when one is missing. Only the code you use ends up in the
bundle:

```bash
npm i date-fns @date-fns/tz @tanstack/table-core @tanstack/virtual-core libphonenumber-js
```

| Primitive | Uses |
| :-- | :-- |
| Data Grid | `@tanstack/table-core`, `@tanstack/virtual-core` |
| Cascader | `@tanstack/virtual-core` |
| Event Calendar, Gantt, Date Selector, Filters (date fields) | `date-fns`, `@date-fns/tz` |
| Phone Input | `libphonenumber-js` |
| Code Block | `shiki` (loaded on demand; install it only if you use Code Block) |

Patterns and blocks draw their icons with `lucide`: `npm i lucide`.

## Tailwind

Install Tailwind v4 and tw-animate-css (the theme's enter and exit
animations). With Vite:

```bash
npm i -D tailwindcss @tailwindcss/vite tw-animate-css
```

```js title="vite.config.js"
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({ plugins: [tailwindcss()] });
```

Import the theme into your Tailwind v4 stylesheet, and point Tailwind at the
package so it generates the classes the components use:

```css title="src/style.css"
@import "tailwindcss";
@import "tw-animate-css";
@import "@nemanjan00/qrp-shadcdn/theme.css";

@source "../node_modules/@nemanjan00/qrp-shadcdn/components";
@source "../node_modules/@nemanjan00/qrp-shadcdn/reui";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils";
@source "../node_modules/@nemanjan00/qrp-shadcdn/icons";
```

The paths are relative to the stylesheet. Patterns and blocks you install are
in your own source folder, which Tailwind already scans.

Without your own Tailwind build, import the prebuilt stylesheet instead. It
holds the theme and every class the components use, and nothing else:

```js
import "@nemanjan00/qrp-shadcdn/qrp-shadcdn.css";
```

## Your first component

```js title="src/main.js"
import { state, mount } from "@nemanjan00/qrp";
import { Button, Card, CardHeader, CardTitle, CardContent, Input } from "@nemanjan00/qrp-shadcdn";
import "./style.css";

const s = state({ name: "" });

mount(document.getElementById("app"), () => Card({ class: "m-8 max-w-sm" },
	CardHeader(CardTitle("Hello")),
	CardContent({ class: "grid gap-3" },
		Input({ placeholder: "Your name", bind: [s, "name"] }),
		Button({ onclick: () => alert(`Hi ${s.name}`) }, "Greet"))));
```

Every component is `Component(props?, ...children)`, like qrp's `el()`:

- `props` is optional, so `Button("Save")` works.
- Everything `el()` accepts works: attributes, `on*` listeners,
  `bind: [state, "key"]`, and thunks (`() => value`) for reactive values.
- `class` merges with the component's classes. `className` works too.
- `as` swaps the tag, in place of shadcn's `asChild`:
  `Button({ as: "a", href: "/docs" }, "Docs")`.
- Values such as `value`, `checked` and `open` take a plain value, a
  `[state, "key"]` pair or a thunk, plus `default*` and `on*Change`.

## ReUI primitives

The ReUI primitives come from their own entry:

```js
import { DataGrid, Filters, Stepper, Rating } from "@nemanjan00/qrp-shadcdn/reui";
import { Button } from "@nemanjan00/qrp-shadcdn";
```

`Alert` and `Badge` exist in both entries: the stock ones in the main entry,
ReUI's (with more variants) in `/reui`.

## Copy from the site

Every pattern, block and template on this site is one or a few files of plain
JavaScript. You can either:

- install it with the shadcn CLI (`npx shadcn@latest add @qrp/<name>`, see
  [Registry](/docs/registry/)), or
- open its **Code** tab and copy the file into your project.

## CDN, prototypes only

For a single HTML file, a demo or a REPL, one module and one stylesheet need
no install:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.css">
<script type="module">
	import { state, mount, Card, Input, Button } from "https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.js/+esm";

	const s = state({ name: "" });
	mount(document.body, () => Card({ class: "m-8 max-w-sm p-6" },
		Input({ placeholder: "Your name", bind: [s, "name"] }),
		Button({ onclick: () => alert(`Hi ${s.name}`) }, "Greet")));
</script>
```

Do not ship an app on the CDN. It loads every component whether you use it or
not, it depends on someone else's server, and it is easy to load qrp twice.
Take qrp's core (`state`, `el`, `mount`, …) from the same URL, never from a
second one. The CDN bundle does not include the ReUI primitives.

## Next steps

- [Styling](/docs/styling/): theme tokens, dark mode and the looks.
- [Registry](/docs/registry/): install source with the shadcn CLI.
- [Components](/components/): every component with its API and examples.
