---
title: MCP Server
description: Connect a coding agent to the qrp-shadcdn registry, component APIs and usage checks over MCP. Local, no account.
---

# MCP Server

`@nemanjan00/qrp-shadcdn-mcp` is an [MCP](https://modelcontextprotocol.io) server that gives a coding agent qrp-shadcdn's registry and APIs: it searches the components, ReUI's c-* examples, the blocks and the templates, returns each component's API from the `.d.ts` files, composes pages from blocks, and checks the code the agent writes. It pairs with the [Agent Skill](/docs/agent-skills/), which teaches the agent the rules.

It runs locally over stdio. There is no account, API key, quota or paid tier. It answers from a registry snapshot that ships inside the package, so search and the APIs work offline; sources in other styles come from the registry.

## Install

### Claude Code

In the project, one command adds the server to `.mcp.json` and the skill to `.claude/skills/qrp-shadcdn/`:

```sh
npx @nemanjan00/qrp-shadcdn-mcp install --dry-run   # see what it would write
npx @nemanjan00/qrp-shadcdn-mcp install
```

It changes nothing outside the project. `--global` puts the skill in `~/.claude/skills/` instead and prints the `claude mcp add --scope user …` command for the server rather than editing your user config. Other flags: `--agents` (also copy the skill to `.agents/skills/`), `--no-skill`, `--no-mcp`, `--skills-dir <dir>`, `--registry`, `--style`.

Or add only the server:

```sh
claude mcp add qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp
claude mcp add --scope project qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp   # shared via .mcp.json
```

Or install the plugin (skill and server together) from this repository's marketplace:

```
/plugin marketplace add nemanjan00/qrp-shadcdn
/plugin install qrp-shadcdn@qrp-shadcdn
```

Restart Claude Code, or run `/mcp`, and approve the project server when asked. The server adds four prompts: `/mcp__qrp-shadcdn__build <what>`, `/mcp__qrp-shadcdn__add <item>`, `/mcp__qrp-shadcdn__fix [target]` and `/mcp__qrp-shadcdn__improve [target]`.

### Other clients

Every client starts the same command: `npx -y @nemanjan00/qrp-shadcdn-mcp`.

Cursor, `.cursor/mcp.json` (Windsurf: `~/.codeium/windsurf/mcp_config.json`; Gemini CLI: `.gemini/settings.json`):

```json
{
	"mcpServers": {
		"qrp-shadcdn": { "command": "npx", "args": ["-y", "@nemanjan00/qrp-shadcdn-mcp"] }
	}
}
```

VS Code, `.vscode/mcp.json`:

```json
{
	"servers": {
		"qrp-shadcdn": { "type": "stdio", "command": "npx", "args": ["-y", "@nemanjan00/qrp-shadcdn-mcp"] }
	}
}
```

Codex:

```sh
codex mcp add qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp
```

or in `~/.codex/config.toml`:

```toml
[mcp_servers.qrp-shadcdn]
command = "npx"
args = ["-y", "@nemanjan00/qrp-shadcdn-mcp"]
```

OpenCode, `opencode.json`:

```json
{
	"mcp": {
		"qrp-shadcdn": { "type": "local", "command": ["npx", "-y", "@nemanjan00/qrp-shadcdn-mcp"], "enabled": true }
	}
}
```

Gemini CLI also installs it as an extension (server and skill context): `gemini extensions install https://github.com/nemanjan00/qrp-shadcdn`.

## Options

| Flag | Meaning |
| --- | --- |
| `--registry <url\|folder>` | The registry root holding `{style}/{name}.json`. Default: the bundled snapshot for new-york, then `https://qrp-shadcdn.onrender.com/r` for other styles. Point it at a mirror or a local build (`node bin/build-registry.js --out /tmp/reg`, then `--registry /tmp/reg/r`). |
| `--style <style>` | The default style for sources and install commands: `new-york`, `radix-<look>` or `base-<look>`. Tools also take a `style` argument. |
| `--offline` | Never fetch. Other styles fall back to the snapshot's new-york files, with a note. |
| `--thumbnails <folder\|url>` | Screenshots for `get_thumbnail`: a folder of `<name>.png`, or a URL with `{name}`. |

## Tools

The tool set follows ReUI's MCP server, adapted to qrp-shadcdn (no icons, no paid blocks).

| Tool | What it returns |
| --- | --- |
| `search` | Ranked components, examples, blocks and templates. Takes `type`, `component`, `category` and `group` hints. Each result has the install command, a score relative to the top hit, term coverage, why it matched and the query words it missed; `componentDigests` gives a one-line API per component the results use. |
| `list_components` | Every component, shadcn's and ReUI's, with its entry point, main exports and example count; the package's icon exports. |
| `list_example_categories` | The c-* example families with counts. |
| `get_component` | Up to 20 components in one call: the `.d.ts` declarations with their JSDoc, the documented props per export (with the allowed values of variant-like props), the interfaces they use, the description, docs link, npm import line and eject command. Accepts registry names, titles or export names. |
| `get_examples` | A component's examples: its own family first, then examples that use it. |
| `get_example` | One example's source, dependencies and install command, in any style. |
| `get_block` | One block or template: source files, dependencies, group, category, sibling blocks, the template download. |
| `list_block_groups` / `list_block_categories` | The block taxonomy (application, marketing, ecommerce, data-grid, chart, ai-agents, solutions) and the blocks in each category. |
| `get_thumbnail` | Up to 4 screenshots as images, when the server has them. |
| `get_install_command` | Validated names (with did-you-mean) and every install form: the shadcn CLI, `npx @nemanjan00/qrp-shadcdn add`, direct URLs, the npm import line; plus the `components.json` and `jsconfig.json` the shadcn CLI needs. |
| `get_project_context` | Reads the app: qrp and qrp-shadcdn versions declared and installed, the entry points the installed release exports, installed copies of qrp's core, `components.json` (style, `@qrp` registry), jsconfig paths, the Tailwind stylesheet (theme, tw-animate-css, look CSS, `@source`) and the look in use. Each problem comes with its fix. |
| `validate_usage` | Static checks of code, files or planned `{ name, props }`: unknown entry points and exports (and the entry that does export a name), props a component does not document (`onChange` where it takes `onValueChange`), wrong variant values, `asChild`, JSX, React hooks and imports, `className`, bare state reads where a binding was meant, `...arr.map()` children, CDN or `dist/` imports (a second qrp core), `innerHTML`. With a project folder it also checks the stylesheet, the look CSS, installed qrp copies and whether the installed release exports what the code imports. |
| `compose_page` | From an intent ("analytics dashboard", "pricing page"): ordered sections, each with the best block (or c-* example) and alternates, the sections with nothing to fill them, and the matching template. With `items`, the install command and the `src/main.js` that mounts them. |
| `get_audit_checklist` | The done gate, with the `validate_usage` code that checks each item. |
| `get_agent_skill` | The Agent Skill: the core rules, a topic file, the version and the install commands, for agents with no local copy. |

`validate_usage` scans text; it is not a JavaScript parser. Props are checked on `Name({ … })` calls with an object literal, against the API of the qrp-shadcdn version the server's snapshot describes.

## shadcn's MCP server

shadcn's own server (`npx shadcn@latest mcp`) also works with the `@qrp` registry. It reads `registries` from `components.json`, so set up the project as in [Registry](/docs/registry/), then:

```sh
npx shadcn@latest mcp init --client claude   # or cursor, vscode, codex, opencode
```

Tested with shadcn 4.24.1 against a local build of the registry: `get_project_registries` lists `@qrp`; `list_items_in_registries` and `search_items_in_registries` list and search all 1643 items; `view_items_in_registries` shows an item with its files and dependencies; `get_item_examples_from_registries` returns an item's code (give it an exact name such as `c-kanban-1`: a broad word makes it fetch every matching item, which is slow); `get_add_command_for_items` returns `npx shadcn@latest add @qrp/…`, and that command installed the item. Both servers can be configured side by side.

shadcn's server knows the registry, not qrp-shadcdn: it has no component APIs beyond the item descriptions, no usage checks and no project checks. Use it for browsing and installing; use qrp-shadcdn's server to write correct code.

## What it reads and writes

The server writes nothing. It reads the files of the folder a tool names (`get_project_context`, `validate_usage` with `cwd` or `files`; the default is the folder the client started it in), and fetches registry JSON and thumbnails only from the URLs it was started with. The `install` command writes `.mcp.json` and `.claude/skills/qrp-shadcdn/` in the project, and the home folder only with `--global`.

## Before a release is on npm

Until `@nemanjan00/qrp-shadcdn-mcp` is published, run it from a checkout: `npm install` in `mcp/`, then `npm run snapshot` (builds `data/snapshot.json.gz` from the repository; a checkout with a built registry also works without it) and point the client at `node <checkout>/mcp/bin/qrp-shadcdn-mcp.js`. `node <checkout>/mcp/bin/qrp-shadcdn-mcp.js install --self` writes that command into `.mcp.json`.

The registry's examples import the per-primitive ReUI entries (`@nemanjan00/qrp-shadcdn/reui/<name>`) and the looks, which need qrp-shadcdn 0.5.0 or newer; the items, `get_install_command` and `get_project_context`'s fixes pin `@nemanjan00/qrp-shadcdn@^<the snapshot's version>` and qrp's peer range, and `get_project_context` warns when the installed release lacks the entries.
