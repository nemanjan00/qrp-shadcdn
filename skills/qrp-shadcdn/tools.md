# The qrp-shadcdn MCP: full reference

The qrp-shadcdn MCP (`@nemanjan00/qrp-shadcdn-mcp`, stdio) runs locally with no account, no API key and no quota. It answers from a registry snapshot bundled with the package (the new-york files and every component's API read from the .d.ts), and fetches other styles from the registry (`--registry`, default `https://qrp-shadcdn.onrender.com/r`). It does **discovery and guidance** (search, inline APIs, sources, page planning, validation, project checks); the shadcn CLI or `npx @nemanjan00/qrp-shadcdn add` does **installation**.

## Setup

```sh
npx @nemanjan00/qrp-shadcdn-mcp install            # this project: .mcp.json + .claude/skills/qrp-shadcdn
npx @nemanjan00/qrp-shadcdn-mcp install --dry-run  # show what it would write
claude mcp add qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp
```

Other clients: any MCP client that starts a stdio server with `npx -y @nemanjan00/qrp-shadcdn-mcp`. Flags: `--registry <url|folder>`, `--style <style>` (default style for answers), `--offline`, `--thumbnails <folder|url with {name}>`.

## Golden path

Most tasks need 2 to 4 calls:

1. **`search(query, type?, component?, category?, group?)`**: pick from the top 1 to 3. Each result has `install`, `score`, `termCoverage`, `whyMatch`, `missedTerms` and `components`; `componentDigests` gives a one-line contract per component the results use.
2. **`get_component([...names])`** in ONE call: each component's .d.ts declarations, documented props per export, description, docs link and example count.
3. **`get_examples(component)`** then **`get_example(name)`** for one example's source; or `get_block(name)` for a block.
4. **`validate_usage`** on what you wrote, then **`get_audit_checklist`**.

If you already know the exact name, skip `search`.

## All tools

| Tool | Use |
| --- | --- |
| `search` | ranked search over components, examples, blocks and templates |
| `list_components` | every component, stock (shadcn) and ReUI, with its entry and export count |
| `list_example_categories` | the `c-*` example families with counts |
| `list_block_groups` | block groups (application, marketing, ecommerce, data-grid, chart, ai-agents, solutions) |
| `list_block_categories` | categories in a group, with their blocks |
| `get_component` | API from the .d.ts (declarations, props), docs, related examples; up to 20 names |
| `get_examples` | a component's examples (its own family first, then examples that use it) |
| `get_example` | one example's source, dependencies and install command |
| `get_block` | one block's (or template's) source files, dependencies, group, install command |
| `get_thumbnail` | screenshots of up to 4 examples, blocks or templates, as images, when available |
| `get_install_command` | validated shadcn CLI, fallback installer, URL and npm import forms, per style |
| `get_project_context` | the app's versions, qrp copies, components.json, jsconfig, stylesheet and look, with fixes |
| `validate_usage` | static checks of code, files or planned `{ name, props }` against the .d.ts |
| `compose_page` | a page plan from an intent (sections → blocks), and the `main.js` that mounts chosen items |
| `get_audit_checklist` | the done-gate checklist |
| `get_agent_skill` | this skill: the core file, a topic, the version and the installer |

## Commands (MCP prompts)

In Claude Code the server adds `/mcp__qrp-shadcdn__build <what>`, `/mcp__qrp-shadcdn__add <item>`, `/mcp__qrp-shadcdn__fix [target]` and `/mcp__qrp-shadcdn__improve [target]`. Plain language runs the same loop.

## Result shapes

- `score` is 0 to 100 relative to the top hit; compare results to each other. `termCoverage` (0 to 1) is the share of the query an item matched; `missedTerms` the query words it misses. `weakMatch: true` with `unmatchedTerms`: re-search with the registry's words or compose from components.
- Not found is `found: false` with `suggestions`; never run a fabricated install command.
- `get_component` returns each export's `declaration` (the .d.ts text with its JSDoc), `props` (name, type, optional, doc) and `open` (the component also takes el() props). `types` holds the interfaces those declarations name.
- `validate_usage` returns `ok`, `counts`, and `findings` with `severity` (error, warning, info), `code`, `line`, `message`, `fix` and `suggestions`. It scans text, not a syntax tree: props are checked on `Name({ … })` calls with an object literal.
- Sources come from the snapshot (new-york) unless you ask for another `style`; then from the registry, falling back to the snapshot with a `note` when offline.

## Fallbacks

- No MCP: `npx @nemanjan00/qrp-shadcdn list <word>` and `add`; the APIs are in `node_modules/@nemanjan00/qrp-shadcdn/index.d.ts` and `reui/*.d.ts`.
- shadcn's own MCP (`npx shadcn@latest mcp`) browses and installs `@qrp` items through components.json's `registries`; it has no qrp-specific API knowledge or validation.
