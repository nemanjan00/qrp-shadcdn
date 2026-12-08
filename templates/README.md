# Templates

Full pages built from qrp-shadcdn's blocks, each a runnable Vite + qrp
project. Not part of the npm package.

| Template | What it is |
|---|---|
| `saas-dashboard` | Collapsible sidebar app shell: onboarding checklist, KPI cards, traffic analytics, account management grid, AI usage, settings. |
| `admin-crud` | Administration console: users and roles, invites, a record sheet, editable task and price grids, a type-to-confirm danger zone. |
| `marketing-landing` | Product landing page: header, hero, steps, before/after, pricing, reviews, FAQ, call to action, footer. |
| `auth-flow` | Sign in, sign up, password reset, one-time-code verification (hash routes), then a welcome tour. |
| `settings` | Settings area: profile, workspace, appearance, notifications and hours, billing and API limits, team roles. |
| `ai-chat` | Chat app: conversation history, model picker, streaming assistant, usage-and-limits sheet. |

Each folder has `template.json` (name, title, description, screenshot,
categories — read by the manifest and the docs site) and `screenshot.png`
(1280×900, light; written by the check below).

## Running one

Inside this repository, all templates share one npm workspace:

```sh
cd templates && npm install
npm run dev -w marketing-landing     # or: cd marketing-landing && npx vite
```

In the repository a template runs on the repo's own source: its
`vite.config.js` aliases `@nemanjan00/qrp-shadcdn` (and `/reui`, `/reui/<name>`,
`/theme.css`) to the source files and `@blocks/` to `/blocks`, and dedupes
`@nemanjan00/qrp` so there is one reactive core. Outside it (a downloaded
zip) the same config resolves the published package and `src/blocks/`.

## Checking and packing

```sh
cd tools/shadcn-blocks
npm run templates -- check [name…]           # vite build, render at 390px and 1280px, light and dark;
                                            # fail on console errors or sideways scroll; write screenshot.png
npm run templates -- pack --out <dir> [name…]   # <dir>/<name>.zip, default templates/.dist/
```

`pack` copies the template without `node_modules`/`dist`, vendors the blocks
it imports (and `lib/lucide.js`) into `src/blocks/`, and zips it. The zip's
`package.json` depends on the published `@nemanjan00/qrp-shadcdn` and
`@nemanjan00/qrp`: both packers (this one and the site's,
`tools/registry/src/templates`) rewrite those two ranges to the repository's
own, `^<package.json version>` and its qrp peer range, so a download asks for
the release its blocks were written against whatever the folder's
package.json says.

## Why a zip and not a registry item

The shadcn CLI installs registry items into an existing project
(`npx shadcn add`) and creates projects only from its own built-in
templates (`npx shadcn init --template next|vite|…`); there is no registry
item kind for a whole project. So a template is a downloadable zip, and the
manifest lists it as a `registry:item` with `meta.kind: "template"`, its
blocks as `registryDependencies` (so `npx shadcn add` of the item pulls in
every block it uses), `meta.screenshot` and `meta.download` (the zip's path
on the docs site, where the site build puts `pack --out site/templates`).
