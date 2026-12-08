# shadcn-blocks

Ports [shadcn/ui's blocks](https://ui.shadcn.com/blocks) (MIT, Copyright (c)
2023 shadcn) to qrp-shadcdn and checks every port against shadcn's own React
output, with [tools/reui-port](../reui-port/README.md)'s harness (browser,
diff, report). It also checks qrp-shadcdn's own blocks (`/blocks`) and the
templates (`/templates`), and writes the registry manifest.

Nothing here ships: the npm package's `files` whitelist leaves `tools/`,
`blocks/` and `templates/` out.

## What is ported

All 129 of shadcn's blocks, from its registry:

| Family | Blocks | Source style |
|---|---|---|
| Dashboard | `dashboard-01` | new-york-v4 |
| Sidebar | `sidebar-01` … `sidebar-16` | new-york-v4 |
| Login, sign-up | `login-01` … `login-05`, `signup-01` … `signup-05` | new-york-v4 |
| Charts | 70: `chart-area-*`, `chart-bar-*`, `chart-line-*`, `chart-pie-*`, `chart-radar-*`, `chart-radial-*`, `chart-tooltip-*` | new-york-v4 |
| Calendar | `calendar-01` … `calendar-32` | new-york (only published there; they use nothing but stock parts, installed from new-york-v4) |

That is every `registry:block` in shadcn's registries (checked against
new-york-v4, new-york, radix-vega, radix-nova and base-nova's
`registry.json`) except three: `preview`, `preview-02` and `preview-03` in
the newer `radix-*`/`base-*` styles. They are the style showcases of
ui.shadcn.com/create, not on ui.shadcn.com/blocks, and their registry items
ship only `index.tsx`: the ~70 card components it imports are not in the
item, so `npx shadcn add` cannot install them either. There are no `otp-*`
blocks in any registry or on the site.

## Layout

| Path | What |
|---|---|
| `reference/` | Vite + React 19 app. `src/blocks/<name>/` holds each block's files as published (written by `fetch`, imports pointed at the app's aliases), `src/components/ui/` the stock parts the shadcn CLI installs. Both are fetched, gitignored copies (MIT: `reference/LICENSE-SHADCN.md`). `src/App.tsx` is the harness page. |
| `host/` | Vite page that mounts one port (`?example=<name>`) or one original block (`?block=<name>&theme=dark`) against qrp-shadcdn's source; without a query it is the gallery. |
| `ported/blocks/` | The ports: `<name>.js` for one-component blocks (charts, calendars), `<name>/index.js` + `components/*.js` for pages, as in shadcn. Each `export default`s a function returning a node. |
| `ported/lib/` | `lucide.js` (lucide-react's markup from `lucide`, shared with reui-port) and `tabler.js` (the Tabler icons dashboard-01 uses; `npm run tabler` regenerates it). |
| `frames.json` | The frame each kind of block is shown in, the same on both sides: pages bare, charts in a `max-w-md` (interactive ones `max-w-4xl`) column, calendars like shadcn's preview. |
| `scenarios/<name>.json` | Interaction steps (format: tools/reui-port's README). None means first render only. |
| `known-reference-bugs.json` | Blocks whose React reference is wrong, name → reason. |
| `src/` | `registry` (shadcn's index and items), `store`, `servers`, `stock-drift`, `idioms`, `templates`. |
| `snapshots/` | Generated, gitignored: registry cache, runs, diffs, reports, `originals/` screenshots. |

## Commands

Run from this folder after `npm install` here, in `reference/` and in
`../reui-port` (whose Playwright, Babel and diff modules this tool uses).

```sh
npm run fetch                   # shadcn's blocks into reference/, stock ui parts via the shadcn CLI, npm deps via npm
npm run convert -- [name…]      # TSX → qrp into ported/blocks/ (skips hand-edited files; --force overwrites)
npm run compare -- [name…]      # diff ports against the reference, exit 1 on any failure (--fresh-reference, --json)
npm run gallery                 # every port next to shadcn's original, plus the original blocks (http://localhost:5190)
npm run check-originals -- [name…]   # render blocks/*.js at 390px and 1280px, light and dark: no console errors, no sideways scroll
npm run templates -- check [name…]   # vite build each template, render it the same four ways, write templates/<name>/screenshot.png
npm run templates -- pack [--out dir] [name…]   # standalone template zips (blocks vendored into src/blocks/)
npm run manifest                # write ../../blocks/manifest.json (--check: fail when stale)
npm run tabler                  # regenerate ported/lib/tabler.js from the icons the blocks import
```

## How a block is fetched

The shadcn CLI cannot install blocks side by side (every sidebar block ships
its own `components/app-sidebar.tsx` and the CLI writes them all to one
path), so `fetch` writes each block's files from its registry item under
`src/blocks/<name>/`, rewriting `@/registry/<style>/{blocks,ui,hooks,lib}/` to
the app's aliases, then installs the union of their `registryDependencies`
with `npx shadcn add` and their npm dependencies (plus any bare import an
item forgot to list, e.g. calendar-30's `little-date`) with `npm install`.

Tailwind's scanner skips gitignored files even under an explicit `@source`,
so `fetch` also writes `src/fetched-classes.css`: one `@source inline()` per
class candidate found in the fetched sources, imported by `src/index.css`.
Re-run `npm run fetch -- --classes-only` after editing fetched files.

## How a block is converted

`convert` runs tools/reui-port's converter (JSX, `useState`, `.map`,
`&&`) and then finishes for this layout:

- Header: shadcn's MIT notice instead of ReUI's; `@/blocks/…` imports become
  relative `.js` imports; a one-file block's component becomes its default
  export.
- recharts' parts are qrp-shadcdn Chart parts (`Label` → `ChartLabel`), type
  names (`ChartConfig`) are dropped, and every chart root gets
  `accessibilityLayer: true` (recharts 3's default).
- `React.useX` → `useX`; inline `type X` import specifiers are dropped
  first (the converter would read `type LucideIcon` as an icon).
- Icons held as data (`icon: SquareTerminal`, drawn as `<item.icon />`)
  become icon components; `@tabler/icons-react` imports point at
  `ported/lib/tabler.js`.
- `src/idioms`: `X({ asChild: true }, el("a", props, …))` becomes
  `X({ as: "a", …props }, …)` for parts that swap their tag (Button,
  SidebarMenuButton…); `useMemo(fn, [])` → `fn()`; `useCallback(fn)` → `fn`.
- Blocks' own components get `= {}` props defaults; `default*` props are
  values, never thunks.
- `const { isMobile } = useSidebar()` → `useIsMobile()` (the sidebar's is
  that media query, and qrp-shadcdn's provider is built after its parts);
  `const { setOpen } = useSidebar()` resolves the controller on use.
- `React.Fragment(…)` → `Array.of(…)`; empty or bare leftover imports are
  removed; `--radix-*-trigger-width` → `--qrp-anchor-width`.

What is left is listed as `// TODO(shadcn-blocks)` lines. Finish the file by
hand as idiomatic qrp and delete its `@generated` line so `convert` leaves it
alone (`--force` overwrites it). Ports finished by hand say so in a comment
under the notice, with what changed and why.

## What the comparison checks

tools/reui-port's diff, with two differences:

- **No ReUI slots.** Every slot in a shadcn block is a stock shadcn part, so
  stock class drift is reported as `shadcn-class` and never fails;
  unslotted nodes (the block's own markup) are compared verbatim.
- **Stock drift** (`src/stock-drift`): a few attributes where shadcn's
  current new-york-v4 parts and qrp-shadcdn's (which also follow the
  radix-vega revision ReUI uses) differ are dropped on both sides, one rule
  per slot and attribute, each documented: `data-side` on
  `sidebar-container`, `data-size` on `sidebar-trigger`,
  `data-orientation` on `toggle-group`. A `<button>` with no `type` inside a
  `<form>` is read as `type="submit"` (HTML's default), which qrp-shadcdn's
  Button spells out. A SelectTrigger with no accessible name is labelled by
  its own SelectValue in qrp-shadcdn (`aria-labelledby`, as a native select
  is named by its value), Radix leaves it unnamed: that pair is dropped only
  when the trigger points at its own SelectValue.

## Status

`npm run compare`: **128/129** pass (`snapshots/report.json` after a full
run). The one failure is in a shared component, not the port:

- **calendar-32** (Drawer): vaul opens with `autoFocus: false`, so focus
  stays on the trigger. qrp-shadcdn's modal layers mark the rest of the page
  `inert` (stronger than Radix's `aria-hidden`), which blurs the trigger, and
  its focus trap moves focus in. Matching it means a non-inert modal mode for
  Drawer; left as is.

Fixed in shared components while porting (each with a unit test): Calendar
draws react-day-picker's plain, unclickable day cells when it has no `mode`
and no selection (calendar-11, -13, -21); Calendar
takes react-day-picker's `labels` (prop, or a v10 locale object's
`labels`), which calendar-12's Spanish locale uses; a modal Dialog never
auto-focuses a link on open, as Radix's FocusScope (`removeLinks`), which
sidebar-13's settings dialog needs. dashboard-01's data table is a hand port
(qrp state for TanStack's row model, a pointer drag plus dnd-kit's
accessibility markup for the sortable rows); its first render matches, row
dragging has no scenario yet.

## Original blocks and templates

qrp-shadcdn's own blocks live in `/blocks` (documented, with the manifest
format, in [blocks/README.md](../../blocks/README.md)); the templates in
`/templates` ([templates/README.md](../../templates/README.md)).
`check-originals` and `templates check` are their gates.
