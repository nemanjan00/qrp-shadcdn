# Component API conventions

Every qrp-shadcdn component follows the same contract. Read the specific API with `get_component` (the .d.ts declarations and the documented props), and `validate_usage` before you write a prop you have not seen.

## Signature

```js
Component(props?, ...children)
```

- `props` is optional: `Button("Save")` works. Children are strings, numbers, nodes, arrays, thunks (`() => s.count`) and `list()`/`when()` markers.
- Props are qrp `el()` props (attributes, `on*` listeners, `bind`, `style`, thunks) plus the component's own, which it removes before the rest reach the root element.
- `class` merges with the component's classes and resolves Tailwind conflicts (the later class wins, like tailwind-merge): `Button({ class: "w-full" })`. `className` is an alias, accepted for copy-paste; write `class`.
- Each component returns a real element. **Overlay roots** (`Dialog`, `AlertDialog`, `Sheet`, `Drawer`, `Popover`, `Tooltip`, `HoverCard`, `DropdownMenu`, `ContextMenu`, `Select`, `Combobox`…) return a DocumentFragment holding the trigger; the content stays detached until open and is portalled.

## Composition mirrors shadcn

```js
import { state } from "@nemanjan00/qrp";
import { Button, Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose, Input } from "@nemanjan00/qrp-shadcdn";

const profile = state({ name: "Mara Lind" });

Dialog(
	DialogTrigger(Button({ variant: "outline" }, "Edit profile")),
	DialogContent(
		DialogHeader(DialogTitle("Edit profile"), DialogDescription("Make changes here.")),
		Input({ bind: [profile, "name"] }),
		DialogFooter(DialogClose(Button({ variant: "outline" }, "Cancel")), Button("Save"))
	)
);
```

- **`asChild` → wrapping or `as`.** Trigger and close parts (`DialogTrigger`, `PopoverTrigger`, `TooltipTrigger`, `DropdownMenuTrigger`, `SheetClose`…) take a single element child and return that very element, wired up: `DialogTrigger(Button("Open"))`. Other parts swap their tag with `as`: `Button({ as: "a", href: "/docs" }, "Docs")`, `BreadcrumbLink({ as: "a", href })`. ReUI's `render` prop becomes `as` (or, where documented, `render: Button({ … })`).
- **Parts keep their `data-slot`** (`data-slot="card-header"`); looks restyle by it. Do not strip it.
- Variants are exported like shadcn's: `buttonVariants({ variant: "outline", size: "sm" })` returns the class string (a thunk when a variant is a thunk). `variants(base, { variants, defaultVariants, compoundVariants })` is `cva`; `cn(...)` is `clsx` + merge.

## Values: controllable props

Every value-holding component (`Input`, `Checkbox`, `Switch`, `Select`, `Tabs`, `Accordion`, `Slider`, `RadioGroup`, `ToggleGroup`, `Combobox`, `Calendar`, and the overlays' `open`) takes the same three forms:

| form | meaning |
| --- | --- |
| omitted, or `default*` (`defaultValue`, `defaultOpen`, `defaultChecked`) | uncontrolled, internal state |
| `[state, "key"]` | two-way bound to a state key: the component writes it back |
| `() => s.key` | driven by a thunk; changes are reported through the `on*Change` callback, you write the state |

```js
const ui = state({ plan: "team", open: false, agree: false });

Select({ value: [ui, "plan"] }, SelectTrigger(SelectValue()), SelectContent(SelectItem({ value: "team" }, "Team")));
Checkbox({ checked: () => ui.agree, onCheckedChange: (checked) => { ui.agree = checked === true; } });
AlertDialog({ open: [ui, "open"] }, AlertDialogContent(…));
ui.open = true;   // opens it; Escape or Cancel sets it back to false
```

Callback names are consistent: `onValueChange`, `onCheckedChange`, `onOpenChange`, `onPressedChange`; ReUI adds `onValueCommit` (once an interaction ends). **There is no `onChange` on a component**: an unknown `on*` prop becomes a DOM listener on the root element and never sees the component's value. Native-like controls (`Input`, `Textarea`, `NativeSelect`) are real elements: `bind: [s, "name"]` or `oninput`.

## Imperative helpers

- `confirmDialog({ title, description, confirmText, destructive })` resolves `true`/`false`; `promptDialog({ title, fields, values, schema, onSubmit })` resolves the values or `null`. They use the modal machinery (layer stack, inert background, focus return); prefer them to `window.confirm`.
- Toasts: mount `Toaster()` once (`mount(document.body, () => Toaster())`), then `toast("Saved")`, `toast.success(…)`, or qrp's `notify.success(…)` from anywhere.
- Forms: `registerShadcnInputs()` once makes qrp's `form({ fields })` render shadcn controls; `FormFields({ form, fields })` renders a field map. `registerTextInputs()` registers only Input and Textarea; each control exports its adapter (`registerInput("switch", switchInput)`). From the registry, `@qrp/form` installs Form with Input, Textarea and Label; `@qrp/form-inputs` adds every control and `registerShadcnInputs()`.

## Which entry

- `@nemanjan00/qrp-shadcdn`: the shadcn components, `cn`/`variants`/`part`, icons (`CheckIcon`…), toasts, dialogs, and all of qrp's core re-exported (`state`, `el`, `list`, `when`, `mount`…).
- `@nemanjan00/qrp-shadcdn/reui/<name>`: one entry per ReUI primitive (`/reui/data-grid`, `/reui/rating`; `get_component` gives each one's `entry`). `Badge`, `badgeVariants` (`/reui/badge`) and `Alert*` (`/reui/alert`) there are ReUI's (with `success-light` and friends); the main entry's are shadcn's. Import each from the entry you mean. A primitive's entry needs only the optional peers it uses (Data Grid: `@tanstack/table-core`, `@tanstack/virtual-core`; Cascader: `@tanstack/virtual-core`; Event Calendar, Gantt: `date-fns`, `@date-fns/tz`; Date Selector, Filters: `date-fns`; Phone Input: `libphonenumber-js`; Code Block: `shiki`; the rest: none). Never import from the aggregate `/reui`: bundlers link every module it re-exports, so it needs every optional peer.
- `@nemanjan00/qrp-shadcdn/styles/<look>.js` (+ `.css`): a look. `@nemanjan00/qrp-shadcdn/styles`: `setStyle`, `getStyle`.

There is no `@nemanjan00/qrp-shadcdn/components/...` import: the package's `exports` map allows only the entries above.
