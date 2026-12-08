# Workflow: find -> install -> read API -> adapt

The MCP finds items and serves their APIs and sources; the shadcn CLI (or the package's own installer) copies them in; you turn them into correct, data-wired code by reuse, not redesign.

## When to reach for what

- A full page or section (dashboard, settings, pricing, auth, landing): `compose_page` first. Also check the <!-- stats:templates -->6<!-- /stats --> templates (`search` with `type: "template"`): saas-dashboard, admin-crud, marketing-landing, auth-flow, settings, ai-chat.
- A data table with sorting, filtering, pagination or virtualization: `DataGrid` from `/reui/data-grid`, never a hand-rolled table.
- A drag-and-drop board: `Kanban`. A reorderable list: `Sortable`.
- Column filters, a date range, a tree, a stepper, a time or color picker: the matching ReUI primitive.
- A single generic control (Button, Dialog, Select, Tabs): the shadcn component from the main entry, used straight from npm.

## 1. Find (`search` / `compose_page`)

Full multi-section page? `compose_page({ intent, sections })` first: ordered sections, each with the best block (top pick and alternates), plus the matching template. `unavailableSections` lists what has no inventory: build those from components.

For everything else, `search({ query, type, component, category, group })`. Infer the hints yourself:

- `type`: `"component"`, `"example"` (a `c-*` single pattern), `"block"` (a page section), `"template"` (a whole app).
- `component`: the component the request implies (`"data-grid"`, `"kanban"`, `"dialog"`).
- `group` (blocks): `application`, `marketing`, `ecommerce`, `data-grid`, `chart`, `ai-agents`, `solutions`.

Each result has `install`, `score` (relative to the top hit), `termCoverage`, `whyMatch` and `missedTerms`. A low `termCoverage` or a `weakMatch` means re-search with the registry's own words (see `list_block_categories`, `list_example_categories`) or compose from components.

Look before you pick when 2 candidates score close: `get_thumbnail` (up to 4 names) shows them when screenshots are available.

## 2. Install

From the project root, non-interactively:

```bash
npx shadcn@latest add @qrp/<name> --yes          # needs components.json + jsconfig, see registry.md
npx @nemanjan00/qrp-shadcdn add <name>           # the fallback: no components.json needed
```

Items land at their target (under `src/` when the app has one): examples in `components/examples/`, blocks in `blocks/`, ejected components in `components/ui/` and `components/reui/`. Every item depends on `qrp-setup`, which installs the packages and adds the stylesheet lines. You do not need to install components to use them: `import { Button } from "@nemanjan00/qrp-shadcdn"` is the normal way. Eject (`@qrp/button`) only to own and edit the source.

## 3. Read the API (do not guess props)

1. `get_component([...names])` in ONE call for everything you use: the .d.ts declarations, the documented props per export, the description and the docs link.
2. `get_examples(name)` for its `c-*` examples; `get_example(name)` returns the source. Copy the wiring.
3. About to write a prop you did not see? `validate_usage({ components: [{ name, props }] })` first.

## 4. Adapt (reuse-first)

1. Read the added files; keep the composition intact.
2. Replace sample data with real data, modelled as arrays of objects mapped through the same markup (`list()` when it changes).
3. Keep icons from the same library the item uses (see [icons.md](./icons.md)).
4. Semantic tokens for meaning; raw palette only for identity, with its `dark:` pair.
5. Empty, loading and error states for each data region.
6. `validate_usage` with `files` and `cwd`, then `get_audit_checklist`, lint, and a look in a browser.

## If no single block fits

Compose from components: `search` with `type: "component"`, `get_component`, then a worked `get_examples` example for each, assembled by adapting them. A block in the same category is a useful reference: read it with `get_block`.
