---
title: Get Started
description: Install qrp-shadcdn, set up Tailwind, and render your first component.
---

# Get Started

This page sets up the whole package from npm in a project you already have:
you import the components and get fixes with `npm update`. To own the source
instead, copying in only the components you use, follow the
[Tutorial](/docs/tutorial/): from an empty folder to a deployed app in ten
minutes with `npx shadcn@latest add @qrp/<name>`.

## Let an AI agent do it

Paste this prompt into Claude Code, Cursor or any coding agent, then describe
the app you want:

```text
Build a web app with qrp-shadcdn: shadcn/ui components rewritten for qrp,
a tiny reactive framework with no React, no JSX, no virtual DOM.

Before writing code, read https://qrp-shadcdn.onrender.com/llms.txt for the
install rules and page index (every docs page has a .md twin, and
llms-full.txt has them all in one file). The essentials:

- Install with the shadcn CLI. components.json needs
  "registries": { "@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json" },
  plus "tsx": false and a jsconfig.json with @/* path aliases.
  Then: npx shadcn@latest add @qrp/button @qrp/card ...
  (fallback without the CLI: npx @nemanjan00/qrp-shadcdn add <name>)
- Components are plain functions: Component(props?, ...children) returning
  real DOM nodes. Import from @nemanjan00/qrp-shadcdn (copied source from
  @/components/ui/* after the CLI add).
- State: const s = state({ ... }); mutate it and the DOM follows.
  Reactive text and attrs are thunks: () => `Hi ${s.name}`.
  Inputs bind with bind: [s, "key"].
- Never write JSX, hooks, or React idioms. Plain JS only.

My app: <describe your app here>
```

For a permanent setup, install the [Agent Skill and MCP server](/docs/agent-skills/)
instead: the agent then searches and adds components itself.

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

Each ReUI primitive has its own entry, `@nemanjan00/qrp-shadcdn/reui/<name>`
(`/reui/rating`, `/reui/data-grid`…). Import from it: it needs only the
optional peers that primitive uses, and most use none.

```bash
npm i @tanstack/table-core @tanstack/virtual-core   # only if you use Data Grid
```

| Primitive (entry) | Uses |
| :-- | :-- |
| Data Grid (`/reui/data-grid`), Data Grid Cell Selection (`/reui/data-grid-cell-selection`) | `@tanstack/table-core`, `@tanstack/virtual-core` |
| Cascader (`/reui/cascader`) | `@tanstack/virtual-core` |
| Event Calendar (`/reui/event-calendar`), Gantt (`/reui/gantt`) | `date-fns`, `@date-fns/tz` |
| Date Selector (`/reui/date-selector`), Filters (`/reui/filters`) | `date-fns` |
| Phone Input (`/reui/phone-input`) | `libphonenumber-js` |
| Code Block (`/reui/code-block`) | `shiki` (loaded on demand) |
| Every other primitive | none |

The aggregate entry, `@nemanjan00/qrp-shadcdn/reui`, still exports every
primitive. Importing anything from it, even just `Rating`, needs all the
optional peers: Vite and Rollup link every module the entry re-exports
before they tree-shake, and fail with `MISSING_EXPORT` when one is missing.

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
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { Stepper, StepperItem, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { DataGrid, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Button } from "@nemanjan00/qrp-shadcdn";
```

`Alert` and `Badge` exist in both: the stock ones in the main entry, ReUI's
(with more variants) in `/reui/alert` and `/reui/badge`.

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
