# @nemanjan00/qrp-shadcdn-mcp

An [MCP](https://modelcontextprotocol.io) server and Agent Skill for
[qrp-shadcdn](https://qrp-shadcdn.onrender.com/) (shadcn/ui and ReUI on qrp,
without React). It gives a coding agent the `@qrp` registry and the component
APIs, composes pages from blocks, and checks the code it writes. Local, stdio,
no account, no quota.

```sh
npx @nemanjan00/qrp-shadcdn-mcp install --dry-run   # .mcp.json + .claude/skills/qrp-shadcdn
npx @nemanjan00/qrp-shadcdn-mcp install
claude mcp add qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp   # the server only
```

Every client and every tool: [docs/mcp.md](../docs/mcp.md). The skill:
[docs/agent-skills.md](../docs/agent-skills.md).

## Tools

`search`, `list_components`, `list_example_categories`, `get_component`,
`get_examples`, `get_example`, `list_block_groups`, `list_block_categories`,
`get_block`, `get_thumbnail`, `get_install_command`, `get_project_context`,
`validate_usage`, `get_audit_checklist`, `get_agent_skill`, `compose_page`;
prompts `build`, `add`, `fix`, `improve`. The set follows ReUI's MCP server
(mcp.reui.io) minus its icon and paid-block tools.

## Options

```
qrp-shadcdn-mcp [--registry <url|dir>] [--style <style>] [--offline] [--thumbnails <dir|url>]
qrp-shadcdn-mcp install [--dry-run] [--cwd <dir>] [--global] [--agents] [--no-skill] [--no-mcp]
                        [--skills-dir <dir>] [--registry <url|dir>] [--style <style>] [--self]
```

## How it works

| Module | Role |
| --- | --- |
| `src/snapshot` | builds the data: registry index + file contents (new-york), each component's exports, declarations and props from the `.d.ts` files, export lists per entry point, which components each example and block imports, the skill |
| `src/dts` | a small `.d.ts` reader: statements with JSDoc, interface members, props through `&`, `\|`, aliases, imports, generics and `Omit`/`Pick`, string-literal values |
| `src/data` | loads `data/snapshot.json.gz`, or builds it live in a checkout |
| `src/registry` | item sources per style: the snapshot, then `--registry` (URL or folder) |
| `src/catalog`, `src/search`, `src/taxonomy` | records, ranked search, ReUI's block groups |
| `src/tools` | the tool handlers; `src/server` registers them over stdio |
| `src/project`, `src/validate` | `get_project_context` and `validate_usage` |
| `src/compose`, `src/commands`, `src/thumbnails`, `src/skill`, `src/audit` | the other tools |
| `src/setup` | the `install` command |

## Development

In a qrp-shadcdn checkout:

```sh
npm install
npm run snapshot     # data/snapshot.json.gz from this tree (also run by prepack)
npm run thumbnails   # thumbnails/<name>.png from the harness captures (optional, not shipped)
npm test             # node --test: parser, tools, validation, project checks, installer, stdio
```

Without `data/`, the server builds the snapshot live from the checkout (it
needs `site/r/new-york`, from `npm run build:registry` at the root).
`npm run lint` at the repository root lints `mcp/` too.

## License

MIT. The Agent Skill's structure follows ReUI's (https://github.com/keenthemes/reui,
MIT, Copyright (c) 2025 Keenthemes Inc); see `skills/qrp-shadcdn/LICENSE`.
