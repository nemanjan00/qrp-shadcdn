# The qrp registry: shadcn CLI installs, without React

qrp-shadcdn's site is a [shadcn registry](https://ui.shadcn.com/docs/registry),
laid out the way ReUI's is (`https://reui.io/r/{style}/{name}.json`):

```
https://qrp-shadcdn.onrender.com/r/{style}/{name}.json      one item, file contents inlined
https://qrp-shadcdn.onrender.com/r/{style}/registry.json    that style's index
https://qrp-shadcdn.onrender.com/registry.json              the default style's index
https://qrp-shadcdn.onrender.com/templates/{name}.zip       a template as a whole Vite project
```

Every file validates against shadcn's `registry-item.json` and `registry.json`
schemas. `bin/build-registry.js` builds it, and `npm run build:site` runs it.

## What is in it

| Items | Type | Count | Lands in |
|---|---|---|---|
| ReUI examples `c-<family>-<n>` | `registry:block` | 1265 | `components/examples/<name>.js` |
| Stock components, ejected (`button`, `dialog`, …) | `registry:ui` | 69 | `components/ui/<name>.js` |
| ReUI primitives, ejected (`data-grid`, `filters`, …; `reui-alert`, `reui-badge`) | `registry:ui` | 27 | `components/reui/<name>.js` (+ `<name>.<part>.js`) |
| Helpers the ejected sources import (`qrp-utils`, `qrp-menu`, `qrp-icons`, …) | `registry:lib` | 10 | `lib/qrp-shadcdn/…` |
| Icon helpers (`lucide-icon`, `tabler-icon`, `remixicon-icon`) | `registry:lib` | 3 | `lib/<icons>.js` |
| Blocks: qrp-shadcdn's own 132 and shadcn's 129 | `registry:block` | 261 | `blocks/…` |
| Templates `template-<name>` | `registry:item` | 6 | `templates/<name>/main.js` (+ its blocks) |
| `qrp-setup` | `registry:item` | 1 | the packages and your stylesheet's lines |

Examples, blocks and templates import the npm packages
(`@nemanjan00/qrp`, `@nemanjan00/qrp-shadcdn`, a ReUI primitive's own entry
such as `@nemanjan00/qrp-shadcdn/reui/data-grid`, `lucide`). An item lists the
npm packages it needs in `dependencies`, and the CLI installs them. These
include only the optional peers the primitives it imports use, such as
`@tanstack/table-core` for a Data Grid example or `date-fns` for a Gantt one. An **eject** item is the component's own
source: its imports point to the ejected helpers (`registryDependencies`)
instead of the package, so you own and edit it like a shadcn component.

An item installs only what it imports. `form` brings Input, Textarea and Label
(`registerTextInputs()` registers the first two for qrp's `form()` and
`FormField({ type })`); each other control exports its own qrp forms adapter
(`switchInput`, `selectInput`, `checkboxInput`, …) and comes when you add that
control. `form-inputs` is the opt-in that adds every control and
`registerShadcnInputs()`, which registers them all. The npm package exports
both functions, as before.

`categories` holds the item's group: `example` plus the family for examples,
`ui`/`reui` plus `eject` for components, and the block category for blocks.
`meta` holds the source, the license (MIT: ReUI's notice, shadcn's notice or
qrp-shadcdn's), the upstream URL and, for examples, ReUI's gallery label and
order.

## Styles

| `{style}` | Look |
|---|---|
| `new-york`, `new-york-v4` | qrp-shadcdn's default (shadcn new-york v4) |
| `radix-<look>`, `base-<look>` | one of vega, nova, maia, lyra, mira, luma, sera, rhea |

`radix-<look>` and `base-<look>` serve the same files. Upstream the two names
differ only in the React primitive library, and qrp-shadcdn replaces that
library. ReUI's default, `base-nova`, works as it is.

In a look:

- **Ejected sources have that look's classes written into them**, using the
  styles data (`tools/styles`). This rewrites each `variants()` cva the look
  changes, each `part(…)` and `data-slot` class string, class strings kept in
  a `const` or a `[…].join(" ")`, and the menu families' `menuParts()` keys. A
  string that carries a slot's default classes plus classes of its own keeps
  its own. The build reports coverage: 80–88% of the slots and cvas a look
  changes (see "Limits").
- **Examples, blocks and templates** get `import "@nemanjan00/qrp-shadcdn/styles/<look>.js";`
  as their first line. That import restyles the package's components at
  runtime. They also get ReUI's own per-look string swaps.
- **`qrp-setup`** adds the look's stylesheet and font, for example
  `@import "@nemanjan00/qrp-shadcdn/styles/nova.css"` and `@fontsource-variable/geist`.
- An item whose files import the look's module also scans that look's class
  data: `@source "../node_modules/@nemanjan00/qrp-shadcdn/styles/data/nova.js"`.

## With the shadcn CLI

The shadcn CLI (`npx shadcn@latest`, tested with 4.24) installs from this
registry into a plain Vite + Tailwind v4 project. It needs no React and no
TypeScript. It does have these requirements:

1. **`components.json` must exist.** Write it by hand. Several fields are
   required by its schema but unused here, because every qrp item gives each
   file an explicit `target`:

   ```json
   {
   	"$schema": "https://ui.shadcn.com/schema.json",
   	"style": "new-york",
   	"rsc": false,
   	"tsx": false,
   	"tailwind": {
   		"config": "",
   		"css": "src/style.css",
   		"baseColor": "neutral",
   		"cssVariables": true,
   		"prefix": ""
   	},
   	"aliases": {
   		"components": "@/components",
   		"utils": "@/lib/utils",
   		"ui": "@/components/ui",
   		"lib": "@/lib",
   		"hooks": "@/hooks"
   	},
   	"registries": {
   		"@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json"
   	}
   }
   ```

   - `style` is `new-york`, `radix-<look>` or `base-<look>`.
   - `tsx: false` and `rsc: false` are required. The `.js` files are written
     byte for byte; the CLI's TypeScript-to-JS step only touches `.ts` and
     `.tsx`.
   - `tailwind.css` is the stylesheet that `qrp-setup` adds its lines to.
     `tailwind.config` is `""` on Tailwind v4.
   - `aliases.components` and `aliases.utils` are required by the schema,
     and the CLI resolves them (step 2).
   - `registries["@qrp"]` maps the namespace that items use for each other
     (`"registryDependencies": ["@qrp/qrp-utils"]`) to this registry.
2. **A `jsconfig.json` (or `tsconfig.json`) must exist.** The CLI resolves the
   aliases through it. Without one, it stops with *"Failed to load
   jsconfig.json. Couldn't find tsconfig.json"*:

   ```json
   {
   	"compilerOptions": {
   		"baseUrl": ".",
   		"paths": { "@/*": ["./src/*"] }
   	}
   }
   ```

   Nothing imports through `@/`, so Vite needs no alias.
3. **Tailwind v4 is detected from `package.json`.** The CLI then requests
   style `new-york` as `new-york-v4`. The registry serves both names.
4. **Files land at their `target`, under `src/` when the project has a `src/`
   folder** (shadcn's rule). An existing file is kept unless you pass
   `--overwrite`.
5. **Packages already in `package.json` are not reinstalled.** The rest are
   installed with the project's package manager.

Then:

```sh
npm create vite@latest my-app -- --template vanilla && cd my-app
npm install -D tailwindcss @tailwindcss/vite
# vite.config.js: plugins: [tailwindcss()]; src/style.css: @import "tailwindcss";
# add components.json and jsconfig.json (above)
npx shadcn@latest add @qrp/qrp-setup          # packages + theme in src/style.css
npx shadcn@latest add @qrp/c-data-grid-1 @qrp/pricing-01 @qrp/button
```

```js
// src/main.js
import { el, mount } from "@nemanjan00/qrp";
import "./style.css";
import DataGrid from "./components/examples/c-data-grid-1.js";
import Pricing from "./blocks/pricing-01.js";
import { Button } from "./components/ui/button.js";

mount(document.getElementById("app"), () => el("main", { class: "flex flex-col gap-8 p-8" },
	Button({ variant: "outline" }, "Mine to edit"), DataGrid(), Pricing()));
```

Every item depends on `qrp-setup`, so the first `add` sets it up even when
you skip the explicit step. Running it again is a no-op. It adds:

```css
@import "tw-animate-css";
@import "@nemanjan00/qrp-shadcdn/theme.css";
@import "@nemanjan00/qrp-shadcdn/styles/nova.css";   /* a look only */
@import "@fontsource-variable/geist";                 /* a look only */
```

Tailwind finds the installed files in your project by itself, so ejected
components need nothing more. An example, block or template that imports the
package adds an `@source` line for each package file it uses (the module of
each name it imports and the modules those import), after one line that keeps
Tailwind out of the rest of the package. `c-card-3` adds:

```css
@source not "../node_modules/@nemanjan00/qrp-shadcdn";
@source "../node_modules/@nemanjan00/qrp-shadcdn/components/button.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/components/card.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils/index.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils/merge.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils/style-hook.js";
```

So the stylesheet holds the classes of what you use: a Button and a Form
build to about 6 KB of CSS (gzip), where scanning the whole package gives
63 KB. The `not` line is needed because Tailwind 4, with automatic source
detection on, scans the whole folder of a file an `@source` names inside
`node_modules`. Tailwind applies `@source` lines in order and a later one
wins, so each file listed after the `not` is still scanned. If you also
import other components from the package yourself, put your own
`@source "../node_modules/@nemanjan00/qrp-shadcdn";` after these lines, not
before (before them, the `not` cancels it). When you repoint an item's
imports at your own copies, delete its lines.

The `@source` paths are relative to the stylesheet. They are right for
`src/style.css`; correct them if your stylesheet lives elsewhere.

To use a look in components.json: `"style": "base-nova"` (or
`"radix-nova"`).

To point at a local or mirrored build: `node bin/build-registry.js --out
/tmp/reg`, serve that folder, and set `registries["@qrp"]` to
`http://127.0.0.1:<port>/r/{style}/{name}.json`. `--looks
new-york,base-nova` builds only those styles.

`npx shadcn@latest add https://qrp-shadcdn.onrender.com/r/new-york/c-badge-1.json`
also works. The item's `@qrp/…` dependencies still need the `registries`
entry.

## Without the shadcn CLI: `npx @nemanjan00/qrp-shadcdn add`

The package ships a small installer that reads the same registry. Use it when
the shadcn CLI will not run in your project, for example with no
`jsconfig.json` or `tsconfig.json` and no wish to add one, or with no
`components.json`. Use it also to skip the shadcn CLI's download:

```sh
npx @nemanjan00/qrp-shadcdn add c-badge-1 button template-settings --style base-lyra
npx @nemanjan00/qrp-shadcdn list stepper            # search the index
npx @nemanjan00/qrp-shadcdn create settings my-app  # a new app from a template
npx @nemanjan00/qrp-shadcdn templates               # the templates create knows
```

It follows `registryDependencies` and writes each file at its target (under
`src/` when it exists, the same as shadcn). It adds the `@import` and
`@source` lines the stylesheet lacks: `--css`, then components.json's
`tailwind.css`, then the first of `src/style.css`, `src/index.css`, … that
exists. It installs the missing npm packages with the package manager your
lockfile names (`--no-install` prints them instead). It reads `style` and
`registries["@qrp"]` from components.json when one exists. The flags:
`--style`, `--registry <url with {style} and {name}>`, `--css`, `--cwd`,
`--overwrite`, `--no-install`. `create` downloads the template's zip from
beside the registry (`/templates/<name>.zip`, or `--templates <url or path
with {name}>`), refuses a folder that has files unless you pass
`--overwrite`, and names the package after the folder.

## Ejected vs imported

An ejected component is a separate copy. Examples and blocks still import the
package's `Button`, not your `components/ui/button.js`; change their import to
use yours. Ejected helpers carry their own `style-hook.js`, so importing
`styles/<look>.js` does not restyle an ejected component. Its look is the one
written into its source by the style you installed it from.

## Limits

- **Items pin the release they were built from.** Every item depends on
  `@nemanjan00/qrp-shadcdn@^<the version built>` and `@nemanjan00/qrp@<its
  qrp peer range>` (0.5.0 and `^0.16.0` today), read from package.json when
  the registry is built, so an install never resolves an older release that
  lacks the per-primitive entries (`@nemanjan00/qrp-shadcdn/reui/<name>`) or
  the looks (`styles/<look>.js`) the items import. A template download's
  package.json depends on the same ranges. The package's own installer
  (`npx @nemanjan00/qrp-shadcdn add`) leaves a dependency your package.json
  already lists alone: an app on 0.4.2 updates it first
  (`npm install @nemanjan00/qrp-shadcdn@latest`).
- **Import ReUI primitives from their own entry.** The items do
  (`@nemanjan00/qrp-shadcdn/reui/rating`), so a Rating example installs no
  optional peer. The aggregate `@nemanjan00/qrp-shadcdn/reui` still works,
  but anything imported from it needs all of its optional peers (`date-fns`,
  `@date-fns/tz`, `@tanstack/table-core`, `@tanstack/virtual-core`,
  `libphonenumber-js`): a bundler links every module the entry re-exports
  before it tree-shakes, and Vite fails the build on a missing named export.
- **Look inlining covers 80–88% of the slots and cvas a look changes.** The
  build prints the figure per look. The rest stay new-york in ejected
  sources:
  - The four modal overlays share one string in `components/dialog.js`, and
    the looks give them different classes.
  - `@Calendar`, `@PaginationNext` and `@PaginationPrevious` have no data-slot.
  - A few ReUI parts (`cascader-content`, the `color-picker` thumbs, the
    `time-picker` columns, …) are written differently from radix-vega's
    strings.
  - Cvas that exist only upstream (`codeBlockVariants`, ReUI's
    `inputVariants`).

  Examples and blocks are not affected, because they restyle at runtime.
  Ejected sources are sometimes closer to the look than the runtime: the
  ejected DateSelector's Calendar day buttons and ghost buttons get nova's
  classes, but the package's keep new-york's under `styles/nova.js`.
- **Templates are not projects.** The shadcn CLI has no item type for a whole
  project. `template-<name>` installs the template's `main.js` and its blocks
  into an existing app. The runnable Vite project (vite.config.js,
  index.html, package.json) is `templates/<name>.zip` (`meta.download`);
  `npx @nemanjan00/qrp-shadcdn create <name> [dir]` unpacks it into a new
  folder (see the [Tutorial](/docs/tutorial/)).
- **The registry is large on disk.** It is about 9 MB per style folder and 18
  folders, because `base-*` and `new-york-v4` are copies (hard links where
  the disk allows). A static host stores each copy separately.
- **`meta.style` inside an item is the `radix-` name**, also when served
  under `base-`, because the item files are shared. Each folder's
  `registry.json` names its own style.
- The MCP server and Agent Skill that read this registry are in `mcp/`
  and `skills/qrp-shadcdn/`; see docs/mcp.md. shadcn's own MCP server
  (`npx shadcn@latest mcp`) also browses and installs `@qrp` items.
