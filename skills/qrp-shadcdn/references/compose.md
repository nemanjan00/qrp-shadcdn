# Compose a screen

Read this before you build any screen or section, then write the plan from SKILL.md in your reply (Surface, Archetype, Container family, Density, Regions, State, States) and build exactly that plan. Style it with the topics the screen touches: [layout.md](./layout.md), [color.md](./color.md), [motion.md](./motion.md).

If the brief names a layout (a left nav, two columns), follow the brief and name the default you overrode.

## Surface

- **Operational**: a screen people work in every day (dashboard, records, settings, admin tools). Frame-led, dense (`size: "sm"` on controls that take it), no hero, no page-load motion.
- **Marketing**: a page a visitor reads once (landing, pricing, features). Card-led sections, default density.
- **Flow**: a task people finish and leave (sign in, onboarding, checkout). 1 centered Card or a Dialog, 1 primary action per step.

## Archetypes: pick 1 per screen

- **Vertical rail settings** (3 to 6 sections): a section rail on the left, 1 content column, 1 section at a time; the rail turns horizontal below `md`.
- **Horizontal tabs** (5 to 8 views of 1 object): a full-width `Tabs` rail under the header, 1 content column.
- **Frame stack**: stacked Frames, each 1 focused group of settings or records; `Separator` rows when it should feel lighter.
- **Table-backed management**: header, toolbar (search, `Filters`), then a `DataGrid` with row actions and pagination, all in 1 Frame.
- **Dashboard grid**: a KPI row, then 1 or 2 chart or list panels, then the table.
- **Board**: header and filters, then a `Kanban` board.
- **Record detail**: header (title, status `Badge`, actions), a main column of sections, a side column of facts that stacks under it below `lg`.
- **Marketing spine**: optional `Badge` eyebrow, headline (the only loud element), 1-clause subhead, action row (1 primary `Button`, a second `variant: "outline"`), specific proof, media. Omit parts; never reorder them.
- **Auth card**: 1 centered `Card` at `max-w-sm`: title, fields, 1 full-width primary `Button`, a text link to the other flow.
- **Wizard dialog**: a `Dialog` holding a `Stepper`, 1 step visible, Back (`variant: "outline"`) and Next (primary) in its footer.

An app shell around any of them is `SidebarProvider` + `Sidebar` + `SidebarInset` (the `sidebar-*` blocks), which turns into a `Sheet` below `md` by itself.

## Fill each region in this order

1. A block or template that already is the region: `compose_page` (blocks by default, `prefer: "examples"` for c-* examples), or `search` with `type: "block"`.
2. The qrp-shadcdn component that owns the job: `DataGrid`, `Filters`, `Kanban`, `Stepper`, `Tabs`, `Dialog`, `AlertDialog`, `Sheet`, `Empty`, `Skeleton`, `Toaster`.
3. A `c-*` example from `get_examples` that already composes it: install it and adapt.
4. Your own composition of those parts. Never a hand-rolled table, modal, menu or tabs.

## Wiring that works

- Page state is one or a few `state()` objects created in the page component; regions read it through thunks and `[state, "key"]` bindings. Pass state objects down, not snapshots of their values.
- Data that arrives later: start with `rows: []` and `loading: true`, then `batch(() => { s.rows = data; s.loading = false; })`. Regions switch with `when(() => s.loading, Skeletons, Table)`.
- `DataGrid`: see [reui.md](./reui.md). `Filters`: `query: () => s.query`, `onQueryChange`, then derive the visible rows from `s.query`.
- `compose_page` with `items` returns the `src/main.js` that imports each block's default export and mounts them; blocks are self-contained functions you call.

## Headers

A page or panel header puts the title (1 to 3 words) and a 1-clause description on the left and the actions on the right: 1 primary `Button`, the rest `variant: "outline"`, row actions `variant: "ghost"`.

## Responsive

- No horizontal page scroll at 390px: grids drop to 1 column, side columns stack, `min-w-0` on every shrinking parent.
- A KPI row is `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`.
- Every header and toolbar action stays reachable at every width: a control hidden below a breakpoint moves into a `DropdownMenu` shown only there.
- A table scrolls sideways inside its Frame, never the page.

## States

- Each data region owns its states: empty (`Empty` with a title, 1 line and the primary action), loading (`Skeleton` in the real layout; `DataGrid` takes `isLoading`) and error (inline in the region, with Retry). Never 1 spinner for the whole page.

## Remove first

Overloaded? Remove, in order: decorative summaries, duplicate context, extra badges, long descriptions, secondary actions, mismatched icon treatments. Add a region only when the brief needs it.
