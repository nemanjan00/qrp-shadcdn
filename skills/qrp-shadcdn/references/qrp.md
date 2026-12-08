# qrp: the core every component runs on

qrp is a reactive core with real DOM: `state()` objects are proxies that track reads, `el()` builds elements, and any **function** you hand to `el()` (a prop or a child) is re-run when the state it read changes. There is no compiler, no virtual DOM and no re-render of a component: a component function runs once and returns nodes. qrp's own docs (in `node_modules/@nemanjan00/qrp/docs/`: GETTING-STARTED.md, SHARP-EDGES.md, API.md, RECIPES.md) are the reference; this file is what trips agents up.

## The one rule: thunks are live, values are snapshots

| you write | updates? | why |
| --- | --- | --- |
| `el("p", {}, () => s.name)` | yes | function child, reactive text |
| `el("p", {}, s.name)` | no | read once, at construction |
| `Button({ disabled: () => s.busy })` | yes | function prop |
| `Button({ disabled: s.busy })` | no | set once |
| `Switch({ checked: [s, "on"] })` | yes, both ways | `[state, "key"]` binding |
| `list(() => s.rows, (r) => r.id, Row)` | yes | keyed, reuses rows |
| `...s.rows.map(Row)` | no | the spread ran before `el()` saw it |
| `() => s.rows.map(Row)` | yes, but rebuilds every row | fine for a few static nodes, wrong for rows |
| `when(() => s.open, A, B)` | yes | the reactive conditional |
| `s.open && Panel()` | no | evaluated once |

If something does not update, you passed a value where a `() =>` was meant.

## State

```js
import { state, effect, derive, batch, untracked, onDispose } from "@nemanjan00/qrp";

const s = state({ query: "", rows: [], busy: false });
s.rows = await api.list();          // replace: reactive
s.rows.push(row);                   // mutate in place: reactive
s.rows[0].done = true;              // through the proxy: reactive
```

- Write through the proxy. Mutating the raw object you passed to `state()` (or one you kept in a Map) notifies nothing.
- `state()` wraps plain objects and arrays only; DOM nodes, Map/Set and class instances are stored as they are. `Object.freeze(x)` opts out of reactivity.
- Writes are synchronous. Wrap a multi-key update in `batch(() => { … })` so effects see the final state once.
- `derive(() => …)` is a computed value (`.value`). `effect(fn)` re-runs on what it reads; read only the keys you mean, and call helpers that read other state inside `untracked()`.
- An effect that writes state it reads loops; qrp stops it after 1000 levels and reports it. Guard the write.

## Components and ownership

- A component is a plain function that returns nodes: `const Row = (item) => el("tr", {}, …)`. It runs once. Declare it at module scope.
- Cleanup follows ownership. Inside a component, register teardown with `onDispose(() => …)` for listeners on `window`/`document`, timers, observers and sockets. It runs when the owning `when()` branch switches, the `list()` row goes away, or the `mount()` handle is disposed. There is no `ondisconnect`.
- `mount(document.getElementById("app"), () => App())` renders the root. A node removed by hand (`node.remove()`) disposes nothing; build such a subtree in `scoped()` and call its `dispose()`.
- A DOM node lives in one place. To render the same content twice, call the component twice.
- `when(() => s.tab, (tab) => TABS[tab]())` is value-keyed: it rebuilds when the value changes. Key on a primitive, not an object built per read.
- `list()` keys must be unique and stable; a duplicate key drops the row. For a dictionary, `list(() => Object.entries(byId), ([id]) => id, …)`.
- Events: `onclick: (event) => …` (any `on*` prop with a function is `addEventListener` with the lowercased name). Form controls: `el("input", { bind: [s, "name"] })`.

## One qrp core

Reactivity lives in qrp's module state. Two copies of qrp do not see each other's state: bindings silently stop updating. qrp ≥ 0.15.1 logs `qrp: a second copy of qrp's core loaded` when it happens.

- Install both packages from npm and import them by name (`@nemanjan00/qrp`, `@nemanjan00/qrp-shadcdn`); let the bundler resolve them.
- Never add a CDN `<script>`/URL import of qrp or qrp-shadcdn to an npm app, and never import `@nemanjan00/qrp/dist/…` paths. jsDelivr's `+esm` gives every qrp subpath its own private core.
- `npm ls @nemanjan00/qrp` shows one version; `get_project_context` reports installed copies.
- On a CDN page (prototypes only), take everything, `notify` and `bus` included, from the qrp-shadcdn bundle.

## qrp's modules qrp-shadcdn builds on

| Need | qrp module | qrp-shadcdn surface |
| --- | --- | --- |
| Forms and validation | `@nemanjan00/qrp/forms` | `Form`, `Field`, `FormFields`, `registerShadcnInputs()` (or `registerTextInputs()` + each control's `*Input` adapter), `promptDialog()` |
| Toasts | `@nemanjan00/qrp/toasts` + `events` | `Toaster()`, `toast()`, `notify.success()` |
| Tables | `table`, `datagrid`, `collection` | `DataTable`, `PaginationFor(grid)`; ReUI's `DataGrid` |
| Charts | `scale`, `timeseries`, `spark` | `Chart*`, `ChartSparkline` |
| Media queries | `browser` (`media()`) | `useIsMobile()` |
| Overlays | `behaviors` (`dismissable`, `anchored`, `portal`) | Dialog, Popover, Menu… |

Use these rather than writing a parallel engine.
