---
title: Agent Skills
description: The qrp-shadcdn Agent Skill teaches coding agents qrp idioms, the component conventions, looks, Tailwind setup and the registry.
---

# Agent Skills

The qrp-shadcdn Agent Skill (`skills/qrp-shadcdn/` in the repository) teaches a coding agent to build with qrp-shadcdn instead of guessing from React habits. It pairs with the [MCP server](/docs/mcp/): the skill carries the rules, the server finds items, serves APIs and checks code.

## What it covers

- **The loop**: a 7-line plan before any UI code, then find (`search`, `compose_page`), install, read the API (`get_component`), adapt, and check (`validate_usage`, self-checks, the audit checklist), ending with a 5-line hand-back.
- **qrp idioms**: thunks are live and values are snapshots; `state()`, `batch()`, `effect()` and `untracked()`; `list()` for arrays that change and `when()` for conditions; `onDispose()` for cleanup; one qrp core, never a CDN copy next to npm.
- **Component conventions**: `Component(props?, ...children)`, `class` merging, `as` instead of `asChild`, trigger parts wrapping their child, controllable values (plain, `[state, "key"]` or a thunk plus `onValueChange` / `onCheckedChange` / `onOpenChange`), the two entry points.
- **ReUI's primitives on qrp**: DataGrid, Filters, Kanban, Sortable, Stepper and the rest, with their first-try contracts.
- **Looks, Tailwind and the registry**: the <!-- stats:extra-looks-word -->eight<!-- /stats --> looks and what they own, the stylesheet lines and the `@source` Tailwind needs, `components.json` for the shadcn CLI and the fallback installer.
- **Design rules**: composition archetypes, layout and spacing defaults, color and state tokens, motion, icons, accessibility.
- **Anti-patterns**: React habits next to their qrp form (JSX, `useState`, `onChange`, `asChild`, `...arr.map()`), each with the check that catches it.

## Install

```sh
npx @nemanjan00/qrp-shadcdn-mcp install            # .claude/skills/qrp-shadcdn + the MCP server in .mcp.json
npx @nemanjan00/qrp-shadcdn-mcp install --dry-run  # see what it would write
npx @nemanjan00/qrp-shadcdn-mcp install --global   # ~/.claude/skills instead
npx @nemanjan00/qrp-shadcdn-mcp install --agents   # also .agents/skills (Codex and other agents)
```

The repository is also a Claude Code plugin marketplace (`.claude-plugin/marketplace.json`) and a Gemini CLI extension (`gemini-extension.json`):

```
/plugin marketplace add nemanjan00/qrp-shadcdn
/plugin install qrp-shadcdn@qrp-shadcdn
```

```sh
gemini extensions install https://github.com/nemanjan00/qrp-shadcdn
```

An agent without a local copy reads the same files through the MCP server's `get_agent_skill` tool. `SKILL.md` carries a version stamp; when `get_agent_skill` reports a newer version, the agent tells you to re-run the installer.

## Layout

```
skills/qrp-shadcdn/
  SKILL.md              the core: plan, loop, rules that always apply, topic index
  tools.md              the MCP tools and their result shapes
  references/*.md       qrp, components, reui, compose, workflow, adapting, styles,
                        tailwind, registry, color, motion, layout, icons, quality, anti-patterns
  agents/openai.yaml    display metadata for Codex
  .claude-plugin/       the Claude Code plugin manifest (skill + MCP server)
```

The structure follows ReUI's Agent Skill (MIT, Keenthemes), rewritten for qrp-shadcdn's APIs; see [Credits](/docs/credits/).
