# tools/docs: the docs site

Builds the docs site at <https://qrp-shadcdn.onrender.com/docs/> into `site/`,
next to the demo page (which stays the home page) and the shadcn registry.
Its layout follows reui.io's (MIT): Components, Patterns, Blocks, Templates
and Docs, with preview/code tabs, a look switcher, ⌘K search, a theme toggle,
and a markdown twin of every page. The pages are static HTML; a small script
(`client/docs`) wires up the parts that move. Branding and copy are
qrp-shadcdn's own; the footer and `/docs/credits/` credit ReUI and shadcn/ui.

```sh
npm run build:site   # demo + registry + docs (what render.com runs)
npm run build:docs   # docs only, into an existing site/ build
npm run build:docs -- --out /tmp/site
```

## What it builds

| Path | What |
| :-- | :-- |
| `/docs/`, `/docs/<page>/` | `docs/introduction.md`, `get-started.md`, `styling.md`, `registry.md`, `mcp.md`, `llms.md`, `credits.md`, `CHANGELOG.md` |
| `/docs/components/<name>/` | one page per component and ReUI primitive: preview, install, usage (the file's header comment), every example live, API reference (from `index.d.ts` / `reui/<name>.d.ts`) |
| `/components/` | every component, as cards with a live thumbnail |
| `/patterns/`, `/patterns/<family>/`, `/patterns/<family>/<c-name>/` | the 1265 ported ReUI examples by category, and one page each |
| `/blocks/`, `/blocks/<group>/<category>/`, `…/<name>/` | every block of `blocks/manifest.json`, grouped like ReUI's catalog |
| `/templates/`, `/templates/<name>/`, `/templates/<name>/demo/` | screenshot, live demo, download, install |
| `<url>.md` | the markdown twin of every page |
| `/llms.txt`, `/llms-full.txt` | the site map with install rules; every item, one line each |
| `/search.json`, `/sitemap.xml`, `/robots.txt`, `/404.html` | |
| `/preview/?name=<item>&look=<look>&theme=dark&h=<px>` | the frame every preview renders in |
| `/assets/` | page CSS/JS, one Tailwind build and one font sheet per look, the preview runtime with every example, block and demo as a lazy chunk |

Previews run in iframes so a look (tokens, fonts, `styles/<look>.js`) applies
to the frame only. The Code tab fetches `/r/<style>/<name>.json`, so the
source shown is what `npx shadcn add @qrp/<name>` installs in that look.

## Layout

```
src/content   the site model: registry catalog, header comments, d.ts, demos, docs/*.md
src/api       d.ts → exports, props tables, declarations
src/markdown  the markdown renderer (front matter, headings, code, lists, tables)
src/pages     every page: HTML body + markdown twin + search entry
src/layout    the shell: head, header, sidebars, table of contents, footer
src/widgets   previews, install commands, look switcher, cards, icons (sprite)
src/assets    Tailwind and esbuild builds (code splitting, one qrp core)
src/llms      llms.txt, llms-full.txt, sitemap, robots
src/build     writes it all
client/       browser code: docs (page wiring), preview (frame runtime), search, code, prefs, highlight
css/site.css  the page stylesheet
public/       files the ported blocks load from the site root (/avatars, /placeholder.svg)
```

## Adding things

New components, ReUI primitives, examples, blocks and templates appear
automatically: they come from the registry catalog (`tools/registry`) and the
blocks manifest. A docs page is a markdown file plus a line in `DOC_PAGES`
(`src/content`). `docs/mcp.md` belongs to the MCP work; until it exists the
MCP page shows a placeholder. Write descriptions for new stock components in
`src/content/descriptions.js`.

Check a build in a browser: serve `site/` (`python3 -m http.server -d site`)
and open `/docs/`, a component, a pattern family, a block category and a
template; previews must load with no console errors.
