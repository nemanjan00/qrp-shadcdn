# shadcn/ui, without React

**qrp-shadcdn** is [shadcn/ui](https://ui.shadcn.com) without React: the same
components, look and class strings, rendering real DOM. Like shadcn, **you own
the code**. The shadcn CLI copies the components you pick into your project as
plain JavaScript you edit, and only what you use lands in your app. The one
dependency they share is [qrp](https://github.com/nemanjan00/qrp), a <!-- stats:qrp-core -->~6.2 KB<!-- /stats --> reactive core that stays an npm package.

**New here? Start with the [10-minute tutorial](docs/tutorial.md).** From an
empty folder to a deployed app: a Vite project, `npx shadcn@latest add
@qrp/button`, an edit to the copied Button, a pattern made your own, state, a
list, a form, then static files on any host.

**[▶ Live demo](https://qrp-shadcdn.onrender.com/)** ·
**[Docs](https://qrp-shadcdn.onrender.com/docs/)** ·
[Components](https://qrp-shadcdn.onrender.com/components/) ·
[Patterns](https://qrp-shadcdn.onrender.com/patterns/) ·
[Blocks](https://qrp-shadcdn.onrender.com/blocks/) ·
[Templates](https://qrp-shadcdn.onrender.com/templates/) ·
[MCP](docs/mcp.md) ·
[npm](https://www.npmjs.com/package/@nemanjan00/qrp-shadcdn) ·
[qrp](https://qrp.nemanja.top/) ·
[Changelog](CHANGELOG.md)

```sh
npm i @nemanjan00/qrp
# components.json: "registries": { "@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json" }
npx shadcn@latest add @qrp/button @qrp/card @qrp/input
```

```js
import { state, mount } from "@nemanjan00/qrp";
import { Button } from "./components/ui/button.js";
import { Card, CardHeader, CardTitle, CardContent } from "./components/ui/card.js";
import { Input } from "./components/ui/input.js";

const s = state({ name: "" });

mount(document.body, () => Card({ class: "m-8 max-w-sm" },
	CardHeader(CardTitle("Hello")),
	CardContent({ class: "grid gap-3" },
		Input({ placeholder: "Your name", bind: [s, "name"] }),
		Button({ onclick: () => alert(`Hi ${s.name}`) }, "Greet")
	)
));
```

That is the whole app: no JSX, no providers, and `src/components/ui/` holds
the three components as files you can change. Any bundler works (Vite,
esbuild, Rollup, webpack). [Install](#install) has the full setup, and the
other two ways in: import the whole package from npm if you prefer updates to
ownership (your bundler still keeps only what you import), or the
[CDN bundle](#cdn--prototypes-only) for a single-file prototype. Use the CDN for
prototypes, not for an app you ship.

> **📚 Before you write code, read qrp's docs.** Every component is built on
> qrp, so its rules apply to your app code too. They ship in the package at
> `node_modules/@nemanjan00/qrp/docs/`:
>
> - **[SHARP-EDGES.md](https://github.com/nemanjan00/qrp/blob/master/docs/SHARP-EDGES.md)**:
>   behaviors that bite once. Thunk vs. value reactivity, `list()` keys,
>   cleanup with `onDispose` (there is no `ondisconnect`), one copy of qrp per page.
> - **[API.md](https://github.com/nemanjan00/qrp/blob/master/docs/API.md)**:
>   every export of qrp's core (`state`, `effect`, `onChange`, `el`, `when`,
>   `list`, `mount`, `scoped`, `onDispose`, `router`, …) and modules, with signatures.
> - **[RECIPES.md](https://github.com/nemanjan00/qrp/blob/master/docs/RECIPES.md)**:
>   "I'm about to write X" → the qrp helper that already does it (polling,
>   WebSocket, CSV export, hosting a canvas or chart widget, …).

## What's in it

- <!-- stats:components -->68<!-- /stats --> shadcn/ui components (Dialog, Select, Combobox, DataTable, Sidebar,
  Chart, Sonner and the rest), ported from the v4 sources.
- <!-- stats:primitives -->27<!-- /stats --> primitives ported from [ReUI](https://reui.io) (Data Grid, Filters,
  Event Calendar, Gantt, Kanban, Stepper…).
- <!-- stats:patterns -->1,265<!-- /stats --> copy-in patterns (ReUI's examples, each checked against ReUI's
  React rendering), <!-- stats:blocks -->261<!-- /stats --> blocks and <!-- stats:templates -->6<!-- /stats --> page templates
  (`npx @nemanjan00/qrp-shadcdn create <template>`).
- <!-- stats:looks -->9<!-- /stats --> looks, a shadcn registry (`npx shadcn add @qrp/<name>`), and an MCP
  server and Agent Skill for coding agents.

## Why without React?

shadcn/ui is the best-looking component set around — and it assumes React,
Radix and a Tailwind build. For a dashboard, an admin panel or a device UI, that
is a lot of machinery to pay for. qrp-shadcdn keeps the shadcn look and API and
drops the machinery:

| | shadcn/ui on React | qrp-shadcdn |
|---|---|---|
| Runtime | React + ReactDOM (~45 KB gzip) + Radix | qrp core: **<!-- stats:qrp-core -->~6.2 KB<!-- /stats -->** gzip |
| An app that uses one `Button` | React's runtime comes along | **<!-- stats:button-app -->~6.6 KB<!-- /stats -->** gzip, qrp included |
| Build step | required (JSX, Tailwind) | **optional** — a `<script type="module">` works |
| Change one cell in a 10,000-row table | React 18 reconciles the list: ~800 µs | **~0.8 µs**, exactly 1 DOM node touched |
| State | `useState`, props, context, re-renders | a `Proxy` — mutate it, the bindings update |
| Getting it | copy component source in with the CLI | **the same**: `npx shadcn add @qrp/<name>` copies source you own; or npm (tree-shaken), or one CDN import |
| Look, class strings, composition | shadcn | **shadcn** — ported from the v4 sources |

Behavior is Radix's, reimplemented on qrp: keyboard navigation, focus trapping
and restoring, layered dismissal (Escape and outside clicks hit the right layer
when popups nest), `aria-*` wiring, `data-state` / `data-slot` attributes for
styling, enter/exit animations, an inert background and scroll lock behind
modals.

The single-cell timings are qrp's published measurements (2026-07-14, real
Chromium; React 18.2 production build, keyed + `React.memo`, `flushSync`; see qrp's
[benchmark notes](https://github.com/nemanjan00/qrp#-performance)); the sizes
are min+gzip, measured by `npm run stats` (esbuild, the same apps as the
tree-shake tests).

Built the way [shadcdn](https://github.com/magicpatterns/shadcdn) ships shadcn
for React — one ES module on a CDN — and, unlike it, tree-shakeable from npm.

## Install

### The registry + a bundler: you own the source (recommended)

```sh
npm i @nemanjan00/qrp
npx shadcn@latest add @qrp/button @qrp/dialog
```

The shadcn CLI copies each component, and the small helpers it needs, into
`src/components/ui/` and `src/lib/qrp-shadcdn/`; patterns and blocks land in
`src/components/examples/` and `src/blocks/`. Edit them like any of your
files. qrp is never copied: it stays one npm dependency, because two copies
of its core silently stop sharing reactivity. The first `add` also installs
`@nemanjan00/qrp-shadcdn` for its theme stylesheet. `components.json` and
`jsconfig.json` are in the [tutorial](docs/tutorial.md) and
[docs/registry.md](docs/registry.md).

### npm + a bundler: updates instead of ownership

```sh
npm i @nemanjan00/qrp @nemanjan00/qrp-shadcdn
```

```js
import { state, mount } from "@nemanjan00/qrp";
import { Button, Dialog } from "@nemanjan00/qrp-shadcdn";
import "@nemanjan00/qrp-shadcdn/qrp-shadcdn.css";
```

qrp is a peer dependency, so your app and the components share one copy. The
package entry is the plain ES-module source — one file per component, no side
effects — so the bundler keeps only what you import: a page using just `Button`
ships <!-- stats:button-app -->~6.6 KB<!-- /stats --> gzipped (qrp included), one with a `Dialog` <!-- stats:dialog-app -->~14.0 KB<!-- /stats -->.

### Self-hosted, no tooling

Copy `dist/qrp-shadcdn.js` (everything, in one file) and qrp's `dist/` next to
your page and map the names:

```html
<script type="importmap">
{ "imports": {
	"@nemanjan00/qrp": "/vendor/qrp/qrp.js",
	"@nemanjan00/qrp-shadcdn": "/vendor/qrp-shadcdn.js"
} }
</script>
```

The bundle imports nothing but the bare `@nemanjan00/qrp` specifier (the build
enforces it), so that single mapping is all it needs.

### CDN — prototypes only

For a single-file sketch, a demo or a REPL, one script import and one stylesheet
need no install:

```
https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.js/+esm
https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.css
```

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.css">
<script type="module">
	import { state, mount, el, Button } from "https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.js/+esm";
</script>
```

> **⚠️ Don't ship an app on the CDN.** It's a network dependency on someone
> else's server (one failed fetch and the page is blank), it loads every
> component whether you use it or not, and it's easy to end up with two copies
> of qrp. When the prototype becomes real, move to npm + a bundler (above) or
> self-host the files.

Use the `dist/qrp-shadcdn.js/+esm` path, not the package root: the root is the
unbundled source for bundlers.

**Import qrp from the same URL.** The bundle re-exports qrp's core (`state`,
`effect`, `el`, `mount`, `list`, `when`, `onDispose`, `router`, …) and `html`,
so take everything from this one module. Reactivity lives in qrp's module
state, and a second copy of qrp (from another CDN URL) won't see the
components' bindings. qrp ≥ 0.15.1 logs `qrp: a second copy of qrp's core
loaded` when that happens. Pin a version
(`…/qrp-shadcdn@X.Y.Z/dist/qrp-shadcdn.js/+esm`) so the page doesn't change
under you.

## Styling

`qrp-shadcdn.css` contains Tailwind's preflight, the shadcn theme tokens, and the
utilities the components use — nothing else. Three ways to go from there:

- **Just the components.** Link the CSS and write your own layout CSS.
- **Tailwind classes in your page, no build (prototypes).** Use Tailwind's
  browser build instead of the prebuilt CSS, plus our theme script (the browser
  build can't `@import` files, so the theme and tw-animate-css ship as a script
  that injects them). Then any utility works in `class`. Tailwind's browser
  build compiles CSS in the visitor's browser and is meant for development; for
  an app you ship, use your own Tailwind build (below).

  ```html
  <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
  <script src="https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/tailwind-theme.js"></script>
  ```

- **Your own Tailwind v4 build.** Skip the prebuilt CSS, install
  `tailwindcss` and `tw-animate-css` (`npm i -D tailwindcss @tailwindcss/vite
  tw-animate-css` with Vite) and import the theme:

  ```css
  @import "tailwindcss";
  @import "tw-animate-css";
  @import "@nemanjan00/qrp-shadcdn/theme.css";
  @source "../node_modules/@nemanjan00/qrp-shadcdn/dist";
  ```

**Theming** is shadcn's: override the CSS variables (`--primary`, `--radius`, …)
— any theme from [ui.shadcn.com/themes](https://ui.shadcn.com/themes) pastes
straight in. **Dark mode:** add `class="dark"` to `<html>`.

**Pointer cursor on buttons.** Tailwind v4's preflight no longer gives buttons
`cursor: pointer`, and shadcn's classes don't add it. `theme.css` (so the
prebuilt CSS, the theme script and the registry's `qrp-setup` too) carries the
base-layer rule shadcn's docs recommend for v4:

```css
@layer base {
  button:not(:disabled),
  [role="button"]:not(:disabled) {
    cursor: pointer;
  }
}
```

Disabled buttons keep the arrow, and a component's own `cursor-*` utility still
wins (menu and select items keep shadcn's `cursor-default`). Drop or override
it in your own `@layer base` if you prefer the arrow.

### Looks

new-york is the default. The <!-- stats:extra-looks-word -->eight<!-- /stats --> looks of shadcn create and ReUI (vega,
nova, maia, lyra, mira, luma, sera, rhea) restyle every component and ReUI
primitive: import the look once, before rendering, and add its theme and
classes to your Tailwind build (npm + a bundler only).

```js
import "@nemanjan00/qrp-shadcdn/styles/nova.js";
```

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@nemanjan00/qrp-shadcdn/theme.css";
@import "@nemanjan00/qrp-shadcdn/styles/nova.css";   /* tokens, fonts, radius scale */
@import "@fontsource-variable/geist";                 /* nova's font: npm install it */
@source "../node_modules/@nemanjan00/qrp-shadcdn/components";
@source "../node_modules/@nemanjan00/qrp-shadcdn/reui";
@source "../node_modules/@nemanjan00/qrp-shadcdn/styles/data/nova.js";
```

The fonts: vega, mira, luma and rhea use Inter, nova Geist, maia Figtree,
lyra JetBrains Mono, sera Noto Sans with Playfair Display headings. A look
replaces a component's default classes slot by slot; the `class` you pass
still wins. `@nemanjan00/qrp-shadcdn/styles` also exports `setStyle`,
`getStyle` and `lookClasses(data, base, slot, variants)`. How the looks are
extracted: `tools/styles/README.md`.

A look costs JavaScript, and it does not tree-shake: its module carries the
classes for every component and primitive, whatever you render. Measured with
esbuild (bundled, minified, gzip -9): Rating alone from
`@nemanjan00/qrp-shadcdn/reui/rating` is 11.3 KB with qrp's core, Rating plus
`styles/nova.js` is 65.4 KB, so nova adds 54 KB min+gzip (vega 39 KB, the
others 54 to 59 KB). A large app pays it once; for a page with two or three
components, new-york (no look import) is the light option.

## Usage

Every component is a function with qrp's `el()` signature:

```js
Component(props?, ...children)
```

- `props` is optional — `Button("Save")` works.
- Everything `el()` accepts works: attributes, `on*` listeners, `bind: [state, "key"]`,
  and **thunks** (`() => …`) for reactive values — `disabled: () => s.busy`,
  `variant: () => s.dirty ? "default" : "outline"`.
- `class` merges with the component's classes (`className` is accepted too, for
  copy-paste from shadcn).
- `as` swaps the tag — the stand-in for shadcn's `asChild`:
  `Button({ as: "a", href: "/docs" }, "Docs")`.
- Each component returns a real DOM element (or a fragment for overlay roots).

### Composition mirrors shadcn

```js
Dialog(
	DialogTrigger(Button({ variant: "outline" }, "Edit profile")),
	DialogContent(
		DialogHeader(DialogTitle("Edit profile"), DialogDescription("Make changes here.")),
		Input({ bind: [profile, "name"] }),
		DialogFooter(DialogClose(Button({ variant: "outline" }, "Cancel")), Button("Save"))
	)
);
```

Triggers and close buttons wrap their child the way `asChild` does:
`DialogTrigger(Button("Open"))` returns that very Button, wired up.

### Open state and values

Overlays take `open`, inputs take `value` / `checked`. Each accepts:

| form | meaning |
|---|---|
| omitted / `defaultOpen` | uncontrolled, internal state |
| `[state, "key"]` | two-way bound to a reactive state key |
| `() => s.open` | driven by a thunk; changes are reported via `onOpenChange` |

```js
const ui = state({ confirm: false });

AlertDialog({ open: [ui, "confirm"] }, AlertDialogContent(…));
ui.confirm = true;   // opens it; Escape / Cancel sets it back to false
```

### Variants

`buttonVariants`, `badgeVariants`, … are exported like in shadcn, and
`variants()` is the `cva` equivalent for your own:

```js
const pill = variants("rounded-full px-3", {
	variants: { tone: { info: "bg-blue-100", warn: "bg-amber-100" } },
	defaultVariants: { tone: "info" }
});

el("span", { class: pill({ tone: () => s.level }) }, "Status");
```

`cn()` joins classes like clsx and resolves Tailwind conflicts the way shadcn's
tailwind-merge does — the later class wins, so `Button({ class: "w-[200px] h-8" })`
overrides the button's own width and height. The built-in resolver covers the
utilities that actually collide (sizing, spacing, colors, typography, borders,
radius, layout) in <!-- stats:merge-size -->~2.3 KB<!-- /stats --> min+gzip; for tailwind-merge's full coverage plug it in with
`setClassMerge(twMerge)`.

## Built on qrp, not beside it

Where qrp already has the concept, the component is a skin over it — your plain
qrp code and the components share state, events and data:

| shadcn | qrp underneath |
|---|---|
| Form, Field | `forms` + `utils/validate`. `registerShadcnInputs()` puts the shadcn controls into qrp's input registry, so plain qrp `form({ settings, fields })` renders Select, Checkbox, Switch, Slider, RadioGroup, Combobox… Each control also exports its adapter (`checkboxInput`, `selectInput`, …) for `registerInput`, and `registerTextInputs()` registers just Input and Textarea. From the registry, `@qrp/form` brings only those (plus Label); `@qrp/form-inputs` adds every control. |
| Sonner, Toast | `toasts` over the `events` bus — `notify.success("Saved")` from anywhere shows a sonner-styled toast. |
| Pagination | `PaginationFor(grid)` renders a `datagrid` pager. |
| Collapsible, Accordion | `behaviors/disclosure`. |
| Chart | `scale`, `timeseries` (LTTB downsampling), `format`; `spark` for `ChartSparkline`. |
| Combobox | `collection` filters its data-driven `items` into a keyed `list()`. |
| useIsMobile | `browser`'s `media()`. |

Everything takes qrp's `bind: [state, "key"]`, and items rendered through
`list()` / `when()` (menu items, options, tabs, radio items) are wired as they
appear.

**CDN note:** the CDN bundle carries its own copy of qrp's stateful helpers
(events bus, toasts). On a CDN page, take `notify` / `bus` from the bundle, not
from a separate `@nemanjan00/qrp/toasts` URL. With npm + a bundler there is one
copy of everything and this doesn't apply.

## Promise dialogs

shadcn has no imperative dialog API, so apps fall back to the browser's blocking
`confirm()` / `prompt()`. Two extras fill that gap — same modal machinery as
AlertDialog / Dialog (layer stack, inert background, scroll lock, focus trap),
no trigger or host element needed:

```js
import { confirmDialog, promptDialog } from "@nemanjan00/qrp-shadcdn";

if(await confirmDialog({ title: "Remove tab?", description: "Its panes move to main.", confirmText: "Remove", destructive: true })) {
	removeTab();
}

const values = await promptDialog({
	title: "Rename tab",
	fields: { name: { label: "Name", required: true } },  // qrp field map
	values: { name: current },
	schema: { name: { required: true, message: "Name is required." } },
	// a rejection keeps the dialog open and shows err.message (server-side checks)
	onSubmit: (v) => api.renameTab(current, v.name)
});
// → the values (or onSubmit's resolved value), or null when cancelled
```

`confirmDialog` resolves `true`/`false` (Escape = `false`). `promptDialog`
renders `fields` through `FormFields` (so `registerInput()` types work), shows a
spinner on the submit button while `onSubmit` is pending, and resolves `null` on
cancel, Escape, outside click or the close button. Focus returns to whatever
had it before the dialog opened.

## Theme switch animation

`switchTheme` switches dark/light with a View Transition: the new theme grows
as a circle from the toggle over the page (1s, ease-in-out). The keyframes ship
in the package CSS (`theme.css`), scoped to theme switches only, so your app's
other view transitions keep their own motion.

```js
import { switchTheme } from "@nemanjan00/qrp-shadcdn";

// the next theme ("light" | "dark" | "system"), toggling `.dark` on <html>
const dark = () => document.documentElement.classList.contains("dark");
Button({ onclick: (e) => switchTheme(dark() ? "light" : "dark", { origin: e.currentTarget }) }, "Theme");

// or a function that applies it (state, storage, iframes) inside the transition
switchTheme(() => { prefs.dark = !prefs.dark; }, { origin: toggleButton, duration: 600 });
```

`origin` is the toggle element, its click event or `{ x, y }` (default: the
top-right corner); the circle's radius reaches the farthest viewport corner.
Options: `duration` (ms), `easing`, `changed: false` (a function that keeps the
theme as it is), `settle` (ms to wait for a closing menu, default 400). It
switches instantly where `document.startViewTransition` is missing, under
`prefers-reduced-motion`, or when the resolved theme doesn't change, and
returns a promise that settles when the reveal is done.

## Components

See [TODO.md](TODO.md) for the full list and status — every component shadcdn
ships, plus the newer shadcn ones. The demo page (`npm run demo`, then open
<http://localhost:8000/demo/>) renders each of them. The
[docs site](https://qrp-shadcdn.onrender.com/components/) has a page per
component with its API, live examples in every look, and its install command.

## ReUI primitives: `@nemanjan00/qrp-shadcdn/reui/<name>`

Separate entries hold a port of [ReUI](https://reui.io) by Keenthemes (MIT): <!-- stats:primitives -->27<!-- /stats --> primitives the shadcn set does not have — Data Grid, Filters, Event
Calendar, Gantt, Kanban, Sortable, Tree, Stepper, Timeline, Cascader, Color
Picker, Date Selector, Time Picker, Phone Input, Number Field, Rating,
Signature Pad, Emoji Picker, Code Block and more — on the same qrp
conventions as the stock components. Each primitive has its own entry, apart
from the main one because ReUI's `Alert` and `Badge` share names with the
stock ones:

```js
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { Stepper, StepperItem } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { DataGrid, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
```

A primitive's entry needs only the optional peers that primitive uses; most
use none:

| Entry | Optional peers |
| :-- | :-- |
| `/reui/data-grid`, `/reui/data-grid-cell-selection` | `@tanstack/table-core`, `@tanstack/virtual-core` |
| `/reui/cascader` | `@tanstack/virtual-core` |
| `/reui/event-calendar`, `/reui/gantt` | `date-fns`, `@date-fns/tz` |
| `/reui/date-selector`, `/reui/filters` | `date-fns` |
| `/reui/phone-input` | `libphonenumber-js` |
| `/reui/code-block` | `shiki` (loaded on demand) |

The aggregate `@nemanjan00/qrp-shadcdn/reui` still exports them all, but
importing anything from it needs every optional peer installed: a bundler
links every primitive the entry re-exports before it tree-shakes (Vite fails
with `MISSING_EXPORT` otherwise). The <!-- stats:patterns -->1,265<!-- /stats -->
ReUI examples are ported too, as copy-in
[patterns](https://qrp-shadcdn.onrender.com/patterns/). qrp-shadcdn is not
affiliated with or endorsed by Keenthemes; `reui/LICENSE` carries ReUI's MIT
notice.

## Blocks and templates

Copy-in page sections, like shadcn's blocks: all <!-- stats:shadcn-blocks -->129<!-- /stats --> of
[shadcn/ui's blocks](https://ui.shadcn.com/blocks) ported and checked against
shadcn's React output (`tools/shadcn-blocks/ported/blocks/`), and <!-- stats:own-blocks -->132<!-- /stats --> of
qrp-shadcdn's own in [`blocks/`](blocks/README.md) (AI chat, data grids,
pricing, checkout, settings, kanban, gantt…). `blocks/manifest.json` lists
them all with registry metadata. <!-- stats:templates-word -->Six<!-- /stats --> full-page starters (SaaS dashboard,
admin CRUD, landing page, auth flow, settings, AI chat) are runnable Vite
projects in [`templates/`](templates/README.md). None of them ship in the
npm package: you copy what you use. Start a new app from a template with

```sh
npx @nemanjan00/qrp-shadcdn create saas-dashboard my-app   # `templates` lists them
```

It downloads the same `.zip` the docs site offers (the template with its
blocks vendored into `src/blocks/`) and names the package after the folder.

## Registry: `npx shadcn add`

The site is a [shadcn registry](https://ui.shadcn.com/docs/registry), shaped
like ReUI's. It holds every ReUI example, every component and ReUI primitive as
ejectable source, and every block and template, in new-york and the <!-- stats:extra-looks-word -->eight<!-- /stats -->
looks. Add it to `components.json` and install with the shadcn CLI:

```json
"registries": { "@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json" }
```

```sh
npx shadcn@latest add @qrp/c-data-grid-1 @qrp/button @qrp/pricing-01
```

A non-React project needs `"tsx": false` and a `jsconfig.json`.
[docs/registry.md](docs/registry.md) has the exact setup, the styles and the
limits. Use `npx @nemanjan00/qrp-shadcdn add <name>` where the shadcn CLI
does not fit.

## MCP server and Agent Skill

For coding agents, [`mcp/`](mcp/README.md) is an MCP server
(`@nemanjan00/qrp-shadcdn-mcp`, stdio, local, no account) with ReUI's MCP
tool set adapted to qrp-shadcdn: search, component APIs from the `.d.ts`,
example and block sources, page composition, install commands, project
checks (versions, a second qrp copy, the Tailwind `@source`) and
`validate_usage` (unknown exports and props, `onChange` for `onValueChange`,
React habits, snapshots where a binding was meant).
[`skills/qrp-shadcdn/`](skills/qrp-shadcdn/SKILL.md) is the Agent Skill that
teaches the rules. One command sets up both in a project:

```sh
npx @nemanjan00/qrp-shadcdn-mcp install --dry-run   # then without --dry-run
```

The repository is also a Claude Code plugin marketplace and a Gemini CLI
extension. Setup for every client: [docs/mcp.md](docs/mcp.md),
[docs/agent-skills.md](docs/agent-skills.md).

## Docs site

[qrp-shadcdn.onrender.com/docs](https://qrp-shadcdn.onrender.com/docs/) is
laid out like reui.io: Components (API + every example, live), Patterns (the <!-- stats:patterns -->1,265<!-- /stats --> ReUI examples by category), Blocks, Templates (live demo, `.zip`,
install), Docs (tutorial, get started, styling and looks, registry, MCP, llms.txt). A
look switcher restyles every preview, the Code tab shows the source the
registry installs in that look, and ⌘K searches everything. For agents, every
page has a markdown twin at its URL plus `.md`, and
[`/llms.txt`](https://qrp-shadcdn.onrender.com/llms.txt) and
[`/llms-full.txt`](https://qrp-shadcdn.onrender.com/llms-full.txt) list it all.
`npm run build:site` builds it with the demo and the registry
([`tools/docs`](tools/docs/README.md)); the demo page stays the home page.

## Development

```sh
npm install
npm test             # node --test + happy-dom
npm run lint
npm run build        # dist/qrp-shadcdn.js + dist/qrp-shadcdn.css
npm run demo         # build + serve the demo page
npm run build:site   # self-contained static demo + the registry in site/ (render.yaml deploys it)
npm run build:registry  # only the registry (site/r/…, site/registry.json, site/templates/)
npm run build:docs   # only the docs site, into an existing site/ build
```

Components are ported from the shadcn/ui v4 sources: class strings verbatim (with the `--radix-*` CSS variables renamed to qrp's `--qrp-*`),
Radix behavior (keyboard, focus, ARIA, `data-state`) reimplemented on qrp. Icons
are from [lucide](https://lucide.dev) (ISC).

## License

[MIT](LICENSE). The ReUI primitives and patterns are a port of
[ReUI](https://reui.io) by Keenthemes, MIT (see [`reui/LICENSE`](reui/LICENSE));
the stock components and the ported blocks come from
[shadcn/ui](https://ui.shadcn.com), MIT. Neither project endorses qrp-shadcdn.
