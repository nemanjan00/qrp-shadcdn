# The @qrp registry and the CLI

qrp-shadcdn's site is a shadcn registry, laid out like ReUI's:

```
https://qrp-shadcdn.onrender.com/r/{style}/{name}.json      one item, file contents inlined
https://qrp-shadcdn.onrender.com/r/{style}/registry.json    that style's index
```

`{style}` is `new-york` (also served as `new-york-v4`) or `radix-<look>` / `base-<look>` for vega, nova, maia, lyra, mira, luma, sera and rhea (`radix-` and `base-` serve the same files).

## What is in it

| Items | Name | Lands in |
| --- | --- | --- |
| ReUI's examples | `c-<family>-<n>` (1265) | `components/examples/<name>.js` |
| Stock components, ejected | `button`, `dialog`, … (70) | `components/ui/<name>.js` |
| ReUI primitives, ejected | `data-grid`, `filters`, …, `reui-alert`, `reui-badge` (27) | `components/reui/<name>.js` |
| Blocks | qrp-shadcdn's 132 (`pricing-01`…) and shadcn's 129 (`dashboard-01`, `sidebar-07`, `login-03`, `chart-area-interactive`, `calendar-12`…) | `blocks/…` |
| Templates | `template-saas-dashboard`, `-admin-crud`, `-marketing-landing`, `-auth-flow`, `-settings`, `-ai-chat` | `templates/<name>/main.js` + its blocks; the runnable Vite project is `templates/<name>.zip` |
| Helpers | `qrp-utils`, `lucide-icon`, … | `lib/…` |
| Setup | `qrp-setup` | packages + stylesheet lines; every item depends on it |

Examples, blocks and templates import the npm packages; an eject item is the component's own source for you to own and edit.

## With the shadcn CLI

The shadcn CLI installs into a plain Vite + Tailwind v4 JavaScript project (no React, no TypeScript). It needs two files, written by hand:

`components.json`:

```json
{
	"$schema": "https://ui.shadcn.com/schema.json",
	"style": "new-york",
	"rsc": false,
	"tsx": false,
	"tailwind": { "config": "", "css": "src/style.css", "baseColor": "neutral", "cssVariables": true, "prefix": "" },
	"aliases": { "components": "@/components", "utils": "@/lib/utils", "ui": "@/components/ui", "lib": "@/lib", "hooks": "@/hooks" },
	"registries": { "@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json" }
}
```

`jsconfig.json` (without it: "Failed to load jsconfig.json"):

```json
{ "compilerOptions": { "baseUrl": ".", "paths": { "@/*": ["./src/*"] } } }
```

Then, from the project root:

```bash
npx shadcn@latest add @qrp/qrp-setup --yes
npx shadcn@latest add @qrp/c-data-grid-1 @qrp/pricing-01 --yes
```

- Always `--yes`. Do not pass `--overwrite` unless the user wants a file replaced; `--dry-run` previews.
- `style` picks the look; changing it means reinstalling ejected components (ask the user first).
- `<name>` exactly as a tool returned it. `get_install_command` validates names.
- `get_project_context` returns a components.json for the project when it has none.

## Without the shadcn CLI

```bash
npx @nemanjan00/qrp-shadcdn add c-badge-1 button template-settings --style base-lyra
npx @nemanjan00/qrp-shadcdn list stepper
```

Same registry, same targets; needs no components.json or jsconfig. Flags: `--style`, `--registry <url with {style} and {name}>`, `--css`, `--cwd`, `--overwrite`, `--no-install`.

## The shadcn MCP server

shadcn's own MCP server (`npx shadcn@latest mcp`) also browses and installs `@qrp` items once components.json has the `registries` entry. It has no qrp-specific knowledge (APIs, validation); the qrp-shadcdn MCP adds that.

## Limits

- Examples import the per-primitive entries (`@nemanjan00/qrp-shadcdn/reui/<name>`) and `styles/<look>.js`, which need qrp-shadcdn 0.5.0 or newer. Items pin it (`@nemanjan00/qrp-shadcdn@^0.5.0`, `@nemanjan00/qrp@^0.16.0`), but the package's own installer keeps a version package.json already lists: update an older one.
- An item lists only the optional peers its primitives use as dependencies (a Rating example: none; a Data Grid one: `@tanstack/*`).
- An ejected component is a separate copy: examples and blocks keep importing the package's `Button`, not your `components/ui/button.js`.
