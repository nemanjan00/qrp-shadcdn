# Changelog

All notable changes to `@nemanjan00/qrp-shadcdn`. Pre-1.0, so breaking changes
can land in a minor — they're marked ⚠️ **BREAKING**. Newest first.

## 0.5.2

- **Requires qrp ^0.16.2.** A `NativeSelect` bound with `bind` now shows the
  bound option when its options arrive later (a `list()` or `when()` inside
  it), and qrp's dev build warns when a class string holds a function's source.
- **Docs:** the styling guide and the agent skill show `cn("base",
  props.class)` for your own wrappers; it keeps a thunk `class` live, where
  `"base " + props.class` breaks it.
- **Tests:** `FieldError` keeps a caller's `hidden` when it is given children.

## 0.5.1

### Fixes

- **Toast (legacy): the empty viewport no longer blocks taps on phones.**
  Below `sm` the `ToastViewport` is a `fixed top-0` strip with `p-4`, so even
  with no toasts it was a 32px, `z-[100]` box across the top of the screen that
  swallowed taps (a header button under it could not be pressed). The viewport
  is now `pointer-events-none`; each toast was already `pointer-events-auto`, so
  toasts, their action and close buttons stay clickable, and the padding around
  them lets taps through too. It also gets `left-0 sm:left-auto`: a fixed box
  without a `left` sits where it was mounted, so a `LegacyToaster` inside a card
  started at the card's x and overflowed the screen. From `sm` up it is placed
  by `right-0`, as before. Sonner's empty stacks have no padding and were not
  affected.
- **Buttons show a pointer cursor.** Tailwind v4 dropped `cursor: pointer` from
  buttons and shadcn's classes don't add it, so every button showed the arrow.
  `theme.css` (and so `dist/qrp-shadcdn.css`, `dist/tailwind-theme.js`, the
  registry's `qrp-setup`, the templates and the docs site) now has shadcn's v4
  base-layer rule: `button:not(:disabled), [role="button"]:not(:disabled)
  { cursor: pointer; }`. Disabled buttons keep the arrow; components' own
  `cursor-*` utilities (menu and select items' `cursor-default`) still win.

## 0.5.0

### ⚠️ BREAKING

Upgrading from 0.4.x changes these four things. Each is described in full
further down.

- **qrp `^0.16.0` is required** (peer dependency, was `^0.15.1`). Update your
  app's own `@nemanjan00/qrp` with it, or the app ends up with two qrp cores.
- **Boolean `aria-*` props are written as `"false"`, not removed** (qrp 0.16's
  `el()`). A bare `[aria-x]` selector or `hasAttribute("aria-x")` in your own
  code now also matches false. Check the value instead.
- **`controllable()`: a two-entry array of strings is a plain value**, not a
  binding. To bind, pass a `[state, "key"]` tuple whose first entry is a state
  object.
- **Calendar without `mode`, `selected` or `onSelect` is read-only.** Pass
  `mode: "single"` to keep a clickable single-day picker.

Nothing was removed from the npm entry. Every 0.4.2 export still exists, and
`registerShadcnInputs()` still registers every control.

### Changes

- **Registry: only what you use.** `qrp-setup` no longer adds
  `@source "../node_modules/@nemanjan00/qrp-shadcdn"` (Tailwind then built
  every component's classes: 63 KB of CSS, gzip, for a Button). An item that
  imports the package (examples, blocks, templates) adds
  `@source not "../node_modules/@nemanjan00/qrp-shadcdn"` and one `@source` per
  package file it uses, plus `styles/data/<look>.js` in a look; ejected
  components need none (a Button and a Form: about 6 KB). The package's own
  installer keeps those lines in order, and the MCP server's
  `get_project_context` asks for an `@source` only when the app imports the
  package.
- **`@qrp/form` installs Form, Input, Textarea and Label only**, not eleven
  controls. `registerTextInputs()` (new) registers Input and Textarea; each
  control brings its own adapter (`switchInput`, `selectInput`, …), and the new
  opt-in `@qrp/form-inputs` item (components/form-inputs.js) adds every control
  with `registerShadcnInputs()`. The npm package still exports
  `registerShadcnInputs()`.
- **Requires `@nemanjan00/qrp` `^0.16.0`.** qrp 0.16 takes over fixes this
  package used to work around, so these now come from qrp:
  - Popovers (and every anchored popup) are placed from their layout box, so
    one aligned `end`/`center`, or flipped, no longer lands up to 5% off while
    its zoom-in animation runs; the re-place after `animationend` is gone.
  - A Tooltip, DropdownMenu or Popover returned from `when()`, a thunk child or
    a `list()` row works as it is: qrp counts a DocumentFragment child as its
    nodes, so no `[...x.childNodes]` unwrapping.
  - A Data Grid row reorder (pinning, dragging) keeps focus on the moved
    control: qrp's `list()` moves rows with `moveBefore` where the browser has
    it, and puts focus back otherwise.
  - Boolean `aria-*` props are written as `"true"`/`"false"` by qrp's `el()`
    itself, so Checkbox and RadioGroup no longer rewrite them. ⚠️ **BREAKING**
    for your own markup: qrp now writes `aria-x={false}` as `"false"` where it
    used to remove the attribute, so a bare `[aria-x]` selector or
    `hasAttribute("aria-x")` also matches false (see qrp's CHANGELOG).
- **Dialog `returnFocus`:** where focus goes on close: `true` (default, the
  element focused before opening), `false` (leave it, as Radix/Base UI do for
  a dialog opened without a trigger), an element, or a function returning
  one. Passed to qrp's `trapFocus`.
- **`fallbackAxisSide` on popup contents** (PopoverContent, TooltipContent,
  HoverCardContent, menu and Select contents): `"start"` | `"end"` | `"none"`
  (default). When the popup fits on neither `side` nor its opposite, try the
  perpendicular sides, like Base UI's `fallbackAxisSideDirection`.
- **Filters:** value and operator popovers keep no gap to the viewport edge
  before flipping (collision padding 0, as ReUI's Radix popover), so one near
  the bottom of the page opens below its trigger as ReUI's does now that qrp
  measures the popup's full size.
- **Registry items pin their versions.** Every item depends on
  `@nemanjan00/qrp-shadcdn@^0.5.0` and `@nemanjan00/qrp@^0.16.0` (read from
  package.json when the registry is built), as do the template downloads'
  package.json and the MCP server's install commands, so an install never
  resolves 0.4.2, which lacks the per-primitive entries and looks the items
  import.
- **Docs: what a look costs.** A look module adds 39 to 59 KB min+gzip
  whatever you render (nova: Rating alone 11.3 KB, with nova 65.4 KB); README
  and the Styling page give the numbers.

- **ReUI primitives.** 27 primitives ported from [ReUI](https://reui.io)
  (Keenthemes, MIT): Alert, Autocomplete, Badge, Cascader, Code Block, Color
  Picker, Data Grid (plus Data Grid Cell Selection), Date Selector, Emoji
  Picker, Event Calendar, File Type, Filters, Frame, Gantt, Icon Stack, Icon
  Tile, Kanban, Number Field, Phone Input, Rating, Scrollspy, Signature Pad,
  Sortable, Stepper, Time Picker, Timeline and Tree, each typed
  (`reui/<name>.d.ts`) and checked against ReUI's React output. They follow
  the house API rather than ReUI's React one: `value` / `defaultValue` /
  `bind` / `onValueChange` for values (Rating's `rating`/`onRatingChange` and
  PhoneInput's and DateSelector's `onChange` too), `onValueCommit` for a
  commit, `setApi(api)` instead of an `apiRef` box, `target` (an element or a
  thunk) instead of Scrollspy's `targetRef`, and `class` instead of
  `className`, also in config objects (`offDays.class`, a Gantt column's
  `class`, a Filters field's `class`). The libraries the heavy ones need are
  optional peer dependencies: `@tanstack/table-core`, `@tanstack/virtual-core`,
  `date-fns`, `@date-fns/tz`, `libphonenumber-js`, `shiki`. ReUI's status
  tokens (`--success`, `--info`, `--warning`, `--invert` and their
  `-foreground`s) are in `theme.css`.
- **Per-primitive ReUI entries:** `@nemanjan00/qrp-shadcdn/reui/<name>`
  (`/reui/rating`, `/reui/data-grid`…), typed, one per primitive. Importing
  Rating from `/reui/rating` no longer puts date-fns, `@tanstack/*`, shiki or
  libphonenumber-js into the bundler's module graph, so those optional peers
  are needed only by the primitives that use them. The aggregate `/reui`
  entry stays. Registry items, blocks, templates, docs, the MCP server and
  the skill import from (and list the peers of) the per-primitive entries.
- **DropdownMenu under a look** aligns to the start by default, as
  radix-<look> and ReUI do; new-york keeps the centered default. Set through
  the look's `placement` data, so it costs nothing without a look.
- ⚠️ **BREAKING — `controllable()`** takes `{ shallow: true }` (the value is
  stored unproxied: `get()` returns the very object last set) and tells a
  `[state, "key"]` binding from a two-string value (`["bold", "italic"]`).
  Before, a two-entry array of strings was read as a binding; now it is a
  plain value, so pass a `[state, "key"]` tuple (its first entry a state
  object) to bind. A `set()` no longer subscribes the effect that calls it, so
  an effect that writes the value is not re-run by its own write. The ReUI
  primitives use it for every controlled field, with `value` / `defaultValue`
  / `bind` / `onValueChange` names and `setApi(api)` for imperative control
  throughout.
- **New components** from shadcn/ui's newer set: Attachment (with
  AttachmentGroup), Bubble, Marker, Message, MessageScroller, Questionnaire
  and Trace. `createFileUpload()` is the headless file picker (file list,
  drag state, validation errors) behind ReUI's file-upload patterns, with
  `formatBytes`.
- **Chart:** pie, radar, radial-bar and composed charts (`PieChart`/`Pie`,
  `RadarChart`/`Radar`, `RadialBarChart`/`RadialBar`, `ComposedChart`), with
  `Cell`, `LabelList`, `ChartLabel`, `PolarGrid`, `PolarAngleAxis`,
  `PolarRadiusAxis`, `Dot`, `Rectangle` and `Sector`.
- **Combobox:** `name` submits the value with a form through a hidden input
  (`itemToStringValue` picks the submitted string, the label by default), and
  `comboboxFilter(label, query)` is exported. **Carousel:**
  `carouselAutoplay({ delay, stopOnInteraction, stopOnMouseEnter,
  stopOnLastSnap })` for `plugins`; Previous/Next draw chevrons instead of
  arrows. **ResizablePanelGroup:** `onLayoutChange(layout)`. **Spinner** is
  no longer `aria-hidden` while it carries a label.
- **Theme switch animation.** `switchTheme(theme, { origin })` switches
  dark/light with a View Transition reveal: the new theme grows as a circle
  from the toggle (1s ease-in-out; `duration`, `easing` options). The
  centre/radius are set before the transition starts (no flash), an open menu
  finishes closing first, and the CSS (`qs-theme-reveal` in `theme.css`) only
  applies while `html[data-qs-theme-transition]` is set, so other view
  transitions are untouched. Instant without `startViewTransition`, under
  `prefers-reduced-motion`, or when the theme doesn't change. The demo and the
  docs site use it; docs preview frames switch inside the reveal.
- **MCP server and Agent Skill.** `mcp/` is a new package,
  `@nemanjan00/qrp-shadcdn-mcp`: a local stdio MCP server with ReUI's free MCP
  tools adapted to qrp-shadcdn (`search`, `list_components`,
  `list_example_categories`, `get_component`, `get_examples`, `get_example`,
  `list_block_groups`, `list_block_categories`, `get_block`, `get_thumbnail`,
  `get_install_command`, `get_project_context`, `validate_usage`,
  `get_audit_checklist`, `get_agent_skill`, `compose_page`) and four prompts.
  It answers from a registry snapshot bundled at pack time (component APIs
  read from the `.d.ts` files) and reads other styles from `--registry`.
  `skills/qrp-shadcdn/` is the Agent Skill (qrp idioms, component conventions,
  ReUI primitives, looks, Tailwind setup, registry, design rules, self-checks),
  structured after ReUI's skill (MIT). `npx @nemanjan00/qrp-shadcdn-mcp install`
  adds both to a project (`--dry-run`; `--global` for the home folder). The
  repository is a Claude Code plugin marketplace (`.claude-plugin/`) and a
  Gemini CLI extension (`gemini-extension.json`). docs/mcp.md also covers
  shadcn's own MCP server over the `@qrp` registry.
- **Docs site.** The site now has docs laid out like reui.io, next to the
  demo (still the home page): `/components/` and a page per component and
  ReUI primitive (API from the type declarations, every example live,
  install command), `/patterns/` (the 1265 ported ReUI examples by
  category), `/blocks/`, `/templates/` (live demo, download, install) and
  `/docs/` (get started, styling and looks, registry, MCP, llms.txt,
  changelog, credits). Previews switch between the nine looks and light/dark;
  the Code tab shows the source the registry installs in the selected look;
  ⌘K searches everything. Every page has a markdown twin at its URL plus
  `.md`, and `/llms.txt` and `/llms-full.txt` list everything with install
  rules. Built by `tools/docs` as part of `npm run build:site`
  (`npm run build:docs` alone).
- **`reui/LICENSE`** ships ReUI's MIT notice (Keenthemes) with the ported
  primitives.
- **shadcn registry.** The site serves `/r/{style}/{name}.json` (plus each
  style's `registry.json` and a root `registry.json`). It holds every ported
  ReUI example (1265), every component and ReUI primitive as ejectable source,
  every block and template, and a `qrp-setup` item. The styles are new-york
  (and new-york-v4) and each look as `radix-<look>` / `base-<look>`, with the
  look's classes written into ejected sources. Add
  `"registries": {"@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json"}`
  to components.json and run `npx shadcn add @qrp/<name>`. The setup for a
  non-React project is in docs/registry.md. `npx @nemanjan00/qrp-shadcdn add <name>`
  (new `bin`) installs from the same registry without the shadcn CLI.
- **Looks.** `import "@nemanjan00/qrp-shadcdn/styles/<look>.js"` restyles
  every component and ReUI primitive in one of shadcn create's / ReUI's eight
  looks (vega, nova, maia, lyra, mira, luma, sera, rhea), with
  `styles/<look>.css` for its tokens, fonts and radius scale. new-york stays
  the default and costs nothing extra. The class data is extracted from the
  shadcn and ReUI registries by `tools/styles`; `lookClasses()` reads it.
- **Toaster matches sonner's markup and behaviour.** The region is out of the
  tab order (`tabindex="-1"`) and is the only live region (toasts lose their
  own `role="status"`/`aria-live`, which announced twice); toasts are newest
  first in the DOM and corners open newest first; icons are shadcn's lucide
  ones (`lucide-circle-check` …), a loading icon sits in a `.sonner-loader`
  that a `toast.promise()` keeps, hidden, after it settles; no close button
  while loading; sonner's own close glyph; `toast.custom()` toasts are
  unstyled (`data-styled="false"`); a dismissed toast leaves after 200ms like
  sonner's; transitions stop under reduced motion; and dismissing the last
  toast returns focus to where it was before it entered the stack.
- **Tooltip:** a click on the trigger closes it, and the focus that click
  gives the trigger no longer reopens it (Radix); keyboard focus still opens it.
- **Select:** inside a `<form>` it renders its hidden native `<select>` even
  without `name`, now with one `<option>` per item (Radix's BubbleSelect).
  An image in the selected option (an `AvatarImage`) now always shows in
  SelectValue once it loads; before, the copy could keep the fallback.
- **Dialog:** an `autofocus` input is no longer `select()`ed on open, so
  typing appends to its value (React's `autoFocus` under Radix).
- **Dialog / Sheet / AlertDialog:** opening never auto-focuses a link; focus
  goes to the first other tabbable node, else the content (Radix's
  FocusScope skips links).
- ⚠️ **BREAKING — Calendar** without `mode`, `selected` or `onSelect` is now
  read-only, as react-day-picker draws it: plain day cells, no buttons, and a
  click selects nothing. Before, such a Calendar picked a single day.
  Migrate: pass `mode: "single"` (or a `selected`/`onSelect`) to keep it
  clickable; a Calendar with any of the three behaves as before.
- **Calendar `labels`:** react-day-picker's aria labels (`labelNav`,
  `labelPrevious`, `labelNext`, `labelGrid`, `labelDayButton`,
  `labelGridcell`, `labelWeekday`, `labelWeekNumber`, …), as strings or
  functions, from the `labels` prop or a v10 locale object's `labels`
  (`locale: { code: "es", labels }`).

## 0.4.2

- **Requires `@nemanjan00/qrp` `^0.15.1`.** 0.15.1 logs a console warning when
  a second copy of qrp's core loads on the page (two copies don't share
  reactivity), and documents cleanup with `onDispose`.
- **README leads with npm + a bundler.** The quick start installs from npm;
  the CDN bundle moved to the end of Install as "prototypes only", with why
  (network dependency, every component loaded, easy to get two copies of qrp).
  The Tailwind browser build is marked as a prototyping option too.
- **README points at qrp's docs** before you write code: SHARP-EDGES (cleanup
  with `onDispose`, one copy of qrp per page), API and RECIPES, which ship in
  `node_modules/@nemanjan00/qrp/docs/`.

## 0.4.1

- **Requires `@nemanjan00/qrp` `^0.15.0`.** 0.15.0 adds the `store`
  (`assign`/`append`/`coalesce`) and `host` (`island`/`reconcile`) modules and
  `docs/LARGE-APPS.md`. The bundle re-exports only the qrp core, which didn't
  change, so import those modules from `@nemanjan00/qrp/store` and
  `@nemanjan00/qrp/host`.

## 0.4.0

- **Requires `@nemanjan00/qrp` `^0.14.0`.** 0.14.0 adds `socket`, `onChange`,
  `searchFilter`, `si`/`parseSI`, `embed` and `stickToBottom`, and fixes
  `copy()` on plain-http origins. The bundle re-exports the qrp core, so
  `onChange` is available from it.
- **New: `confirmDialog(options)` → `Promise<boolean>`** — a promise-returning
  AlertDialog (`title`, `description`, `confirmText`, `cancelText`,
  `destructive`). Cancel / Escape resolve `false`. The styled replacement for
  `window.confirm()`.
- **New: `promptDialog(options)` → `Promise<values | null>`** — a form in a Dialog
  built from a qrp field map (`fields`, `values`, `schema`, `validate`).
  `onSubmit(values)` may return a promise: the submit button is busy while it is
  pending, and a **rejection keeps the dialog open** with the error's message
  (server-side validation). Resolves the values (or `onSubmit`'s result), or
  `null` on cancel / Escape / outside click. Both mount into `<body>` on their
  own scope, return focus to the opener and release their nodes after the exit
  animation.

## 0.3.1

- **Requires `@nemanjan00/qrp` `^0.13.1`.** With 0.13.1, `el()` sets read-only DOM
  props (`list`, `form`, …) as attributes instead of throwing, so
  `Input({ list: "suggestions" })` now works.

## 0.3.0

- ⚠️ **BREAKING: requires `@nemanjan00/qrp` `^0.13.0`** (peer dependency, was
  `^0.12.2`). 0.13.0 is a batch of qrp fixes that components get for free: lists
  follow in-place `sort`/`splice`/`unshift`, `el()` removes attributes set to
  `null`/`false` instead of writing `"null"`/`"false"`, `trapFocus` skips
  untabbable elements, `busyWhile` no longer loops when run inside an effect,
  and more — see qrp's CHANGELOG.
- **`DataTable` sorting follows qrp 0.13's comparator:** empty values sort last
  in both directions, and strings sort in natural, locale-aware order
  (`"item 2"` before `"item 10"`, `"a"` before `"B"`). Pagers and summaries show
  the clamped page when a filter shrinks the data.

## 0.2.3

- Docs and package metadata only: the README leads with "shadcn/ui, without
  React" and compares with shadcn on React; the package description, homepage
  (the live demo) and keywords match. No code changes.

## 0.2.2

Fixes for regressions in 0.2.1's modal changes:

- **Popups inside a modal scroll again.** A Select (or any popup) opened in a
  Dialog is portaled to `<body>`, outside the dialog, and 0.2.1's scroll lock
  blocked wheel/touch over it — a long Select list in a Dialog couldn't scroll.
  Scrolling is now allowed over every open layer's content (Radix's "shards");
  the backdrop and the page behind stay locked.
- **Toasts stay usable while a modal is open.** 0.2.1 made the Toaster inert
  with the rest of the page, so a "Saved" toast fired from a dialog couldn't be
  clicked or announced. The inert sweep now walks the tree like Radix's
  `hideOthers` and keeps `[data-qs-keep]` regions (Sonner's region and the
  legacy viewport carry it; add it to anything that must stay live).
- **Clicking a toast no longer dismisses the dialog** it came from.

## 0.2.1

- **Fix: reopening an overlay during its exit animation broke the page.** The
  stale close's portal-undo removed the reused content node after the reopen —
  open state true, no dialog, backdrop and scroll lock left behind. Affected
  every overlay (dialogs, sheets, popovers, menus, selects). A close still in
  flight is now finished before the same content opens again.
- **Modals make the page behind them inert** (focus, clicks and the screen
  reader's virtual cursor stay in the dialog), reference-counted for nested
  modals, restored before focus returns to the trigger — like Radix's
  `hideOthers`. Overlays opened from inside the modal stay interactive.
- **Scroll lock without layout shift, and on iOS.** The body is padded by the
  scrollbar width, and wheel/touch scrolling outside the open modal is blocked
  (iOS Safari ignores `overflow: hidden`).
- **Class merge fixes** (tailwind-merge semantics): corner radii no longer wipe
  the base radius (`rounded-md rounded-tl-none`); arbitrary values are
  classified by content (`text-[13px]` is a size, `font-[500]` a weight,
  `border-[3px]` a width); shadow color is separate from shadow size;
  `inset-shadow-*` isn't an inset; `!important` classes don't override plain
  ones; `hover:md:` equals `md:hover:`.
- **Accessibility** (Lighthouse/axe clean apart from shadcn's palette
  contrast): Slider thumbs are named (root label, or Minimum/Maximum); Select
  triggers fall back to their value text as name; InputOTP's input is named
  "One-time code"; Chart surfaces get an `aria-label` from the config;
  AvatarImage defaults `alt=""`; ItemGroup's Items are list items;
  CommandSeparator is `role="none"`; Resizable groups drop an invalid
  `aria-orientation`. A caller's `aria-label`/`alt` always wins.
- **Small screens:** charts shrink with their container; the DataTable footer
  wraps. The demo has no horizontal overflow down to 320px.
- `npm run build:site` builds the demo as a static site (`render.yaml`).

## 0.2.0

Built further on qrp (then `^0.12.2`): the pieces this package had to write for
itself in 0.1.0 moved into qrp, and the components now use them.

- **Overlays run on qrp's own behaviors.** Dismissal (one Escape / outside-click
  stack, shared with any qrp `dismissable` in your app), positioning (`anchored`,
  `pointAt` for context menus) and portaling come from qrp; our private
  positioner and dismiss stack are gone. Overlay content records its trigger as
  owner, so qrp contexts resolve from inside dialogs, popovers and menus.
  ⚠️ **BREAKING:** the popup CSS variables are qrp's — `--qrp-transform-origin`,
  `--qrp-anchor-width`/`-height`, `--qrp-available-width`/`-height` (were
  `--qs-*`). Positions and animations are unchanged.
- **Compound components on qrp `context`.** Tabs, ToggleGroup, Accordion,
  RadioGroup and Sidebar find their root through `@nemanjan00/qrp/context`
  instead of DOM queries, MutationObserver re-syncs and per-item state
  hand-offs. Nested instances never steal each other's items; items rendered by
  `list()`/`when()` join when they appear and leave when removed (the tab stop
  follows). ⚠️ The internal `owned()` helper is no longer exported.
- **Toasts sit on qrp 0.12's toasts.** qrp's controller owns ids,
  update-in-place, countdowns, pause/resume and the exit phase; the sonner
  layer only maps sonner's API. `toastLayer` / `toastApi` are exported for custom
  stacks (`Toaster({ toaster })`). ⚠️ `sonner.configure()` takes
  `{ duration, limit }` only — the exit time is the controller's `exitMs`.
- **DataTable: one pipeline, real selected rows.** The `dataGrid` is the
  `table()`'s `view` (toolbar, counts and rows share one sort/filter/page pass),
  and selected rows get `data-state="selected"` / `aria-selected`, styled by
  shadcn's TableRow.
- **Chart draws through qrp spark.** Line and area series are responsive sparks
  on a shared y domain (stack baselines, curve types, non-scaling strokes);
  bars, dots and the tooltip use spark's `project()`, ticks `scale.nice()`.
- **Fix:** an overlay whose open state was read by an effect that also read a
  context could open itself recursively; `layerWhen` now guards re-entry.

## 0.1.0

First release: every component [shadcdn](https://github.com/magicpatterns/shadcdn)
ships, plus the newer shadcn/ui ones, ported to qrp in the shadcn v4 look.

- **Install like shadcdn.** One ES module + one stylesheet from jsDelivr for
  prototyping (`dist/qrp-shadcdn.js/+esm`); the npm entry is the unbundled,
  side-effect-free source, so bundlers tree-shake to what you import (Button
  alone ≈ 5 KB gzip including qrp).
- **One reactive core.** The CDN bundle imports only the bare `@nemanjan00/qrp`
  and re-exports qrp's core, so the app and the components can't end up on two
  copies.
- **Built on qrp, not beside it.** Forms on `forms` + `utils/validate`
  (`registerShadcnInputs()` renders shadcn controls from plain qrp `form()`),
  toasts on `toasts`/`notify` and the events bus, DataTable on `table()` +
  `datagrid`, Collapsible/Accordion on `disclosure`, Chart on `scale`/
  `timeseries`/`format`, Combobox filtering on `collection`, useIsMobile on
  `media()`. Every control takes `bind: [state, "key"]`; list()/when() items are
  wired as they appear.
- **Overlay layer stack** (dialogs, sheets, popovers, menus, selects, tooltips):
  Escape and outside clicks hit the right layer when nested, focus is moved /
  trapped and restored, exit animations finish before removal.
- **Class conflicts resolve like shadcn's tailwind-merge** with a built-in ~1 KB
  resolver; `setClassMerge(twMerge)` plugs in tailwind-merge itself.
- **Styling:** prebuilt `qrp-shadcdn.css`, `theme.css` for your own Tailwind v4
  build, or `dist/tailwind-theme.js` for Tailwind's browser build.
- **Types** for every export, checked with `tsc` and an export-coverage check.
