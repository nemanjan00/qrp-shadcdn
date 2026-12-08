# Icons

## The package's own icons

`@nemanjan00/qrp-shadcdn` exports the lucide icons its components draw, as components: `CheckIcon`, `ChevronDownIcon`, `XIcon`, `SearchIcon`, `PlusIcon`, `MinusIcon`, `CalendarIcon`, `ArrowRightIcon`, `GripVerticalIcon`, `Loader2Icon`, `MoreHorizontalIcon`, … (`list_components` lists them under icons; `validate_usage` knows the exact names). Use them as children: `Button({ size: "icon", "aria-label": "Close" }, XIcon())`.

## Any lucide icon: the `lucide` package

Blocks and examples draw lucide icons from the framework-free `lucide` package through a small helper, `lib/lucide.js` (registry item `@qrp/lucide-icon`, installed with any block that needs it):

```js
import { Bell, Settings } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Bell, Settings });
Button({ variant: "ghost", size: "icon", "aria-label": "Notifications" }, I.Bell());
```

`lucideIcon("bell", Bell, { class: "size-4" })` draws one icon node. The markup matches lucide-react's (`<svg class="lucide lucide-bell">`), so shadcn's `[&_svg]` selectors and the looks size it. ReUI's examples that use Tabler or Remix icons install `@qrp/tabler-icon` / `@qrp/remixicon-icon` the same way.

There is no `lucide-react` here: never import from it.

## Keep icons purposeful

- Icons support the hierarchy; they do not replace it. Decorative ones carry `aria-hidden` (the helper sets it); an icon-only button needs an `aria-label`.
- No sizing class on an icon inside a control (`Button`, menu items, `SelectItem`): the control sizes it per look. A leading row icon is `size-4`.
- 1 icon library per screen: whatever the project already uses (lucide by default).
