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
| `reference/` | Vite + React 19 app with ReUI installed through the shadcn CLI (`base-vega` style, the closest to qrp-shadcdn's new-york look). `src/components/{examples,reui,ui}` are ReUI's sources, fetched, not hand-edited. |
| `host/` | Vite page that mounts one ported example against qrp-shadcdn's source. |
| `ported/examples/` | The qrp ports of ReUI's examples, one module per example, `export default` a function returning a node. |
| `ported/lib/` | Helpers for ported examples (`lucideIcon`). |
| `scenarios/<example>.json` | Interaction steps for an example (see below). No file means "compare the first render only". |
| `snapshots/` | Generated, gitignored: the registry index, reference and qrp runs, diff images, `report.json`. |
| `src/` | The pipeline's modules: `registry`, `servers`, `browser`, `normalize`, `diff`, `report`, `convert`, `store`. |

ReUI's primitives (Rating, Stepper, Data Grid…) are ported into the package
itself, under `reui/` (entry `@nemanjan00/qrp-shadcdn/reui`). ReUI's extra
shadcn-style components (`@/components/ui/*` that stock shadcn doesn't have)
go in `components/` like the rest.

## Commands

Run from this folder after `npm install` here and in `reference/`.

```sh
npm run fetch                 # install every free ReUI example into reference/ (throttled, resumable)
npm run snapshot -- [name…]   # render reference examples → snapshots/reference/
npm run convert -- [name…]    # TSX → qrp for examples → ported/examples/ (skips hand-edited files)
npm run compare -- [name…]    # render ports, diff against the reference, exit 1 on any failure
npm run compare -- --json c-rating-3   # machine-readable report
```

`compare` caches reference runs. Pass `--fresh-reference` after changing a
scenario or re-fetching ReUI.

## What the comparison checks

After every scenario step it compares:

- **Structure and text:** the same tags, in the same order, with the same text.
- **Attributes:** `role`, `aria-*`, ids (as references, so `aria-controls`
  must point at the right element), form attributes, `data-slot`,
  `data-state` (Base UI's `data-open`/`data-checked`… are folded into it),
  `data-orientation`, `data-disabled` and a few more. Other `data-*` are
  framework detail and ignored.
- **Focus:** which element has it.
- **Classes:**
  - Verbatim for nodes the example itself writes (no `data-slot`) and for
    ReUI's own slots.
  - Stock shadcn slots (`button`, `card`…) keep qrp-shadcdn's new-york v4
    classes, so their class drift is reported as `shadcn-class` but does not
    fail.
- **Pixels:**
  - Above 0.5% differing pixels is reported (`visual-drift`).
  - Above 3% fails (`visual`).
- **Console errors** on the qrp side fail.

## Scenarios

A scenario is a JSON array of steps. Selectors must work on both sides, so use
`data-slot`, `role` and text, never framework classes or ids.

```json
[
	{ "do": "click", "selector": "[data-slot=stepper-trigger] >> nth=2" },
	{ "do": "press", "key": "ArrowLeft" },
	{ "do": "hover", "selector": "[data-slot=rating] > div > div >> nth=3" },
	{ "do": "type", "selector": "input", "text": "hello" },
	{ "do": "drag", "selector": "[data-slot=kanban-item] >> nth=0", "to": "[data-slot=kanban-column] >> nth=2" }
]
```

`do` is one of `click`, `hover`, `focus`, `press` (with `key`; with no
`selector` it presses on whatever has focus), `type` (with `text`), `drag`
(with `to`, optionally `steps`), `upload` (with `files`) and `wait` (waits up to
10s for `selector` to appear, for results behind a simulated fetch). The clock
is fixed at 2026-01-15T10:00:00Z and `Math.random` is seeded on both sides.

## Updating to a new ReUI release

```sh
npm run fetch -- --refresh    # re-download the index and re-install everything
git diff --stat reference/src # what changed upstream
npm run compare -- --fresh-reference
```

Re-port only what fails.
