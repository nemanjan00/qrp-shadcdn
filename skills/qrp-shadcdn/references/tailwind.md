# Tailwind setup

qrp-shadcdn's components carry shadcn's Tailwind v4 class strings. Tailwind generates CSS only for classes it finds in files it scans, and **it does not scan `node_modules`**. Without an `@source` for the package, every component renders unstyled. This is the most common setup bug; `get_project_context` and `validate_usage` with `cwd` check it.

## npm + a bundler (the normal case)

Vite + Tailwind v4 (`npm install -D tailwindcss @tailwindcss/vite`, `plugins: [tailwindcss()]` in vite.config.js). The stylesheet (here `src/style.css`, imported from `src/main.js`):

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "@nemanjan00/qrp-shadcdn/theme.css";

@source "../node_modules/@nemanjan00/qrp-shadcdn";
```

- `@source` is relative to the stylesheet: `src/style.css` → `../node_modules/...`. A stylesheet elsewhere needs its own relative path (`get_project_context` prints the right one).
- `tw-animate-css` (npm) gives overlays their enter and exit animations.
- `theme.css` holds shadcn's tokens plus ReUI's state tokens (`--success`, `--info`, `--warning`, `--invert`, `--destructive-foreground`) and the `dark` variant.
- `npx shadcn@latest add @qrp/qrp-setup` (or any `@qrp/` item) adds the `@import` lines and installs the packages, but no package-wide `@source`: ejected components live in `src/`. An example, block or template that imports the package adds `@source not "../node_modules/@nemanjan00/qrp-shadcdn";` and then one `@source` per package file it uses (and `styles/data/<look>.js` in a look), so the CSS holds only the classes in use. Lines are applied in order and a later one wins, so a package-wide `@source` of your own goes after them.
- A look adds `@import "@nemanjan00/qrp-shadcdn/styles/<look>.css";` and its font (see [styles.md](./styles.md)). The `@source` above already covers the look's class data.
- Your own files are found by Tailwind automatically; installed blocks and examples in `src/` need nothing extra.

## Prebuilt stylesheet (no Tailwind in the app)

`import "@nemanjan00/qrp-shadcdn/qrp-shadcdn.css";` (or a `<link>`) ships Tailwind's preflight, the tokens and exactly the utilities the components use. Your own markup then cannot use arbitrary Tailwind classes; write your own CSS for layout.

## CDN (prototypes only)

A single HTML file with an import map and the CDN bundle works for a throwaway prototype, with Tailwind's browser build plus `dist/tailwind-theme.js`. Do not ship an app this way, and never mix CDN imports into an npm app (a second qrp core; see [qrp.md](./qrp.md)).

## Checks

- Unstyled components: the `@source` is missing or points at the wrong folder (relative to the stylesheet), or the stylesheet is not imported by the entry module.
- No animation on dialogs and menus: `tw-animate-css` is missing.
- Wrong colors in dark mode: `class="dark"` is not on `<html>`, or the app redefines tokens only in `:root`.
- A look's font does not load: the `@fontsource-variable/<font>` package is not installed and imported.
