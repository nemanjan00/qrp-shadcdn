# reui-port

Ports [ReUI](https://reui.io) (MIT, Copyright (c) 2025 Keenthemes Inc) to
qrp-shadcdn, and checks every port against ReUI's own React output.

ReUI's React rendering is the oracle. Each example is rendered twice, once by
ReUI in React and once by the qrp port, with the same interaction script. The
two DOMs (and screenshots) are compared after every step. A port is done when
the comparison passes, not when it looks right.

Nothing here ships: the npm package's `files` whitelist leaves `tools/` out.

## Layout

| Path | What |
|---|---|
| `reference/` | Vite + React 19 app with ReUI installed through the shadcn CLI (`radix-vega` style: Radix-based like qrp-shadcdn's components, and the closest to its new-york look). `src/components/{examples,reui,ui}` are ReUI's sources, fetched, not hand-edited. `src/App.tsx` and `src/harness/` are the harness's own (see "The harness pages"). |
| `host/` | Vite page that mounts one ported example against qrp-shadcdn's source. |
| `reference-<look>/` | Generated, gitignored: `reference/` in another ReUI look (`bin/look-reference.js`, see "Other looks"). |
| `host/looks/` | The qrp side's stylesheet per look. |
| `ported/examples/` | The qrp ports of ReUI's examples, one module per example, `export default` a function returning a node. |
| `ported/lib/` | Helpers for ported examples (`lucideIcon`). |
| `scenarios/<example>.json` | Interaction steps for an example (see below). No file means "compare the first render only". |
| `known-reference-bugs.json` | Examples whose React reference is itself wrong (a radix-vega bug, a reference that throws), name → reason. Reported as `reference-bug`, not as failures. |
| `snapshots/` | Generated, gitignored: the registry index, reference and qrp runs, diff images, `report.json` (full runs) and `reports/` (runs of named examples). |
| `src/` | The pipeline's modules: `registry`, `servers`, `browser`, `normalize`, `diff`, `report`, `convert`, `store`. |

ReUI's primitives (Rating, Stepper, Data Grid…) are ported into the package
itself, under `reui/` (entry `@nemanjan00/qrp-shadcdn/reui`). ReUI's extra
shadcn-style components (`@/components/ui/*` that stock shadcn doesn't have)
go in `components/` like the rest.

## Commands

Run from this folder after `npm install` here and in `reference/`.

```sh
npm run gallery               # browse every port next to ReUI's React original (http://localhost:5180)
npm run fetch                 # install every free ReUI example into reference/ (throttled, resumable)
npm run snapshot -- [name…]   # render reference examples → snapshots/reference/
npm run convert -- [name…]    # TSX → qrp for examples → ported/examples/ (skips hand-edited files)
npm run compare -- [name…]    # render ports, diff against the reference, exit 1 on any failure
npm run compare -- --json c-rating-3   # machine-readable report
```

`compare` caches reference runs. Pass `--fresh-reference` after changing a
scenario, re-fetching ReUI, or changing the harness pages (`reference/src/App.tsx`,
`src/browser`).

Several runs can share `snapshots/` (one per agent). Each example's run and
diff folder is written aside and swapped in whole, so the last finished run
wins instead of two runs mixing. A full run (no names) writes
`snapshots/report.json`; a run of named examples writes its own
`snapshots/reports/<time>-<pid>.json` and prints that path on stderr. Names
that are not ported examples are refused (they become paths).

Each example ends as `PASS`, `FAIL`, or `REFERENCE-BUG` (listed in
`known-reference-bugs.json` and not passing: its diffs are still shown, but
it does not fail the run). A listed example that passes is flagged so the
entry can be removed. Only `FAIL` sets exit code 1.

### Other looks

ReUI ships eight looks (vega, nova, maia, lyra, mira, luma, sera, rhea);
qrp-shadcdn renders each through `styles/<look>.js` (see
`../styles/README.md`). By default the comparison is as above: radix-vega
reference, qrp-shadcdn's default new-york on the qrp side. `REUI_STYLE`
switches both sides to a look:

```sh
node bin/look-reference.js nova --sample    # reference-nova/: the app in radix-nova (gitignored)
REUI_STYLE=nova npm run compare              # every example reference-nova/ has
REUI_STYLE=vega npm run compare              # reference/ itself, ports in the vega look
http://localhost:5180/?example=c-card-1&style=nova   # a port in a look, by hand
```

- `bin/look-reference.js <look>` copies `reference/` with `components.json`'s
  style set to `radix-<look>` and the look's preset tokens and fonts in
  `src/index.css`, hard-links `node_modules`, and installs examples with
  `bin/fetch.js` (the shadcn CLI), so every stock component and ReUI primitive
  comes in that look. `--sample` installs every family's first example plus
  every button, card, input and select one; names install those; nothing
  installs all.
- The qrp host imports `styles/<look>.js` and `host/looks/<look>.css` before
  rendering (`REUI_STYLE`, or `?style=` by hand).
- A look's runs and reports live under `snapshots/looks/<look>/`; a full run
  covers the examples its reference has. `REUI_REFERENCE` points at another
  reference folder (`src/look`).

Stock shadcn slots still report class drift as `shadcn-class` (it does not
fail); under a look there should be far fewer.

## What the comparison checks

After every scenario step it compares:

- **Structure and text:** the same tags, in the same order, with the same text.
- **Attributes:** `role`, `aria-*`, ids (as references: each id reference
  is compared as the place of the element it points at, so `aria-controls`
  must point at the right element, and an id only one side adds does not
  shift every later reference), form attributes, `data-slot`,
  `data-state` (the Base UI parts still under a few ReUI pieces write
  `data-open`/`data-checked`…, folded into it), `data-orientation`,
  `data-disabled` and a few more. Other `data-*` are framework detail and
  ignored. Spellings that mean the same thing are compared as one: an ARIA
  default written out (`aria-disabled="false"`), `dir="ltr"` in an ltr page,
  a Button's `type="button"` outside a form, Radix's roving tab stop on the
  group instead of the item. Each such rule is documented in
  `src/diff/index.js`.
- **Focus:** which element has it.
- **Classes:**
  - Verbatim for nodes the example itself writes (no `data-slot`) and for
    ReUI's own slots.
  - Stock shadcn slots (`button`, `card`…) keep qrp-shadcdn's new-york v4
    classes, so their class drift is reported as `shadcn-class` but does not
    fail.
  - A stock part without a slot of its own, or in a slot ReUI reuses (a stock
    Badge or Checkbox, ButtonGroupText, input-otp's container, a
    ResizableHandle's grip, the Toaster's parts), is recognised by its own
    base classes (`STOCK_BASES` in `src/diff/index.js`): only class names
    from the stock sources drift, the example's own stay strict.
- **Pixels:**
  - Above 0.5% differing pixels is reported (`visual-drift`).
  - Above 3% fails (`visual`).
- **Console errors** on the qrp side fail.

## Intended differences

Where qrp-shadcdn deliberately behaves otherwise than the radix-vega
reference (maintainer decisions). The first group is excused by narrow rules
(`INTENDED` and `drawerFocus` in `src/diff/index.js`, shared with
`tools/shadcn-blocks`): each excuses one attribute on one kind of node, in
the named direction only; everything else on that node still compares.

1. **Select trigger labels itself.** `SelectTrigger` has
   `aria-labelledby` pointing at its `SelectValue` (which carries an id), so
   the trigger announces the chosen value. Only the tokens pointing into the
   trigger are dropped; a label's reference still compares.
2. **Command highlights its first item from the start.** The input and list
   carry `aria-activedescendant` (and the item an id) at once, where cmdk
   sets none until a key moves the selection. Once both sides have one, it
   compares. While typing filters the list, the port's stays on a live item
   where cmdk's still names the item the filter removed (a reference to no
   element). `CommandSeparator` is presentational (no role) where cmdk
   writes `role="separator"`.
3. **DropdownMenu default align.** new-york keeps Radix's `center`; under any
   of the eight looks the default is `start` (as radix-<look> and ReUI),
   applied through the look's `placement` data (`styles/`,
   `utils/style-hook.js`). Excused only in a run without a look
   (`REUI_STYLE` unset); under a look it compares.
5. **Button `type="button"` inside a form too.** A submit button says
   `type: "submit"`; a radix-vega Button with no type submits its form.
7. **ItemGroup of link or button Items has no `role="list"`.** A list may
   only own listitems, and such an Item keeps its own role.
- **Drawer focus.** The Drawer moves focus into the open modal, as the
  WAI-ARIA dialog pattern asks; vaul leaves it on the trigger. In a state
  where the reference's focus is on the `drawer-trigger` and the port's is
  inside an open `drawer-content`, the focus difference is not reported.

Kept as they are, with no rule: the examples' scenarios avoid them or note
them.

4. **Slider thumbs do not cross.** Dragging one thumb past another stops at
   it.
6. **Combobox highlights on open.** An item is highlighted as soon as the
   list opens, where the reference waits for a key. `c-combobox-25` does not
   capture its reopen step for this reason.

Not a harness rule, but deliberate: a Calendar without `mode`, `selected` or
`onSelect` is a read-only display (CHANGELOG, BREAKING).

## Scenarios

A scenario is a JSON array of steps. Selectors must work on both sides, so use
`data-slot`, `role` and text, never framework classes or ids.

```json
[
	{ "do": "click", "selector": "[data-slot=stepper-trigger] >> nth=2" },
	{ "do": "contextmenu", "selector": "[data-slot=context-menu-trigger]" },
	{ "do": "press", "key": "ArrowLeft" },
	{ "do": "hover", "selector": "[data-slot=rating] > div > div >> nth=3" },
	{ "do": "type", "selector": "input", "text": "hello" },
	{ "do": "drag", "selector": "[data-slot=kanban-item] >> nth=0", "to": "[data-slot=kanban-column] >> nth=2" }
]
```

`do` is one of `click`, `contextmenu` (a right click, which opens a
ContextMenu; a `ContextMenu` key press does not), `hover`, `focus`, `press` (with `key`; with no
`selector` it presses on whatever has focus), `type` (with `text`), `drag`
(with `to`, optionally `steps`), `upload` (with `files`) and `wait` (waits up to
10s for `selector` to appear, for results behind a simulated fetch). A step
with `"capture": false` is not snapshotted.

## The harness pages

Both sides run under the same conditions (`src/browser`):

- The clock is fixed at 2026-01-15T10:00:00Z and `Math.random` is seeded.
- Timers run in real time, but a `setTimeout` of 500ms or more that a step
  starts and that comes due while that step is being captured is held until
  the capture is done. A capture shows what the step did before its long
  timers on any machine (a 900ms loading skeleton is captured as loading,
  even under load; reach the loaded state with a `wait` step). Captures that
  wait for timer-driven content (streaming code blocks, traces, loading
  cascaders) release the hold first.
- `picsum.photos` requests are answered locally with one deterministic image
  per URL, sized like picsum's (`src/remote-images`): picsum returns a
  different photo per request.
- An app-level Toaster is mounted into `<body>` on both sides (shadcn's stock
  sonner wrapper in `reference/src/App.tsx`, qrp-shadcdn's in `host/main.js`),
  so `toast()` calls are compared under `/portals`. An empty Toaster is ignored.
- `lucide-react` imports in the reference go through
  `reference/src/harness/lucide-react.ts`, which adds back the brand icons
  lucide 1.x dropped (GithubIcon) that ReUI's examples still import.
- The reference renders the example's `Pattern` (or default) export, else its
  one exported component (`c-chart-1` exports `ChartBar`); the port's is its
  default export.

## Updating to a new ReUI release

```sh
npm run fetch -- --refresh    # re-download the index and re-install everything
git diff --stat reference/src # what changed upstream
npm run compare -- --fresh-reference
```

Re-port only what fails.
