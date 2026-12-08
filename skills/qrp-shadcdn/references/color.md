# Color

Semantic tokens carry meaning; raw palette carries identity. Check every color in light and dark.

## Tokens

Surfaces, text and borders use the theme tokens (`background`, `foreground`, `card`, `muted`, `muted-foreground`, `primary`, `accent`, `destructive`, `border`, `ring`, `sidebar-*`), so a theme change re-tints them. `@nemanjan00/qrp-shadcdn/theme.css` also defines ReUI's state tokens: `--success`, `--info`, `--warning` with their `-foreground`, `--destructive-foreground`, and `--invert` with `--invert-foreground`. They exist as soon as theme.css is imported, so `bg-success` and `text-warning-foreground` work; no extra install.

## Meaning vs identity

- Meaning (a state, emphasis, a surface, text) takes semantic tokens, through the Badge or Alert variant that already carries them.
- Identity (a chart series, a tag color, a team, an avatar) may use raw palette. Always pair it for dark: `text-violet-600 dark:text-violet-400`.
- **Incorrect:** `el("span", { class: "text-green-600" }, "Active")` (raw palette for a state). **Correct:** `Badge({ variant: "success-light" }, "Active")` with ReUI's `Badge` from `@nemanjan00/qrp-shadcdn/reui/badge`.

## State recipes

- State badge: ReUI's `Badge` (from `/reui/badge`) with `variant: "success-light"`, also `info-light`, `warning-light`, `destructive-light`, and `primary-light` for brand or pending. Neutral badge: `variant: "outline"`. The main entry's shadcn `Badge` has only `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`.
- Inline status text: `text-success-foreground dark:text-success`.
- Tinted surface: `border-success/15 bg-success/10 text-success-foreground dark:border-success/25 dark:bg-success/15 dark:text-success`.
- A message block: ReUI's `Alert({ variant: "success" })`, also `info`, `warning`, `destructive`, `invert`.
- Never `text-success` or `text-warning` as body text in light mode (under 3:1 on white), and never `text-<state>-foreground` on a solid `bg-<state>` fill.

## Dark mode

- The class strategy: theme.css declares `@custom-variant dark (&:is(.dark *));`, and `class="dark"` on `<html>` turns it on. Toggle it from state with an effect: `effect(() => document.documentElement.classList.toggle("dark", ui.dark))`.
- Tokens switch by themselves; raw palette needs its `dark:` pair.
- Check both themes before you hand back.

## Charts

Chart series use `--chart-1` to `--chart-5` (`ChartContainer({ config })` maps series to them). For a series whose identity must hold in both modes, use a palette var such as `var(--color-violet-500)`.
