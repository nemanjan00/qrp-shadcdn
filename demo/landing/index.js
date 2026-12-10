// The landing above the component demos: what qrp-shadcdn holds and how to
// start. Built from the library's own components, so the pitch is also a demo.
//
// Every number here must stay checkable. Sources (re-check on change):
// - components, primitives, patterns, blocks, templates: site/llms.txt and the
//   "docs built" line of `npm run build:site`
// - looks and registry styles: styles/*.js, the registry build log
// - harness results: tools/reui-port/snapshots/report.json (full run) and
//   tools/shadcn-blocks/snapshots/report.json
// - MCP tools: the TOOLS table in mcp/src/server/index.js
// - qrp's numbers: qrp's README (core size, the 10,000-row table benchmark)

import {
	el, state, onDispose,
	Badge, Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter,
	Tabs, TabsList, TabsTrigger, TabsContent, ToggleGroup, ToggleGroupItem, Progress,
	CheckIcon, ArrowRightIcon
} from "@nemanjan00/qrp-shadcdn";

const QRP_SITE = "https://qrp.nemanja.top/";
const REPO = "https://github.com/nemanjan00/qrp-shadcdn";
const REUI = "https://reui.io";
const KEENTHEMES = "https://keenthemes.com";
const SHADCN = "https://ui.shadcn.com";

// Published numbers: measured by bin/stats.js (npm run stats) into stats.json
// and rewritten here — never edit a value between stats markers by hand.
const COUNTS = {
	components: /*stats:components*/68/*/stats*/,
	primitives: /*stats:primitives*/27/*/stats*/,
	patterns: /*stats:patterns*/"1,265"/*/stats*/,
	patternCategories: /*stats:pattern-categories*/87/*/stats*/,
	blocks: /*stats:blocks*/261/*/stats*/,
	shadcnBlocks: /*stats:shadcn-blocks*/129/*/stats*/,
	ownBlocks: /*stats:own-blocks*/132/*/stats*/,
	templates: /*stats:templates*/6/*/stats*/,
	looks: /*stats:looks*/9/*/stats*/,
	styles: /*stats:registry-styles*/18/*/stats*/,
	mcpTools: /*stats:mcp-tools*/16/*/stats*/,
	qrpCore: /*stats:qrp-core*/"~6.3 KB"/*/stats*/
};

// tools/reui-port/snapshots/report.json and tools/shadcn-blocks/snapshots/report.json
// (gitignored harness reports, as of 2026-12-08; not measured by bin/stats.js —
// update by hand after a harness run)
const HARNESS = {
	patterns: { total: 1265, passed: 1168, referenceBugs: 28, failed: 69 },
	blocks: { total: 129, passed: 128 }
};

const STATS = [
	[String(COUNTS.components), "shadcn/ui components", "/components/"],
	[String(COUNTS.primitives), "ReUI primitives", "/components/"],
	[COUNTS.patterns, "patterns", "/patterns/"],
	[String(COUNTS.blocks), "blocks", "/blocks/"],
	[String(COUNTS.templates), "templates", "/templates/"],
	[String(COUNTS.looks), "looks", "/docs/styling/"]
];

const SHADCN_PICKS = ["Dialog", "Select", "Combobox", "Data Table", "Sidebar", "Chart", "Calendar", "Command", "Sonner"];
const REUI_PICKS = ["Data Grid", "Filters", "Event Calendar", "Gantt", "Kanban", "Stepper", "Color Picker", "Phone Input", "Tree"];
const PATTERN_PICKS = ["Button Group", "Stepper", "Input Group", "Data Grid", "Select", "Calendar", "Combobox", "Chart"];
// Block categories (site/blocks/<group>/<category>/)
const BLOCK_PICKS = [
	["application/dashboard", "Dashboard"],
	["application/sidebar", "Sidebars"],
	["application/authentication", "Authentication"],
	["charts/charts", "Charts"],
	["data-grid/data-grid-editing", "Editable grids"],
	["ai/ai-chat", "AI chat"],
	["application/kanban-board", "Kanban"],
	["application/gantt", "Gantt"],
	["ecommerce/checkout", "Checkout"],
	["marketing/faq", "FAQ"]
];
const TEMPLATES = [
	["saas-dashboard", "SaaS dashboard", "Sidebar shell, KPI cards, analytics, account grid."],
	["admin-crud", "Admin CRUD", "Users and roles, invites, editable grids, danger zone."],
	["marketing-landing", "Marketing landing", "Hero, steps, reviews, FAQ, call to action."],
	["auth-flow", "Auth flow", "Sign in, sign up, reset, one-time code, welcome tour."],
	["settings", "Settings", "Profile, workspace, appearance, notifications, team."],
	["ai-chat", "AI chat", "History, model picker, streaming replies, usage sheet."]
];
const LOOKS = ["new-york", "vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];
// The block the look switcher shows (a preview frame of the docs site).
const LOOK_PREVIEW = "settings-01";
const HEIGHT_MESSAGE = "qrp-preview:height";
const THEME_MESSAGE = "qrp-preview:theme";

const INSTALL = {
	create: [
		"npx @nemanjan00/qrp-shadcdn create saas-dashboard my-app",
		"cd my-app",
		"npm install",
		"npm run dev",
		"",
		"# other templates:",
		"npx @nemanjan00/qrp-shadcdn templates"
	].join("\n"),
	npm: [
		"npm i @nemanjan00/qrp @nemanjan00/qrp-shadcdn",
		"",
		"// app.js",
		"import { state, mount } from \"@nemanjan00/qrp\";",
		"import { Card, Input, Button } from \"@nemanjan00/qrp-shadcdn\";",
		"import \"@nemanjan00/qrp-shadcdn/qrp-shadcdn.css\";",
		"",
		"const s = state({ name: \"\" });",
		"mount(document.body, () => Card({ class: \"m-8 max-w-sm p-6\" },",
		"  Input({ placeholder: \"Your name\", bind: [s, \"name\"] }),",
		"  Button({ onclick: () => alert(`Hi ${s.name}`) }, \"Greet\")));"
	].join("\n"),
	registry: [
		"npm i @nemanjan00/qrp",
		"",
		"// components.json",
		"\"registries\": {",
		"  \"@qrp\": \"https://qrp-shadcdn.onrender.com/r/{style}/{name}.json\"",
		"}",
		"",
		"npx shadcn@latest add @qrp/button @qrp/card @qrp/c-card-3",
		"",
		"// src/components/ui/button.js is yours now: edit it",
		"",
		"# without the shadcn CLI:",
		"npx @nemanjan00/qrp-shadcdn add button card c-card-3"
	].join("\n"),
	cdn: [
		"<link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.css\">",
		"<script type=\"module\">",
		"  import { state, mount, Card, Input, Button }",
		"    from \"https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.js/+esm\";",
		"",
		"  const s = state({ name: \"\" });",
		"  mount(document.body, () => Card({ class: \"m-8 max-w-sm p-6\" },",
		"    Input({ placeholder: \"Your name\", bind: [s, \"name\"] }),",
		"    Button({ onclick: () => alert(`Hi ${s.name}`) }, \"Greet\")));",
		"</script>"
	].join("\n"),
	mcp: [
		"# the MCP server and the Agent Skill, in this project",
		"npx @nemanjan00/qrp-shadcdn-mcp install --dry-run",
		"npx @nemanjan00/qrp-shadcdn-mcp install",
		"",
		"# or just the server, in Claude Code",
		"claude mcp add qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp"
	].join("\n"),
	prompt: [
		"Build a web app with qrp-shadcdn: shadcn/ui components rewritten for qrp,",
		"a tiny reactive framework with no React, no JSX, no virtual DOM.",
		"",
		"Before writing code, read https://qrp-shadcdn.onrender.com/llms.txt for the",
		"install rules and page index (every docs page has a .md twin, and",
		"llms-full.txt has them all in one file). The essentials:",
		"",
		"- Install with the shadcn CLI. components.json needs",
		"  \"registries\": { \"@qrp\": \"https://qrp-shadcdn.onrender.com/r/{style}/{name}.json\" },",
		"  plus \"tsx\": false and a jsconfig.json with @/* path aliases.",
		"  Then: npx shadcn@latest add @qrp/button @qrp/card ...",
		"  (fallback without the CLI: npx @nemanjan00/qrp-shadcdn add <name>)",
		"- Components are plain functions: Component(props?, ...children) returning",
		"  real DOM nodes. Import from @nemanjan00/qrp-shadcdn (copied source from",
		"  @/components/ui/* after the CLI add).",
		"- State: const s = state({ ... }); mutate it and the DOM follows.",
		"  Reactive text and attrs are thunks: () => `Hi ${s.name}`.",
		"  Inputs bind with bind: [s, \"key\"].",
		"- Never write JSX, hooks, or React idioms. Plain JS only.",
		"",
		"My app: <describe your app here>",
		"",
		"(Optional, better: this registry ships an Agent Skill and MCP server -",
		"`npx @nemanjan00/qrp-shadcdn-mcp install` - so the agent can search and add",
		"components itself.)"
	].join("\n")
};

const WHY = [
	{
		title: "State is a Proxy",
		text: "Mutate it and exactly the bindings that read it update. No setState, no re-render, no diff.",
		code: "const s = state({ name: \"\" });\nInput({ bind: [s, \"name\"] });\nBadge(() => s.name || \"stranger\");"
	},
	{
		title: "The DOM is real",
		text: "Components return real elements. No virtual DOM, no hydration, no compiler. They are built on qrp's own forms, table, toasts and behaviors.",
		code: "const dialog = Dialog(\n  DialogTrigger(Button(\"Open\")),\n  DialogContent(\"Hello\"));\ndocument.body.append(dialog);"
	},
	{
		title: "One cell, one node",
		text: "Change one cell of a 10,000-row table and qrp touches 1 of 40,002 DOM nodes in ~0.8 µs. React 18 spends ~800 µs reconciling the same change.",
		code: "rows[4096].status = \"down\";\n// → one text node updated,\n//   nothing else runs"
	}
];

const external = (href, label, props = {}) => el("a", Object.assign({ href, target: "_blank", rel: "noopener" }, props), label);
const link = (href, label) => el("a", { href, class: "font-medium text-foreground underline underline-offset-4" }, label);
const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");

const codeBlock = (label, code) => {
	const copied = state({ on: false });
	const copy = () => {
		if(!navigator.clipboard) {
			return;
		}

		navigator.clipboard.writeText(code).then(() => {
			copied.on = true;
			setTimeout(() => { copied.on = false; }, 1500);
		}, () => {});
	};

	// Copy lives in a header bar, not over the code: long lines scroll freely
	// and nothing shows through the button in dark mode.
	return el("figure", { class: "min-w-0 overflow-hidden rounded-lg border bg-muted/50 text-left" },
		el("figcaption", { class: "flex items-center justify-between border-b px-4 py-2 text-xs text-muted-foreground" },
			el("span", { class: "font-mono" }, label),
			Button({ variant: "ghost", size: "xs", "aria-label": `Copy ${label}`, onclick: copy },
				() => (copied.on ? [CheckIcon(), "Copied"] : "Copy"))),
		el("pre", { class: "overflow-x-auto p-4 font-mono text-[13px] leading-relaxed" }, el("code", {}, code))
	);
};

const chips = (items) => el("ul", { class: "flex flex-wrap gap-2" },
	...items.map(([href, label]) => el("li", {},
		el("a", { href, class: "inline-flex rounded-full border bg-background px-3 py-1 text-sm hover:bg-accent" }, label))));

/**
 * One pillar of the pitch: an eyebrow, a heading, a lead paragraph and a body.
 * @param {object} options
 * @param {string} options.id anchor
 * @param {string} options.eyebrow small label above the title
 * @param {string} options.title
 * @param {Array|string} options.lead
 * @param {...Node} body
 */
const pillar = (options, ...body) => el("section", { id: options.id, class: "scroll-mt-20 space-y-6", "aria-labelledby": `${options.id}-title` },
	el("div", { class: "max-w-2xl space-y-2" },
		el("p", { class: "text-sm font-medium text-muted-foreground" }, options.eyebrow),
		el("h2", { id: `${options.id}-title`, class: "text-2xl font-semibold tracking-tight text-balance sm:text-3xl" }, options.title),
		el("p", { class: "text-muted-foreground" }, ...[].concat(options.lead))),
	...body
);

const heading = (anchors) => el("div", { class: "space-y-6 pt-6 text-center sm:pt-12" },
	external(QRP_SITE, [Badge({ variant: "outline", class: "gap-1.5 px-3 py-1" },
		el("span", { class: "size-2 rounded-full bg-[#ffb23e]", "aria-hidden": "true" }), `Built on qrp, a ${COUNTS.qrpCore} reactive core`)], { class: "inline-block" }),
	el("h1", { id: "hero-title", class: "mx-auto max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-6xl" },
		"shadcn/ui, ", el("span", { class: "underline decoration-[#ffb23e] decoration-4 underline-offset-8" }, "without React"), "."),
	el("p", { class: "mx-auto max-w-2xl text-lg text-balance text-muted-foreground" },
		`You own the code: the shadcn CLI copies the components you pick into your project as plain JavaScript, and only what you use lands in your app. qrp, the reactive core underneath, is the one npm dependency they share. ${COUNTS.components} components, ${COUNTS.primitives} ReUI primitives, ${COUNTS.patterns} patterns, ${COUNTS.blocks} blocks, ${COUNTS.templates} templates, ${COUNTS.looks} looks.`),
	el("div", { class: "flex flex-wrap items-center justify-center gap-3" },
		Button({ as: "a", href: "/docs/tutorial/", size: "lg" }, "10-minute tutorial", ArrowRightIcon()),
		Button({ as: "a", href: "/components/", size: "lg", variant: "outline" }, "Browse components"),
		Button({ as: "a", href: anchors.components, size: "lg", variant: "ghost" }, "Live demo")
	)
);

const stats = () => el("ul", { class: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6", "aria-label": "What's in the box" },
	...STATS.map(([value, label, href]) => el("li", { class: "min-w-0" },
		el("a", { href, class: "group block h-full rounded-xl border bg-card p-4 text-left transition-colors hover:bg-accent" },
			el("span", { class: "block text-3xl font-bold tracking-tight tabular-nums" }, value),
			el("span", { class: "block text-sm text-muted-foreground group-hover:text-foreground" }, label)))));

const quickStart = () => el("section", { id: "start", class: "mx-auto max-w-3xl scroll-mt-20 space-y-4", "aria-labelledby": "start-title" },
	el("h2", { id: "start-title", class: "text-center text-2xl font-semibold tracking-tight" }, "Start in a minute"),
	Tabs({ defaultValue: "registry", class: "w-full" },
		TabsList({ class: "mx-auto" },
			TabsTrigger({ value: "registry" }, "shadcn CLI"),
			TabsTrigger({ value: "agent" }, "AI agent"),
			TabsTrigger({ value: "npm" }, "npm"),
			TabsTrigger({ value: "create" }, "Template"),
			TabsTrigger({ value: "cdn" }, "CDN")),
		TabsContent({ value: "registry", class: "space-y-3" },
			codeBlock("components.json + terminal", INSTALL.registry),
			el("p", { class: "text-sm text-muted-foreground" },
				"Copies each component into your project as source you own and edit; qrp stays a shared npm dependency, never copied. The ", link("/docs/tutorial/", "tutorial"), " sets it up from an empty folder in ten minutes; a non-React project needs \"tsx\": false and a jsconfig.json (", link("/docs/registry/", "Registry setup"), ").")),
		TabsContent({ value: "agent", class: "space-y-3" },
			codeBlock("paste into Claude Code, Cursor, ...", INSTALL.prompt),
			el("p", { class: "text-sm text-muted-foreground" },
				"A copy-paste prompt that points the agent at ", link("/llms.txt", "llms.txt"), " and the registry rules, so it installs and composes components correctly. For a permanent setup, install the ", link("/docs/agent-skills/", "Agent Skill and MCP server"), " instead.")),
		TabsContent({ value: "create", class: "space-y-3" },
			codeBlock("terminal", INSTALL.create),
			el("p", { class: "text-sm text-muted-foreground" },
				"A whole Vite app from one of the page templates, its blocks copied into src/blocks/ for you to edit. Its components come from the npm package; swap one for a copy with the shadcn CLI when you want to own it.")),
		TabsContent({ value: "npm", class: "space-y-3" },
			codeBlock("terminal + app.js", INSTALL.npm),
			el("p", { class: "text-sm text-muted-foreground" },
				"Prefer updates to ownership? Import the whole package; any bundler (Vite, esbuild, Rollup, webpack) keeps only what you import. Tailwind setup and the ReUI entry's optional peers: ", link("/docs/get-started/", "Get Started"), ".")),
		TabsContent({ value: "cdn", class: "space-y-3" },
			codeBlock("index.html", INSTALL.cdn),
			el("p", { class: "text-sm text-muted-foreground" },
				"For prototypes only: it loads every component from a third-party CDN on each visit. Ship real apps from npm."))
	)
);

const componentsPillar = () => pillar({
	id: "pillar-components",
	eyebrow: "Components",
	title: `${COUNTS.components} shadcn/ui components and ${COUNTS.primitives} ReUI primitives`,
	lead: "Same look, class strings and composition as shadcn/ui, with Radix's behavior rebuilt on qrp: keyboard navigation, focus trapping, layered dismissal, aria wiring. Each one is a function that returns real DOM."
},
el("div", { class: "grid gap-4 md:grid-cols-2" },
	Card({ class: "min-w-0" },
		CardHeader(CardTitle("shadcn/ui"), CardDescription(["import { … } from ", el("code", { class: "font-mono text-xs" }, "\"@nemanjan00/qrp-shadcdn\"")])),
		CardContent(chips(SHADCN_PICKS.map((name) => [`/docs/components/${slug(name)}/`, name]))),
		CardFooter(link("/components/", `All ${COUNTS.components} →`))),
	Card({ class: "min-w-0" },
		CardHeader(CardTitle("ReUI primitives"), CardDescription(["import { … } from ", el("code", { class: "font-mono text-xs" }, "\"@nemanjan00/qrp-shadcdn/reui\"")])),
		CardContent(chips(REUI_PICKS.map((name) => [`/docs/components/${slug(name)}/`, name]))),
		CardFooter(link("/components/", `All ${COUNTS.primitives} →`)))
));

const patternsPillar = () => pillar({
	id: "pillar-patterns",
	eyebrow: "Patterns",
	title: `${COUNTS.patterns} patterns, ported from ReUI`,
	lead: `Every free ReUI example, in ${COUNTS.patternCategories} categories: forms, data grids, steppers, filters, calendars and more. Each is one file you copy or install, and each is checked against ReUI's React rendering (below).`
},
chips(PATTERN_PICKS.map((name) => [`/patterns/${slug(name)}/`, name]).concat([["/patterns/", "All categories →"]])),
el("p", { class: "text-sm text-muted-foreground" },
	"Components and patterns ported from ", external(REUI, "ReUI", { class: "underline underline-offset-4" }), " by ",
	external(KEENTHEMES, "Keenthemes", { class: "underline underline-offset-4" }), " (MIT). qrp-shadcdn is not affiliated with or endorsed by Keenthemes. ",
	link("/docs/credits/", "Credits"))
);

const meter = (label, passed, total, note) => el("div", { class: "space-y-2" },
	el("div", { class: "flex items-baseline justify-between gap-4" },
		el("span", { class: "text-sm font-medium" }, label),
		el("span", { class: "text-sm tabular-nums text-muted-foreground" }, `${passed.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} pass`)),
	Progress({ value: Math.round(passed / total * 1000) / 10, "aria-label": `${label}: ${passed} of ${total} pass` }),
	el("p", { class: "text-xs text-muted-foreground" }, note));

const verifiedPillar = () => pillar({
	id: "pillar-verified",
	eyebrow: "Verified against React",
	title: "Checked against the React originals, step by step",
	lead: "A differential harness renders each example twice, once with ReUI's own React code and once as the qrp port, and drives both through the same interaction script. After every step it compares the DOM and a screenshot."
},
Card({ class: "min-w-0" },
	CardContent({ class: "space-y-6" },
		meter("ReUI patterns", HARNESS.patterns.passed, HARNESS.patterns.total,
			`A pass means the same structure, text, attributes, focus and ReUI class strings, and a screenshot within 3% of the React one. Of the rest, ${HARNESS.patterns.referenceBugs} are cases where the React reference itself is broken and ${HARNESS.patterns.failed} still differ.`),
		meter("shadcn/ui blocks", HARNESS.blocks.passed, HARNESS.blocks.total,
			"The same harness against shadcn/ui's React blocks: dashboard, sidebars, login and sign-up, charts, calendars."))),
el("p", { class: "text-sm text-muted-foreground" },
	"The harness lives in the repository (tools/reui-port, tools/shadcn-blocks); run it yourself. ",
	external(`${REPO}/tree/master/tools/reui-port`, "How it works →", { class: "font-medium text-foreground underline underline-offset-4" }))
);

const blocksPillar = () => pillar({
	id: "pillar-blocks",
	eyebrow: "Blocks and templates",
	title: `${COUNTS.blocks} blocks and ${COUNTS.templates} full-page templates`,
	lead: `All ${COUNTS.shadcnBlocks} of shadcn/ui's blocks plus ${COUNTS.ownBlocks} of our own: data grids, AI chat, checkout, kanban, gantt, settings. Templates are runnable Vite projects you download or install.`
},
chips(BLOCK_PICKS.map(([path, label]) => [`/blocks/${path}/`, label]).concat([["/blocks/", "All blocks →"]])),
el("ul", { class: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" },
	...TEMPLATES.map(([name, title, text]) => el("li", { class: "min-w-0" },
		el("a", { href: `/templates/${name}/`, class: "group block overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/30" },
			el("img", { src: `/templates/${name}/screenshot.png`, alt: `${title} template`, width: "1280", height: "900", loading: "lazy", decoding: "async", class: "aspect-[1280/900] w-full border-b bg-muted object-cover object-top" }),
			el("div", { class: "space-y-1 p-4" },
				el("p", { class: "font-medium group-hover:underline underline-offset-4" }, title),
				el("p", { class: "text-sm text-muted-foreground" }, text))))))
);

// Mirrors the page's theme into the frame (same origin: directly, else by message).
const syncFrameTheme = (frame) => {
	const send = () => {
		const dark = document.documentElement.classList.contains("dark");
		const frameDoc = frame.contentDocument;

		if(frameDoc && frameDoc.documentElement) {
			frameDoc.documentElement.classList.toggle("dark", dark);
		}

		if(frame.contentWindow) {
			frame.contentWindow.postMessage({ type: THEME_MESSAGE, dark }, "*");
		}
	};
	const observer = new MutationObserver(send);

	observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
	frame.addEventListener("load", send);
	onDispose(() => observer.disconnect());
};

const looksPreview = () => {
	const look = state({ name: "new-york", height: 420 });
	// The theme at the time the src is built (not tracked: a theme change is
	// posted to the frame instead of reloading it).
	const src = () => {
		const name = look.name;
		const dark = document.documentElement.classList.contains("dark");
		const params = [`name=${LOOK_PREVIEW}`, name === "new-york" ? "" : `look=${name}`, dark ? "theme=dark" : ""].filter(Boolean).join("&");

		return `/preview/?${params}`;
	};
	const frame = el("iframe", {
		src,
		title: () => `${LOOK_PREVIEW} block in the ${look.name} look`,
		loading: "lazy",
		class: "block w-full bg-background",
		style: () => `height:${look.height}px`
	});
	const onMessage = (event) => {
		if(event.source === frame.contentWindow && event.data && event.data.type === HEIGHT_MESSAGE) {
			look.height = Math.max(320, Number(event.data.height) || 0);
		}
	};

	window.addEventListener("message", onMessage);
	onDispose(() => window.removeEventListener("message", onMessage));
	syncFrameTheme(frame);

	return el("div", { class: "space-y-4" },
		ToggleGroup({
			type: "single",
			variant: "outline",
			size: "sm",
			spacing: 1,
			class: "flex-wrap justify-start",
			"aria-label": "Look",
			value: () => look.name,
			onValueChange: (value) => {
				if(value) {
					look.name = value;
				}
			}
		}, ...LOOKS.map((name) => ToggleGroupItem({ value: name, class: "font-mono text-xs" }, name))),
		el("div", { class: "overflow-hidden rounded-xl border" }, frame)
	);
};

const looksPillar = () => pillar({
	id: "pillar-looks",
	eyebrow: "Looks",
	title: `${COUNTS.looks} looks, one import`,
	lead: [
		"new-york is the default. Eight more (vega, nova, maia, lyra, mira, luma, sera, rhea) restyle every component and primitive with ",
		el("code", { class: "font-mono text-sm" }, "import \"@nemanjan00/qrp-shadcdn/styles/<look>.js\""),
		". Try them on a live block:"
	]
},
looksPreview(),
el("p", { class: "text-sm text-muted-foreground" }, "Every preview on the docs site switches looks the same way. ", link("/docs/styling/", "Styling and looks"), "."));

const toolingPillar = () => pillar({
	id: "pillar-tooling",
	eyebrow: "Registry and AI",
	title: "Built for the shadcn CLI and for coding agents",
	lead: "Install source the way shadcn users already do, and give your agent the real APIs instead of guesses."
},
el("div", { class: "grid gap-4 md:grid-cols-3" },
	Card({ class: "min-w-0" },
		CardHeader(CardTitle("shadcn registry"), CardDescription(`Every component, primitive, pattern, block and template as @qrp/<name>, in ${COUNTS.styles} registry styles (new-york plus each look as radix- and base-).`)),
		CardFooter({ class: "mt-auto" }, link("/docs/registry/", "Registry setup →"))),
	Card({ class: "min-w-0" },
		CardHeader(CardTitle("MCP server"), CardDescription(`@nemanjan00/qrp-shadcdn-mcp: ${COUNTS.mcpTools} tools for search, component APIs from the type declarations, examples, install commands and usage checks. Runs locally, no account.`)),
		CardFooter({ class: "mt-auto" }, link("/docs/mcp/", "MCP setup →"))),
	Card({ class: "min-w-0" },
		CardHeader(CardTitle("Skill, plugin, llms.txt"), CardDescription("An Agent Skill with qrp's idioms and the component rules, also a Claude Code plugin and a Gemini CLI extension. Every docs page has a .md twin, indexed by /llms.txt.")),
		CardFooter({ class: "mt-auto" }, link("/docs/agent-skills/", "Agent Skills →")))
),
el("div", { class: "mx-auto max-w-3xl" }, codeBlock("terminal", INSTALL.mcp)));

const qrpPillar = () => pillar({
	id: "pillar-qrp",
	eyebrow: "Built on qrp",
	title: "Why without React",
	lead: ["qrp turns data into a dashboard (settings panels, forms, tables, control UIs) with the least machinery possible. ", external(QRP_SITE, "Read the qrp docs →", { class: "font-medium text-foreground underline underline-offset-4" })]
},
el("div", { class: "grid gap-4 md:grid-cols-3" },
	...WHY.map((item) => Card({ class: "min-w-0" },
		CardHeader(CardTitle(item.title), CardDescription(item.text)),
		CardContent(el("pre", { class: "overflow-x-auto rounded-md bg-muted/50 p-3 font-mono text-xs leading-relaxed" }, el("code", {}, item.code)))))));

/** The landing block above the component demos. */
export const hero = (anchors) => el("div", { id: "top", class: "scroll-mt-20 space-y-20 pb-4" },
	el("section", { class: "space-y-10", "aria-labelledby": "hero-title" }, heading(anchors), stats()),
	quickStart(),
	componentsPillar(),
	patternsPillar(),
	blocksPillar(),
	looksPillar(),
	verifiedPillar(),
	toolingPillar(),
	qrpPillar(),
	el("p", { class: "text-center text-sm text-muted-foreground" },
		"Below: live demos of the stock components. Full docs, APIs and examples at ", link("/docs/", "/docs"), ". Components from ",
		external(SHADCN, "shadcn/ui", { class: "underline underline-offset-4" }), ".")
);

export default { hero };
