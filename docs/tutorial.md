---
title: Tutorial
description: From an empty folder to a deployed app in about ten minutes. Add only the components you use, as plain JavaScript you own and edit.
---

# Tutorial: a working app in ten minutes

You will build a small task list: a card with a counter badge, a keyed list of
tasks with checkboxes, a form that adds tasks, and a button variant you add
yourself. Then you build it and deploy it as static files.

The idea is the one shadcn/ui made popular, without React: **you add only the
code you need, for the components you need, and edit it freely.** The shadcn
CLI copies each component into your project as a plain JavaScript file. The
only runtime dependency is [qrp](https://github.com/nemanjan00/qrp), a <!-- stats:qrp-core -->~6.3 KB<!-- /stats --> reactive core that stays an npm
package.

You need Node.js 20 or newer. Every command below runs as written.

## 1. An empty Vite + Tailwind project

```sh
npm create vite@latest my-app -- --template vanilla
cd my-app
rm -rf src/assets src/counter.js
npm install
npm install -D tailwindcss @tailwindcss/vite
```

Create `vite.config.js`:

```js
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
	plugins: [tailwindcss()]
});
```

and replace `src/style.css` with one line:

```css
@import "tailwindcss";
```

## 2. Add qrp

```sh
npm install @nemanjan00/qrp
```

qrp is the one thing you never copy: every component imports the same
`@nemanjan00/qrp`, so they all share one reactive core. A second copy of qrp
on the page silently breaks reactivity between the two.

## 3. Point the shadcn CLI at the qrp registry

The shadcn CLI installs from any registry. Two small files tell it where the
qrp components live and where to put them. Create `components.json`:

```json
{
	"$schema": "https://ui.shadcn.com/schema.json",
	"style": "new-york",
	"rsc": false,
	"tsx": false,
	"tailwind": {
		"config": "",
		"css": "src/style.css",
		"baseColor": "neutral",
		"cssVariables": true,
		"prefix": ""
	},
	"aliases": {
		"components": "@/components",
		"utils": "@/lib/utils",
		"ui": "@/components/ui",
		"lib": "@/lib",
		"hooks": "@/hooks"
	},
	"registries": {
		"@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json"
	}
}
```

and `jsconfig.json` (the CLI refuses to run without one; nothing imports
through `@/`, so Vite needs no alias):

```json
{
	"compilerOptions": {
		"baseUrl": ".",
		"paths": { "@/*": ["./src/*"] }
	}
}
```

`style` can be any of the [looks](/docs/styling/) (`base-nova`, `radix-lyra`, …);
the CLI writes that look's classes into the copied files.
[Registry](/docs/registry/) explains every field.

## 4. Add components

```sh
npx shadcn@latest add @qrp/button @qrp/card @qrp/input @qrp/checkbox @qrp/badge
```

The CLI prints what it created:

```
src/components/ui/button.js
src/components/ui/card.js
src/components/ui/input.js
src/components/ui/checkbox.js
src/components/ui/badge.js
src/lib/qrp-shadcdn/utils/…     the small helpers they share (variants, class merge)
src/lib/qrp-shadcdn/icons/…
```

These are plain JavaScript files in your project. Open
`src/components/ui/button.js`: it is the shadcn Button, same class strings,
built on qrp's `el()`. Nothing else came along. A component you do not add is
not in your app.

The first `add` also set up the theme: it installed `@nemanjan00/qrp-shadcdn`
(for its `theme.css`, the shadcn color tokens) and `tw-animate-css`, and added
their lines to `src/style.css`. Replace `src/main.js` with:

```js
import { el, mount } from "@nemanjan00/qrp";
import { Button } from "./components/ui/button.js";
import "./style.css";

mount(document.getElementById("app"), () => el("main", { class: "p-8" },
	Button({ onclick: () => alert("Hello from qrp") }, "Say hello")));
```

```sh
npm run dev
```

Open the URL Vite prints. That is a shadcn Button: no React, no JSX, a real
`<button>` in the DOM.

## 5. Edit a component you own

You want a green "success" button. There is no prop for that and you do not
need one: the variant table is in your file. In `src/components/ui/button.js`,
add a line to `variant`:

```js
				link: "text-primary underline-offset-4 hover:underline",
				success: "bg-emerald-600 text-white hover:bg-emerald-600/90"
```

and use it in `src/main.js`:

```js
	Button({ variant: "success", onclick: () => alert("Hello from qrp") }, "Say hello")));
```

The page reloads with a green button. Tailwind scans `src/`, so it generates
the new classes. This is the point of copying: change markup, classes and
behavior in place, with no wrapper and no fork.

## 6. Copy a pattern and make it yours

The registry also has <!-- stats:patterns -->1,265<!-- /stats --> patterns
(small, finished compositions) and <!-- stats:blocks -->261<!-- /stats --> blocks.
Browse them on the [docs site](/patterns/), then add one by name:

```sh
npx shadcn@latest add @qrp/c-card-3
```

It lands in `src/components/examples/c-card-3.js`, a card with a header
action, a bordered body and a footer. Patterns import components from the
`@nemanjan00/qrp-shadcdn` package, so the CLI also told Tailwind to scan the
package files this one uses, and only those. It added these lines to
`src/style.css`:

```css
@source not "../node_modules/@nemanjan00/qrp-shadcdn";
@source "../node_modules/@nemanjan00/qrp-shadcdn/components/button.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/components/card.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils/index.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils/merge.js";
@source "../node_modules/@nemanjan00/qrp-shadcdn/utils/style-hook.js";
```

The first line keeps Tailwind out of the rest of the package; each later line
lets one file back in. You already own a Card and a Button, so point the
pattern at yours and turn its fixed text into slots. Replace the file with:

```js
// Started as ReUI's c-card-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "../ui/card.js";

export default function TaskCard({ title, action, body, footer }) {
	return Card({
		class: "w-full max-w-sm gap-0 p-0"
	}, CardHeader({
		class: "flex items-center justify-between px-4 py-2"
	}, CardTitle(title), CardAction(action)), CardContent({
		class: "border-y px-4 py-3"
	}, body), CardFooter({
		class: "border-none px-4 py-3"
	}, footer));
}
```

Now everything the app uses lives in `src/`, so Tailwind no longer has to
scan the package for class names. Delete the `@source` lines the pattern added
to `src/style.css`. The stylesheet then holds only the classes your own files
use. (A pattern or block whose package imports you keep needs its lines.)

## 7. State and thunks (and the snapshot trap)

qrp's state is a `Proxy`: you change a field, and whatever read it updates.
The one rule to learn: **a function is reactive, a value is a snapshot.**

Replace `src/main.js` with the start of the app:

```js
import { el, list, mount, state } from "@nemanjan00/qrp";
import { Badge } from "./components/ui/badge.js";
import { Button } from "./components/ui/button.js";
import { Checkbox } from "./components/ui/checkbox.js";
import { Input } from "./components/ui/input.js";
import TaskCard from "./components/examples/c-card-3.js";
import "./style.css";

const app = state({
	tasks: [
		{ id: 1, text: "Read SHARP-EDGES.md", done: true },
		{ id: 2, text: "Copy a component", done: false }
	],
	draft: ""
});

const remaining = () => app.tasks.filter((task) => !task.done).length;

const App = () => el("main", { class: "flex min-h-screen items-start justify-center p-8" },
	TaskCard({
		title: "Tasks",
		action: Badge({ variant: "secondary" }, app.tasks.length, " tasks"),
		body: "Tasks go here",
		footer: Button({ variant: "success", onclick: () => app.tasks.push({ id: Date.now(), text: "New", done: false }) }, "Add one")
	}));

mount(document.getElementById("app"), App);
```

Click "Add one". The badge stays at "2 tasks". That is the **snapshot trap**:
`app.tasks.length` was read once, while the card was built, and the Badge got
the number 2. Nothing reads it again.

qrp's development build catches this for you. Vite's dev server uses it
automatically, and production builds leave it out. When the value you read
once changes while the card is on screen, the browser console shows:

```
qrp: .length changed (2 → 3), but <span> still shows a one-time read of it (passed as a child) — read at App (http://localhost:5173/src/main.js:22:53). A plain value is a snapshot; wrap the expression in a thunk (() => …) so it updates, or use untracked(() => …) to mark a one-time read. See docs/SHARP-EDGES.md, "Reactivity".
```

It names the key, the old and new value, the element and the line of the
read. Nothing appears on page load, only once the value actually changes.

The fix is to hand qrp a function (a "thunk") instead of its result. While
you are there, count the tasks that are left:

```js
		action: Badge({ variant: "secondary" }, () => `${remaining()} left`),
```

Now qrp runs the function, records that it read `app.tasks` and each
`task.done`, and runs it again when any of them changes: only that text node
updates. The same goes for props: `class: () => …`, `disabled: () => …`.
If something "won't update", look for a value where a `() =>` was meant. When
you do mean to read a value once, say so with `untracked(() => app.tasks.length)`
and the warning stays quiet. The dev build only sees values passed through
unchanged; a string you build from state (`` `${remaining()} left` ``) is a
snapshot it cannot match, so the thunk rule is still yours to keep.
[SHARP-EDGES](https://github.com/nemanjan00/qrp/blob/master/docs/SHARP-EDGES.md)
has the handful of other rules that bite once.

## 8. A list with `list()`

A plain `app.tasks.map(...)` has the same problem: it maps once. For an
array that changes, use `list(source, key, render)`. The source is a thunk,
the key is a stable id, and `render` runs once per key: rows that stay are
moved, not rebuilt.

Add a row component above `App`:

```js
const TaskRow = (task) => el("li", { class: "flex items-center gap-3 py-1.5" },
	Checkbox({ id: `task-${task.id}`, checked: [task, "done"] }),
	el("label", {
		for: `task-${task.id}`,
		class: () => (task.done ? "text-sm text-muted-foreground line-through" : "text-sm")
	}, () => task.text));
```

and replace the card's `body`:

```js
		body: el("ul", {}, list(() => app.tasks, (task) => task.id, TaskRow)),
```

`checked: [task, "done"]` binds the checkbox to that field both ways: tick a
task and the badge count drops, because the badge's thunk read `task.done`.

## 9. A form

Add two actions above `TaskRow`:

```js
const addTask = (event) => {
	event.preventDefault();
	const text = app.draft.trim();
	if(!text) {
		return;
	}
	app.tasks.push({ id: Date.now(), text, done: false });
	app.draft = "";
};

const clearDone = () => {
	app.tasks = app.tasks.filter((task) => !task.done);
};
```

and replace the card's `footer`:

```js
		footer: el("form", { class: "flex w-full gap-2", onsubmit: addTask },
			Input({ placeholder: "Add a task", bind: [app, "draft"] }),
			Button({ type: "submit", disabled: () => !app.draft.trim() }, "Add"),
			Button({ variant: "success", onclick: clearDone }, "Clear done"))
```

`bind: [app, "draft"]` keeps the input and `app.draft` in sync, so clearing
`app.draft` after a submit empties the field. The Add button stays disabled
while the field is blank, through a thunk again. Enter submits the form. A
Button is `type="button"` unless you say otherwise, so "Clear done" never
submits.

That is the whole app. For forms with several fields and validation messages,
`npx shadcn@latest add @qrp/form` copies shadcn's Form: `useForm({ values,
schema })` gives reactive `form.values` and `form.errors` (the schema is qrp's
`validate`: `required`, `min`, `pattern`, …), and `FormField`, `FormItem` and
`FormMessage` wire labels, `aria-*` and messages. It copies only Input,
Textarea and Label with it; `registerTextInputs()` lets `FormField({ type:
"email" })` render your Input. Each other control brings its own adapter when
you add it (`registerInput("switch", switchInput)` with qrp's
`registerInput`), and `npx shadcn@latest add @qrp/form-inputs` adds every
control and `registerShadcnInputs()`, which registers them all.

## 10. Build and deploy

```sh
npm run build
npx vite preview
```

`npm run build` writes `dist/`: an `index.html`, one JavaScript file and one
stylesheet, plus the icons Vite's template keeps in `public/`. Vite prints
their sizes. The JavaScript is your files plus qrp;
the stylesheet is the classes your files use. `vite preview` serves the
build so you can check it.

`dist/` is static files with no server code, so any static host serves it:

- Netlify, Cloudflare Pages, Render, Vercel: build command `npm run build`,
  publish directory `dist`.
- GitHub Pages, or any sub-path such as `/my-app/`: build with relative URLs,
  `npm run build -- --base ./`.
- Your own server: copy `dist/` to any folder nginx or Apache serves
  (`rsync -a dist/ server:/var/www/my-app/`).

The app has one page, so it needs no rewrite rules. If you add qrp's `router`
with history URLs later, have the host serve `index.html` for unknown paths.

## Other ways to start

**Start from a template.** <!-- stats:templates-word -->Six<!-- /stats -->
full-page starters (SaaS dashboard, admin CRUD, marketing landing, auth flow,
settings, AI chat) come as ready Vite projects:

```sh
mkdir my-dashboard && cd my-dashboard
npx @nemanjan00/qrp-shadcdn templates               # the list
npx @nemanjan00/qrp-shadcdn create saas-dashboard   # unpack one here
npm install && npm run dev
```

A template's blocks are copied into `src/blocks/` for you to edit. Its
components come from the npm package (next paragraph); replace one with a
copy (`npx shadcn@latest add @qrp/<name>`) when you want to own it.

**Import the whole package instead of copying.** If you prefer updates to
ownership, skip `components.json` and install the components as a package:

```sh
npm install @nemanjan00/qrp @nemanjan00/qrp-shadcdn
```

```js
import { Button, Card } from "@nemanjan00/qrp-shadcdn";
import "@nemanjan00/qrp-shadcdn/qrp-shadcdn.css";
```

Your bundler keeps only the components you import (an app with one Button
is <!-- stats:button-app -->~6.7 KB<!-- /stats --> gzipped, qrp included), and
`npm update` brings fixes. You restyle through classes and themes instead of
editing source. [Get Started](/docs/get-started/) covers this path.

**A single HTML file, no install.** The CDN bundle runs the same code from a
`<script type="module">`. It is for prototypes only; see
[Get Started](/docs/get-started/).

## Next

- [Components](/components/): every component's API and examples.
- [Styling](/docs/styling/): themes, dark mode and the looks.
- qrp's [SHARP-EDGES](https://github.com/nemanjan00/qrp/blob/master/docs/SHARP-EDGES.md),
  [API](https://github.com/nemanjan00/qrp/blob/master/docs/API.md) and
  [RECIPES](https://github.com/nemanjan00/qrp/blob/master/docs/RECIPES.md).
