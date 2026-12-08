---
title: llms.txt
description: Plain-text indexes and a markdown twin of every page, for coding agents.
---

# llms.txt

The site publishes what a coding agent needs as plain text.

## Files

- [/llms.txt](/llms.txt): the site map. It lists the docs pages, every
  component, the pattern families, the block groups and the templates, with
  the install rules.
- [/llms-full.txt](/llms-full.txt): every component, pattern, block and
  template, one line each, with its URL and install name.
- **Markdown twins.** Every page also answers as markdown at its URL plus
  `.md`. For example, [/docs/get-started.md](/docs/get-started.md),
  [/docs/components/rating.md](/docs/components/rating.md) and
  [/patterns/rating.md](/patterns/rating.md). A component's twin has its API,
  and an example's twin has its source.

## Install rules

- Everything installs with the shadcn CLI as `@qrp/<name>`:
  `npx shadcn@latest add @qrp/<name>`. The project needs the `@qrp` registry in
  components.json, `"tsx": false` and a jsconfig.json (see
  [Registry](/docs/registry/)).
- `<name>` is the last part of a pattern's or block's URL (`c-rating-1`,
  `pricing-01`), or a component's name (`button`, `data-grid`). ReUI's Alert
  and Badge are `reui-alert` and `reui-badge`.
- Templates install as `@qrp/template-<name>`, or download as a Vite project
  from their page.
- Without the shadcn CLI: `npx @nemanjan00/qrp-shadcdn add <name…>`.
- To import instead of copying: `npm i @nemanjan00/qrp @nemanjan00/qrp-shadcdn`,
  then import components from `@nemanjan00/qrp-shadcdn` and each ReUI
  primitive from its own entry, `@nemanjan00/qrp-shadcdn/reui/<name>`.

## Rules for code that uses these components

- Components are functions, `Component(props?, ...children)`. There is no JSX
  and no React.
- Reactive values are thunks (`() => s.count`) or `[state, "key"]` pairs.
  Plain values are read once.
- Load one copy of `@nemanjan00/qrp`. Two copies stop tracking each other.
- Read qrp's [SHARP-EDGES](https://github.com/nemanjan00/qrp/blob/master/docs/SHARP-EDGES.md)
  and [API](https://github.com/nemanjan00/qrp/blob/master/docs/API.md) before
  writing app code.

See also [MCP Server](/docs/mcp/).
