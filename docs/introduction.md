---
title: Introduction
description: shadcn/ui and ReUI components, examples, blocks and templates for qrp, without React.
---

# Introduction

qrp-shadcdn is a component library for [qrp](https://github.com/nemanjan00/qrp),
a <!-- stats:qrp-core -->~6.2 KB<!-- /stats --> reactive core. It has the shadcn/ui components, the ReUI primitives,
<!-- stats:patterns -->1,265<!-- /stats --> ready-made patterns, <!-- stats:blocks -->261<!-- /stats --> blocks and <!-- stats:templates -->6<!-- /stats --> templates. All of them render real
DOM, and none of them need React.

Like shadcn/ui, **you own the code**: the shadcn CLI copies the components
you pick into your project as plain JavaScript you edit, and only what you use
lands in your app. qrp stays the one npm dependency they share.

**New here? Start with the [Tutorial](/docs/tutorial/).** In ten minutes it
takes you from an empty folder to a deployed app: `npx shadcn@latest add`, an
edit to a copied component, a pattern made your own, state, a list, a form,
then static files.

## What is in it

- **Components.** The shadcn/ui v4 components (Dialog, Select, Combobox,
  DataTable, Sidebar, Chart, Sonner and the rest) with shadcn's class strings
  and composition. Import them from `@nemanjan00/qrp-shadcdn`.
- **ReUI primitives.** Data Grid, Filters, Event Calendar, Gantt, Kanban,
  Stepper, Color Picker and <!-- stats:primitives-unnamed -->20<!-- /stats --> more, ported from ReUI. Import each from its
  own entry, `@nemanjan00/qrp-shadcdn/reui/<name>` (`/reui/rating`), apart
  from the stock components because Alert and Badge share their names. A
  primitive's entry needs only the optional packages that primitive uses.
- **Patterns.** <!-- stats:patterns -->1,265<!-- /stats --> examples, ported from ReUI's free examples. Each one is
  one file you can copy or install.
- **Blocks and templates.** Page sections (dashboards, pricing, checkout,
  settings, data grids…) and whole-page starters you copy into your app.
- **Looks.** new-york is the default. <!-- stats:extra-looks-Word -->Eight<!-- /stats --> more looks (vega, nova, maia,
  lyra, mira, luma, sera, rhea) restyle every component with one import.

## How you use it

There are two ways to use a component:

1. **Install its source with the shadcn CLI.** The site is a shadcn registry,
   so `npx shadcn@latest add @qrp/<name>` copies the file into your project
   for you to own and edit; qrp stays an npm dependency. See the
   [Tutorial](/docs/tutorial/) and [Registry](/docs/registry/).
2. **Import it from npm.** Your bundler keeps only the parts you import, and
   updates come with `npm update`. See [Get Started](/docs/get-started/).

Patterns, blocks and templates are always source you own. Components can be
used either way.

## Built for agents too

Every page has a markdown twin at its URL plus `.md`, and
[/llms.txt](/llms.txt) and [/llms-full.txt](/llms-full.txt) list everything
with its install command. See [llms.txt](/docs/llms-txt/) and
[MCP Server](/docs/mcp/).

## Next steps

- [Tutorial](/docs/tutorial/): from an empty folder to a deployed app in ten minutes.
- [Get Started](/docs/get-started/): install, Tailwind setup, first component.
- [Styling](/docs/styling/): theme tokens, dark mode and the looks.
- [Components](/components/): every component, with its API and examples.
- [Patterns](/patterns/): browse the examples by component.
- [Blocks](/blocks/) and [Templates](/templates/): larger pieces to start from.
