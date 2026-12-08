# Layout: house defaults, hierarchy, spacing, surfaces and states

## Point of view

Pick a register before you compose (calm, operational, premium, editorial, dense) and let layout, spacing and surfaces reinforce it. One or two memorable decisions and restraint everywhere else beats ten generic ones.

**The bar:** would a product team keep this instead of replacing it? Does it still hold with real content? If not, reuse the shipped design harder, then run the [quality.md](./quality.md) gates.

## House defaults

- **Spacing ladder**: `gap-1` to `gap-2` in a row, `gap-3` to `gap-4` between groups, `gap-6` to `gap-8` between sections, `gap-0.5` title to description. Skip a level if you like; never invert them.
- **Panel title**: no size class on `CardTitle` or ReUI's `FrameTitle`; the look sizes them.
- **Meta text**: `text-xs`, never smaller (except inside illustrative mini-UI).
- **Frame spacing**: `spacing: "default"`; `"sm"` in a sheet, dialog, popover or a dense grid panel.
- **Leading row icon**: `size-4`. **Icon inside a control** (`Button`, `DropdownMenuItem`, `SelectItem`, `CommandItem`, `ToggleGroupItem`…): no size class; the control sizes it.
- **Badge**: leave `size` off. Neutral label: `variant: "outline"`. State: a ReUI `*-light` variant, 1 per row.
- **Slot padding**: the part's own inset; never a padding class on `CardHeader`, `CardContent`, `CardFooter`, `DialogContent`, `SheetContent`, `PopoverContent`, `DropdownMenuContent`, `TabsContent` or `AccordionContent`.
- **Inline separator**: `el("span", { "aria-hidden": "true", class: "size-1 shrink-0 rounded-full bg-muted-foreground/40" })`, not a typed `·`.
- **Current list item**: `bg-muted` (`dark:bg-muted/50`) plus `aria-current`, never a dot or a check mark.

## Hierarchy

- 1 focal point per card or panel: the dominant metric or task, then its label, then detail. Borders, separators and surfaces make 2 to 3 bands, never equal weight everywhere.

## Spacing and copy

- Siblings take the parent's `gap-*`, never their own margins.
- Titles 1 to 3 words, a description 1 clause, labels and buttons 1 to 2 words, a toast title 4 words at most. Copy that wraps at desktop width is over budget: cut it, never shrink the type.

## Surfaces

- ReUI's `Frame` for data and operational surfaces (tables, lists, tool panels); `Card` for bounded sections and marketing.
- 1 container family per screen. With a KPI row and a table: Frame panels for both, or Cards for the KPIs and a Frame for the table; never a Card inside a Frame or a Frame inside a Card.
- A `DataGrid` inside a Frame: `FramePanel({ class: "p-0" })` is the one padding exception.

## Type and buttons

- A KPI value is `text-2xl font-semibold tracking-tight tabular-nums`; numbers in tables `tabular-nums`.
- `size: "sm"` on dense surfaces, `variant: "outline"` for secondary actions, `"ghost"` for row actions; 1 primary per region.
- A toolbar separator is `Separator({ orientation: "vertical", class: "my-auto h-4" })`.

## States and responsive

- Empty: `Empty` with a short message plus the primary action. Loading: a `Skeleton` in the real layout, never a centered spinner. Error: inline with a Retry `Button`.
- Switch between them with `when(() => s.status, (status) => …)` keyed on a string (`"loading" | "error" | "empty" | "ready"`).
- No horizontal page scroll at 390px: reflow to 1 column; `min-w-0` on the shrinking parent and `truncate` on single-line labels.
