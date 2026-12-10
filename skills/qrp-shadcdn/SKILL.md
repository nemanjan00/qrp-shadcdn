---
name: qrp-shadcdn
description: "qrp-shadcdn rules for building UI with shadcn/ui and ReUI components on qrp, without React. Use for any UI work in a project that depends on @nemanjan00/qrp-shadcdn or @nemanjan00/qrp, has \"@qrp\" in components.json, or asks for shadcn/ReUI-style components (data grids, filters, kanban, forms, dialogs, dashboards, full pages) in plain JavaScript: building or restyling pages, forms and tables; reactive state; looks and themes; Tailwind setup; installing components, c-* examples, blocks or templates from the @qrp registry. Works with the qrp-shadcdn MCP server."
allowed-tools: Bash(npx shadcn@latest *), Bash(npx @nemanjan00/qrp-shadcdn *), Bash(pnpm dlx shadcn@latest *), Bash(bunx --bun shadcn@latest *)
metadata:
  user-invocable: "false"
---

> **qrp-shadcdn skill version `69cf7dc12f`.** If the qrp-shadcdn MCP's `get_agent_skill` reports a newer `version`, tell the user an update is available and show them `get_agent_skill` -> `install.recommended`. Do not run the installer yourself unless the user asks you to.

# qrp-shadcdn

qrp-shadcdn is shadcn/ui (new-york v4) and ReUI's components ported to [qrp](https://github.com/nemanjan00/qrp), a small reactive core with real DOM and no virtual DOM, no JSX and no React. Each component is a function that returns a DOM node. Keep shadcn's look and ReUI's composition; write qrp, not React.

Two entry points: `@nemanjan00/qrp-shadcdn` (shadcn's components, utilities, icons, and qrp re-exported) and one entry per ReUI primitive, `@nemanjan00/qrp-shadcdn/reui/<name>` (`/reui/data-grid`, `/reui/filters`, `/reui/rating`…; `/reui/badge` and `/reui/alert` are ReUI's, with more variants). Import a ReUI primitive from its own entry, never the aggregate `/reui`: that one makes the bundler link every optional peer. Free and MIT throughout; there is no Pro tier, no license key and no account.

## Order of authority

1. The installed look (components.json `style`, a `styles/<look>.js` import): it owns radius, height, padding, shadow and font.
2. The component's own props and variants (`variant`, `size`), read from its API.
3. These rules and the reference files.
4. Your taste. Where it disagrees with 1 to 3, qrp-shadcdn wins.

## Before you write UI code, write this plan in your reply

1. Surface: operational, marketing or flow.
2. Archetype: 1 from [compose.md](./references/compose.md).
3. Container family: Frame-led, Card-led, or Cards for the KPIs and a Frame for the table.
4. Density: dense (`size: "sm"` where a control takes it) or default.
5. Regions: top to bottom, each with the item or component that fills it.
6. State: the `state()` objects, and what each region reads.
7. States: empty, loading and error for each data region.

Then build exactly that plan; if you deviate, say where.

## The loop

1. **Find**: `compose_page` for a full page, else `search` with `type` and `component` hints. No MCP: `npx @nemanjan00/qrp-shadcdn list <word>`.
2. **Install**: `npx shadcn@latest add @qrp/<name> --yes` (needs components.json and a jsconfig, see [registry.md](./references/registry.md)), or `npx @nemanjan00/qrp-shadcdn add <name>`, with `<name>` exactly as a tool returned it. Components you use from npm need no install step beyond the packages.
3. **Read the API**: `get_component([...components])` once for everything you use, then read 1 example from `get_examples` (or `get_example` for its source).
4. **Adapt**: change data, copy and props; keep the structure and classes.
5. **Check** after every UI edit: `validate_usage` on the files you wrote (with `cwd` for the stylesheet checks), the self-checks in [quality.md](./references/quality.md), [anti-patterns.md](./references/anti-patterns.md), `get_audit_checklist`, lint, and a look in a browser. Hand back in the 5 lines quality.md gives.

## Rules that always apply

- **qrp, not React**: no JSX, hooks, `useState` or `className={…}`. Components are calls: `Button({ variant: "outline" }, "Save")`. State is `state({ … })`; effects are `effect()`; cleanup is `onDispose()`. See [qrp.md](./references/qrp.md).
- **Thunks are live, values are snapshots**: `disabled: () => s.busy` updates, `disabled: s.busy` never does. Same for children: `() => s.count`.
- **Join classes with `cn()`, never `+`**: in your own wrappers write `class: cn("row", props.class)`. `cn` returns a thunk when any piece is one, so a live `class: () => …` stays live; `"row " + props.class` puts the function's source in the class.
- **Arrays that change are `list()`**, conditions are `when()`. Never `...s.rows.map(Row)` for data that changes.
- **One qrp core**: import `@nemanjan00/qrp` and `@nemanjan00/qrp-shadcdn` from npm only; never mix in a CDN URL or a second installed copy.
- **Values go through the component**: `value`, `checked` and `open` take a plain initial value, a `[state, "key"]` two-way binding, or a thunk plus `onValueChange` / `onCheckedChange` / `onOpenChange`. There is no `onChange` on a component (it would be a DOM listener on the root).
- **Owners**: tables `DataGrid` (ReUI) or `DataTable`, filtering `Filters`, boards `Kanban`, reordering `Sortable`, modals `Dialog` (destructive confirms `AlertDialog`, or `confirmDialog()`), toasts `toast()` / `notify` with one `Toaster()`; never hand-roll them.
- **Tailwind sees the package**: the stylesheet needs `@import "@nemanjan00/qrp-shadcdn/theme.css"`, `tw-animate-css` and an `@source` pointing at `node_modules/@nemanjan00/qrp-shadcdn`. See [tailwind.md](./references/tailwind.md).
- **Shape**: no `rounded-*` (except `rounded-full`), `h-*`, `px-*` or `shadow-*` on Button, Input, SelectTrigger, Card or Frame; pick `size` and `variant`. A panel is a Card or Frame, never a div with `rounded-lg border`.
- **Spacing**: `gap-*` on the parent, not `space-y-*` in new code; `gap-1` to `gap-2` in a row, `gap-3` to `gap-4` between groups, `gap-6` to `gap-8` between sections.
- **Color**: semantic tokens for meaning; state colors through ReUI's `Badge`/`Alert` variants (`success-light`, `warning`…); raw palette only for categorical identity, always with its `dark:` pair. See [color.md](./references/color.md).
- **States**: each data region has empty (1 action), loading (a `Skeleton` in the real layout) and error (Retry) states; light and dark both work.
- **Never invent**: never write a prop, variant, export or `@qrp/` name you did not read in an API, an installed file or a tool result. `validate_usage` checks names and props against the .d.ts.

## Topics

Always read `qrp` and `components` before writing code, `compose` before building a screen, and `quality` plus `anti-patterns` at the Check step. Besides those, read only the topic files the task touches.

Installed skill: open the file. MCP only: call `get_agent_skill` with the topic.

| Topic           | File                                                      | Read when                                                   |
| --------------- | --------------------------------------------------------- | ----------------------------------------------------------- |
| `qrp`           | [references/qrp.md](./references/qrp.md)                  | always: state, thunks, `when`/`list`, `onDispose`, one core |
| `components`    | [references/components.md](./references/components.md)    | always: the component API conventions                      |
| `reui`          | [references/reui.md](./references/reui.md)                | data-grid, filters, kanban, stepper and the other primitives |
| `compose`       | [references/compose.md](./references/compose.md)          | before building any screen or section                       |
| `workflow`      | [references/workflow.md](./references/workflow.md)        | `compose_page`, search hints, installing                    |
| `adapting`      | [references/adapting.md](./references/adapting.md)        | changing an installed block or example                      |
| `styles`        | [references/styles.md](./references/styles.md)            | looks (vega, nova…), themes, radius, density                |
| `tailwind`      | [references/tailwind.md](./references/tailwind.md)        | the stylesheet, `@source`, CDN vs npm                       |
| `registry`      | [references/registry.md](./references/registry.md)        | components.json, the shadcn CLI, the fallback installer     |
| `color`         | [references/color.md](./references/color.md)              | any color, status or dark mode choice                       |
| `motion`        | [references/motion.md](./references/motion.md)            | any transition or animation                                 |
| `layout`        | [references/layout.md](./references/layout.md)            | house defaults, hierarchy, surfaces, states                 |
| `icons`         | [references/icons.md](./references/icons.md)              | icon imports                                                |
| `quality`       | [references/quality.md](./references/quality.md)          | the done gate: self-checks, a11y, hand-back                 |
| `anti-patterns` | [references/anti-patterns.md](./references/anti-patterns.md) | the Check step: React habits, drift pairs                |
| `tools`         | [tools.md](./tools.md)                                    | MCP tools, result shapes, setup                             |

## Credits

The structure of this skill (the plan, the loop, the topic files, the hand-back) follows ReUI's Agent Skill (https://github.com/keenthemes/reui, MIT, Copyright (c) 2025 Keenthemes Inc), rewritten for qrp-shadcdn's APIs. See [LICENSE](./LICENSE).
