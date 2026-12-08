# tools/registry: the shadcn registry build

Builds the registry the site serves at `/r/{style}/{name}.json`. To install
from it, see [docs/registry.md](../../docs/registry.md).

```sh
node bin/build-registry.js                         # site/r/…, site/registry.json, site/templates/*.zip
node bin/build-registry.js --out /tmp/reg          # elsewhere (serve it, point components.json at it)
node bin/build-registry.js --looks new-york,base-nova
npm run build:site                                 # the demo site, then this
node tools/registry/bin/example-meta.js            # refresh data/examples.json from tools/reui-port's snapshot
```

The build needs only the root `npm ci`, so render.com's build runs it. It does
not need the tools' own `node_modules`. It takes about 15 s.

## Pipeline

| Module | Does |
|---|---|
| `src/catalog` | Gathers every item spec and its source files and install targets: `qrp-setup`, the helpers in `utils/` and `icons/`, the components in `components/`, the primitives in `reui/`, the icon helpers, the examples in `tools/reui-port/ported/examples/`, and the blocks and templates in `blocks/manifest.json`. Example titles come from `data/examples.json`. Each item except the libs depends on `qrp-setup`. |
| `src/resolve` | Reads each file, drops `// @generated` lines, and rewrites relative imports to the installed layout. An import of a file another item owns becomes a `registryDependency`; any other file is pulled into the item. It computes npm `dependencies`, including the optional peers that the used exports reach and the peers each imported entry links statically: only its own for a per-primitive `/reui/<name>`, every one for the aggregate `/reui`. |
| `src/sources` | The package files an item's imports of `@nemanjan00/qrp-shadcdn` reach (each imported name's module and its relative imports, a per-primitive entry, a look's `styles/data/<look>.js`). The item's `css` scans them: `@source not "<package>"`, then one `@source` per file, so the app's CSS holds only the classes it uses. `qrp-setup` scans nothing. |
| `src/entries` | The package's per-primitive ReUI entries (from package.json `exports`): export name → entry, the optional peers each reaches, and the rewrite of aggregate `/reui` imports into per-primitive ones (used by the converter and the docs). |
| `src/looks` | Writes a look's classes into the source with the styles data (`tools/styles`). It rewrites cvas, `part()` / `contentPart()` slots, `data-slot` objects (also merged through `Object.assign`), `menuParts()` keys, consts and `[…].join(" ")`, and the exact default strings found anywhere. Usage files get the look's runtime import. |
| `src/emit` | Writes `r/<style>/<name>.json` (registry-item schema), each style's `registry.json`, and the root `registry.json`. `new-york-v4` and `base-<look>` are links to `new-york` and `radix-<look>`. |
| `src/templates`, `src/zip` | Packs each template's download (`templates/<name>.zip`) with no `zip` binary needed. |
| `src/build` | Runs the whole pipeline. Both bin scripts call it. |

The install layout is fixed, so relative imports between items always resolve.
It is listed at the top of `src/catalog/index.js`.

## Checking a build

- `npm test` runs `test/registry.test.js`, which covers inlining, resolution,
  dependencies and the fallback installer.
- To validate every file against shadcn's schemas, use any project that has
  `shadcn` installed: `import { registryItemSchema, registrySchema } from "shadcn/schema"`
  and `safeParse` each JSON. All of them passed when this README was written.
- End to end: follow docs/registry.md in a fresh Vite app pointed at a served
  `--out` folder, then `vite build`.
