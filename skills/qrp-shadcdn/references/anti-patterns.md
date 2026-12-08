# Anti-patterns

Read this at the Check step, after the self-checks in [quality.md](./quality.md). Each entry: an `Incorrect:` line, then its `Correct:` fix, and the check that catches it (C1 to C5 or `validate_usage`), or `visual`.

## Pairs

### 1. JSX (C1, validate_usage)

Incorrect: `<Button variant="outline" onClick={save}>Save</Button>`
Correct: `Button({ variant: "outline", onclick: save }, "Save")`

### 2. React state (C1, validate_usage)

Incorrect: `const [open, setOpen] = useState(false)`
Correct: `const ui = state({ open: false })`, then `Dialog({ open: [ui, "open"] }, …)` and `ui.open = true`

### 3. onChange on a component (validate_usage)

Incorrect: `Select({ value: s.plan, onChange: (e) => { s.plan = e.target.value; } }, …)`
Correct: `Select({ value: [s, "plan"] }, …)`, or `value: () => s.plan, onValueChange: (plan) => { s.plan = plan; }`

### 4. A snapshot where a binding was meant (C2, validate_usage)

Incorrect: `Switch({ checked: s.enabled })` (never updates when `s.enabled` changes, and never writes back)
Correct: `Switch({ checked: [s, "enabled"] })`

### 5. Spread map for changing data (C2, validate_usage)

Incorrect: `el("ul", {}, ...s.todos.map((todo) => Item(todo)))`
Correct: `el("ul", {}, list(() => s.todos, (todo) => todo.id, Item))`

### 6. A condition evaluated once (visual)

Incorrect: `s.error && Alert(…)`
Correct: `when(() => s.error, (error) => Alert({ variant: "destructive" }, AlertTitle(error)))`

### 7. Listener without cleanup (visual)

Incorrect: `window.addEventListener("resize", onResize)` inside a component
Correct: add it, then `onDispose(() => window.removeEventListener("resize", onResize))`; or `media()` from `@nemanjan00/qrp/browser` / `useIsMobile()`

### 8. A second qrp core (C4, validate_usage)

Incorrect: `import { state } from "https://cdn.jsdelivr.net/npm/@nemanjan00/qrp/+esm"` in an npm app, or `@nemanjan00/qrp/dist/qrp.js`
Correct: `import { state } from "@nemanjan00/qrp"` (or from `@nemanjan00/qrp-shadcdn`, which re-exports it)

### 9. Deep imports (validate_usage)

Incorrect: `import { Button } from "@nemanjan00/qrp-shadcdn/components/button.js"`
Correct: `import { Button } from "@nemanjan00/qrp-shadcdn"`

### 10. The wrong Badge (validate_usage, visual)

Incorrect: `import { Badge } from "@nemanjan00/qrp-shadcdn"; Badge({ variant: "success-light" }, "Paid")`
Correct: `import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge"` for status variants; the main entry's Badge is shadcn's

### 11. asChild (validate_usage)

Incorrect: `DialogTrigger({ asChild: true }, Button("Open"))`, `Button({ asChild: true }, el("a", …))`
Correct: `DialogTrigger(Button("Open"))` (triggers wrap their single child); `Button({ as: "a", href: "/x" }, "Open")`

### 12. Hand-rolled table, modal or toast (C4)

Incorrect: `el("table", {}, ...rows.map(Row))`, `el("div", { class: "fixed inset-0 z-50 bg-black/50" })`, a hand-built toast div
Correct: `DataGrid` (or `DataTable`), `Dialog` / `AlertDialog` / `confirmDialog()`, `Toaster()` + `toast()`

### 13. Unstyled components (get_project_context)

Incorrect: a stylesheet with `@import "tailwindcss";` only
Correct: add `@import "tw-animate-css"; @import "@nemanjan00/qrp-shadcdn/theme.css"; @source "../node_modules/@nemanjan00/qrp-shadcdn";`

### 14. Restyling what the look owns (visual)

Incorrect: `Button({ class: "h-11 rounded-xl px-8 shadow-lg" }, "Save")`
Correct: `Button({ size: "lg" }, "Save")`; change the look or the theme variables for a different shape

### 15. Raw palette for a state (C3)

Incorrect: `el("span", { class: "text-green-600" }, "Active")`
Correct: ReUI's `Badge({ variant: "success-light" }, "Active")`

### 16. A panel inside a panel (visual)

Incorrect: `FramePanel(Card(…))`, or a Card inside a Card
Correct: Frame panels for both, or Cards for the KPIs and a Frame for the table

### 17. Rebuilding the page to show new data (visual)

Incorrect: `root.replaceChildren(Page(data))` after every fetch
Correct: `s.rows = data` and let the bindings update

### 18. Placeholder data (visual)

Incorrect: "John Doe", "Acme Inc" and round figures like `$1,000`
Correct: specific, plausible data: "Mara Lind", `$1,284.50`, 37 open orders

## Your training data is React

| React habit | In qrp-shadcdn |
| --- | --- |
| `<Button>` JSX | `Button(props, ...children)` |
| `useState` / `setX` | `state({ … })` and assignment |
| `useEffect(fn, [deps])` | `effect(fn)` (tracks what it reads); `onDispose()` for cleanup |
| `useMemo` | `derive(() => …)` or a thunk |
| `{cond && <X />}` | `when(() => cond, X)` |
| `{rows.map((r) => <Row key={r.id} />)}` | `list(() => s.rows, (r) => r.id, Row)` |
| `className` | `class` |
| `onClick` | `onclick` |
| `asChild` | wrap the child (triggers) or `as` |
| `onChange` on a component | `onValueChange` / `onCheckedChange` / `onOpenChange` |
| `lucide-react` | `lucide` + `lib/lucide.js`, or the package's `*Icon` exports |
| `framer-motion` | CSS (`tw-animate-css`, Tailwind transitions) |
