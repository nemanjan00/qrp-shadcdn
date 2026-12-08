# Styles: looks, themes, radius and density

## Read your look

qrp-shadcdn's default is shadcn's **new-york** (v4). <!-- stats:extra-looks-Word -->Eight<!-- /stats --> more looks restyle every component and ReUI primitive: **vega, nova, maia, lyra, mira, luma, sera, rhea** (the presets of shadcn create and ReUI). A look is two files and one import:

```js
// once, before anything renders (main.js)
import "@nemanjan00/qrp-shadcdn/styles/nova.js";
```

```css
@import "@nemanjan00/qrp-shadcdn/styles/nova.css";   /* tokens, font, radius scale */
@import "@fontsource-variable/geist";                 /* the look's font, from npm */
```

Where to find the app's look: the `styles/<look>.js` import in the entry module, the `styles/<look>.css` import in the stylesheet, and components.json `style` (`radix-nova` or `base-nova`; both are the same look here, since qrp replaces the React primitive library). `get_project_context` reports all three and flags a mismatch. Ejected components (`components/ui/*.js`) have the look they were installed in written into their class strings; importing a look does not restyle them.

Fonts: vega, mira, luma and rhea use Inter; nova Geist; maia Figtree; lyra JetBrains Mono; sera Noto Sans with Playfair Display headings.

## The style ladder

| Look | Button `sm` / default / `lg` | Button radius | Card radius, shadow | Button text |
| --- | --- | --- | --- | --- |
| new-york | `h-8` / `h-9` / `h-10` | `rounded-md` | `rounded-xl`, `shadow-sm` | `text-sm` |
| vega | `h-8` / `h-9` / `h-10` | `rounded-md` | `rounded-xl`, `shadow-xs` | `text-sm` |
| nova | `h-7` / `h-8` / `h-9` | `rounded-lg` | `rounded-xl` | `text-sm` |
| maia | `h-8` / `h-9` / `h-10` | `rounded-4xl` | `rounded-2xl` | `text-sm` |
| lyra | `h-7` / `h-8` / `h-9` | `rounded-none` | `rounded-none` | `text-xs` |
| mira | `h-6` / `h-7` / `h-8` | `rounded-md` | `rounded-lg` | `text-xs/relaxed` |
| luma | `h-8` / `h-9` / `h-10` | `rounded-4xl` | `rounded-4xl`, `shadow-md` | `text-sm` |
| sera | `h-9` / `h-10` / `h-11` | `rounded-none` | square, `shadow-sm` | `text-xs`, uppercase |
| rhea | `h-7` / `h-8` / `h-9` | `rounded-2xl` | `rounded-[min(var(--radius-4xl),24px)]`, `shadow-sm` | `text-sm` |

(The look rows follow ReUI's style ladder; the look data in `styles/data/` is the source of truth.)

## What the look owns

- Never set what the look owns on its parts: radius (except `rounded-full`), height, horizontal padding, shadow, ring or font size. Pick `size` and `variant` instead. A `class` you pass still wins (the look replaces the defaults slot by slot), which is exactly why overriding it drifts from the look.
- A panel is a `Card` or a ReUI `Frame`, never a div with `rounded-*`, `border` and `bg-card`; set density with `Frame({ spacing: "sm" })` (shadcn's `Card` here has no `size`).
- A bespoke element beside a control (a chip, a custom trigger) takes its height and radius from that control's row above.
- `class` is for layout (placement, width, gap): `size-*` when width equals height, `cn()` for conditional classes (or a thunk `class: () => …`), a scale step before an arbitrary value (`w-60`, not `w-[240px]`), no inline `style` for color or spacing.
- Change the theme through the CSS variables in `:root` and `.dark` (`--radius`, `--primary`, …; any theme from ui.shadcn.com/themes pastes in), or switch the look everywhere it is named. Never edit generated files in `styles/`.
- Dark mode: `class="dark"` on `<html>`.

## Components with no per-look values

`EventCalendar`, `Gantt`, `IconStack`, `Kanban`, `Rating`, `Scrollspy`, `Sortable` and `Timeline` render the same in every look. Their look comes from the theme tokens and the parts you put inside them (a `Card` in a kanban column follows the look).
