// compose_page: from an intent ("analytics dashboard", "pricing page") to an
// ordered list of sections, each filled with the best block (or c-* example)
// and its alternates; and from chosen items to the code that installs and
// mounts them as one page. Sections with nothing in the registry are listed
// as unavailable, to be built from components.
import search from "../search/index.js";
import text from "../utils/text/index.js";
import commands from "../commands/index.js";

const MAX_SECTIONS = 10;
// Page archetypes: the words that pick one, and its sections top to bottom.
// Each section names the block categories that can fill it, best first.
const RECIPES = [
	{ id: "dashboard", words: ["dashboard", "analytic", "admin", "overview", "metric", "kpi", "report", "monitoring"], template: "saas-dashboard", sections: [
		{ id: "shell", title: "App shell and navigation", categories: ["sidebar", "app-shell", "navbar"], query: "sidebar navigation" },
		{ id: "stats", title: "KPI row", categories: ["stats", "dashboard"], query: "stats kpi" },
		{ id: "chart", title: "Chart panel", categories: ["charts", "chart", "ai-usage"], query: "chart area interactive" },
		{ id: "table", title: "Records table", categories: ["data-grid-base", "data-grid-filtering", "data-grid-advanced", "list"], query: "data grid table" },
		{ id: "activity", title: "Activity feed", categories: ["timeline", "list", "agent-activity"], query: "activity timeline" }
	] },
	{ id: "crud", words: ["crud", "manage", "management", "user", "customer", "record", "inventory", "order", "admin", "table"], template: "admin-crud", sections: [
		{ id: "shell", title: "App shell and navigation", categories: ["sidebar", "app-shell", "navbar"], query: "sidebar navigation" },
		{ id: "table", title: "Filterable table", categories: ["data-grid-filtering", "data-grid-base", "data-grid-advanced", "data-grid-editing"], query: "data grid filter" },
		{ id: "edit", title: "Edit sheet or dialog", categories: ["sheet", "dialog", "form"], query: "edit form sheet" },
		{ id: "empty", title: "Empty state", categories: ["empty-state"], query: "empty state" }
	] },
	{ id: "settings", words: ["setting", "preference", "account", "profile", "billing"], template: "settings", sections: [
		{ id: "shell", title: "App shell and navigation", categories: ["sidebar", "navbar", "app-shell"], query: "sidebar navigation" },
		{ id: "settings", title: "Settings sections", categories: ["settings", "form"], query: "settings form" },
		{ id: "profile", title: "Profile", categories: ["profile"], query: "profile" },
		{ id: "billing", title: "Plan and billing", categories: ["solution-billing", "pricing"], query: "billing plan" },
		{ id: "danger", title: "Destructive confirm", categories: ["dialog"], query: "confirm dialog delete" }
	] },
	{ id: "landing", words: ["landing", "marketing", "homepage", "home", "saas", "startup", "website", "product"], template: "marketing-landing", sections: [
		{ id: "navbar", title: "Navbar", categories: ["navbar"], query: "navbar" },
		{ id: "hero", title: "Hero", categories: ["hero", "shop-hero"], query: "hero headline" },
		{ id: "how", title: "How it works", categories: ["how-it-works", "card"], query: "how it works steps" },
		{ id: "pricing", title: "Pricing", categories: ["pricing", "compare"], query: "pricing plans" },
		{ id: "faq", title: "FAQ", categories: ["faq"], query: "faq" },
		{ id: "cta", title: "Call to action", categories: ["cta"], query: "cta" },
		{ id: "contact", title: "Contact", categories: ["contact"], query: "contact form" }
	] },
	{ id: "pricing", words: ["pricing", "plan", "subscription", "upgrade"], template: null, sections: [
		{ id: "pricing", title: "Plans", categories: ["pricing"], query: "pricing plans toggle" },
		{ id: "compare", title: "Plan comparison", categories: ["compare", "comparison"], query: "compare plans" },
		{ id: "faq", title: "FAQ", categories: ["faq"], query: "faq billing" },
		{ id: "cta", title: "Call to action", categories: ["cta"], query: "cta" }
	] },
	{ id: "auth", words: ["login", "signin", "sign", "auth", "register", "signup", "password", "otp", "verify"], template: "auth-flow", sections: [
		{ id: "signin", title: "Sign in", categories: ["authentication", "auth", "form"], query: "login sign in" },
		{ id: "signup", title: "Sign up", categories: ["authentication", "form", "auth"], query: "signup register" },
		{ id: "onboarding", title: "First-run onboarding", categories: ["onboarding", "wizard"], query: "onboarding welcome" }
	] },
	{ id: "shop", words: ["shop", "store", "ecommerce", "commerce", "cart", "checkout", "catalog", "product"], template: null, sections: [
		{ id: "hero", title: "Shop hero", categories: ["shop-hero", "hero"], query: "shop hero" },
		{ id: "filters", title: "Filter sidebar", categories: ["filter-sidebar"], query: "filter sidebar" },
		{ id: "grid", title: "Product grid", categories: ["product-grid", "product-card", "category-card"], query: "product grid" },
		{ id: "detail", title: "Product detail", categories: ["product-detail"], query: "product detail" },
		{ id: "cart", title: "Cart", categories: ["shopping-cart"], query: "cart" },
		{ id: "checkout", title: "Checkout", categories: ["checkout", "receipt"], query: "checkout" },
		{ id: "reviews", title: "Reviews", categories: ["review"], query: "review rating" }
	] },
	{ id: "chat", words: ["chat", "assistant", "ai", "agent", "llm", "copilot", "conversation"], template: "ai-chat", sections: [
		{ id: "chat", title: "Chat", categories: ["ai-chat"], query: "ai chat" },
		{ id: "agent", title: "Agent activity", categories: ["agent-activity", "solution-agents"], query: "agent activity" },
		{ id: "usage", title: "Usage", categories: ["ai-usage"], query: "token usage" }
	] },
	{ id: "planning", words: ["kanban", "board", "project", "task", "gantt", "roadmap", "sprint", "planning"], template: null, sections: [
		{ id: "board", title: "Board", categories: ["kanban-board"], query: "kanban board" },
		{ id: "gantt", title: "Timeline (Gantt)", categories: ["gantt"], query: "gantt" },
		{ id: "timeline", title: "Milestones", categories: ["timeline"], query: "timeline" }
	] },
	{ id: "calendar", words: ["calendar", "schedule", "booking", "event", "appointment", "reservation"], template: null, sections: [
		{ id: "calendar", title: "Event calendar", categories: ["event-calendar", "calendar"], query: "event calendar" },
		{ id: "schedule", title: "Schedule", categories: ["schedule"], query: "schedule" },
		{ id: "booking", title: "Bookings", categories: ["solution-bookings"], query: "booking" }
	] },
	{ id: "content", words: ["blog", "article", "post", "editor", "doc", "documentation", "news"], template: null, sections: [
		{ id: "navbar", title: "Navbar", categories: ["navbar"], query: "navbar" },
		{ id: "blog", title: "Posts", categories: ["blog", "list"], query: "blog posts" },
		{ id: "editor", title: "Editor", categories: ["rich-text-editor"], query: "rich text editor" },
		{ id: "cta", title: "Call to action", categories: ["cta", "contact"], query: "newsletter cta" }
	] }
];
// Blocks that render a whole page (an app shell): sections go inside them.
const SHELL_CATEGORIES = ["sidebar", "app-shell"];

/** The recipe whose words the intent hits most; ties go to the first listed. */
const recipeOf = (intent) => {
	const words = text.tokens(intent);
	const scored = RECIPES.map((recipe) => ({ recipe, hits: words.filter((word) => recipe.words.some((key) => word === key || word.startsWith(key))).length }));
	const best = scored.reduce((top, entry) => (entry.hits > top.hits ? entry : top), { recipe: null, hits: 0 });
	return best.recipe;
};

const summary = (record, score) => ({
	name: record.name,
	kind: record.kind,
	title: record.title,
	category: record.category || record.family || null,
	score,
	preview: record.preview || null,
	install: commands.forItems([record.name]).shadcn
});

/** Ranked candidates for one section. */
const fillSection = (catalog, intent, section, prefer) => {
	const query = `${section.query} ${intent}`;
	if(prefer !== "examples") {
		const blocks = section.categories.flatMap((category, rank) => catalog.ofKind("block").filter((record) => record.category === category).map((record) => ({ record, rank })));
		if(blocks.length) {
			const ranked = search.run({ records: blocks.map((entry) => entry.record), findComponent: catalog.findComponent }, { query, type: "block", limit: 50 });
			const order = ranked.results.map((result) => {
				const rank = blocks.find((entry) => entry.record.name === result.record.name).rank;
				return { record: result.record, score: result.score - rank * 15 };
			}).concat(blocks.filter((entry) => !ranked.results.some((result) => result.record.name === entry.record.name)).map((entry) => ({ record: entry.record, score: 10 - entry.rank * 15 })))
				.sort((a, b) => b.score - a.score);
			return order.map((entry) => summary(entry.record, Math.max(0, entry.score)));
		}
	}
	const examples = search.run(catalog, { query: section.query, type: "example", limit: 3 });
	return examples.results.filter((result) => result.termCoverage >= 0.5).map((result) => summary(result.record, result.score));
};

/** The page module that mounts `records` in order. */
const pageCode = (records, catalog) => {
	const imports = records.map((record) => {
		const target = record.entryFile || "";
		return { id: catalog.identifierOf(record.name), path: `./${target}` };
	});
	const shell = records.find((record) => SHELL_CATEGORIES.includes(record.category));
	const lines = ["import { el, mount } from \"@nemanjan00/qrp\";", "import \"./style.css\";"]
		.concat(imports.map((entry) => `import ${entry.id} from "${entry.path}";`))
		.concat(["", "// Each block and example default-exports a component; call it to get its DOM."]);
	const body = imports.filter((entry) => !shell || entry.id !== catalog.identifierOf(shell.name)).map((entry) => `\t\t${entry.id}()`).join(",\n");
	const mountLine = shell
		? `// ${shell.name} is a whole app shell: it renders its own page. Mount it alone, or move the\n// sections into its content area (see its source).\nmount(document.getElementById("app"), () => ${catalog.identifierOf(shell.name)}());\n\nconst sections = () => el("main", { class: "flex flex-col gap-8 p-4 md:p-8" },\n${body}\n);\n`
		: `mount(document.getElementById("app"), () => el("main", { class: "flex min-h-svh flex-col gap-8" },\n${body}\n));\n`;
	return lines.concat([mountLine]).join("\n");
};

/**
 * @param {object} catalog
 * @param {object} input
 * @param {string} [input.intent]
 * @param {number} [input.sections] at most this many sections (1-10, default 8)
 * @param {string} [input.prefer] "blocks" (default) or "examples"
 * @param {string[]} [input.items] items to assemble, in page order
 * @param {string} [input.style]
 */
const compose = (catalog, input) => {
	const limit = Math.min(Math.max(input.sections || 8, 1), MAX_SECTIONS);
	const intent = input.intent || "";
	const recipe = intent ? recipeOf(intent) : null;
	const sections = recipe ? recipe.sections : [{ id: "main", title: "Main content", categories: [], query: intent }];
	const planned = intent ? sections.slice(0, limit).map((section) => {
		const candidates = fillSection(catalog, intent, section, input.prefer);
		return { id: section.id, title: section.title, pick: candidates[0] || null, alternates: candidates.slice(1, 3) };
	}) : [];
	const chosen = (input.items && input.items.length ? input.items : planned.filter((section) => section.pick).map((section) => section.pick.name));
	const unknown = chosen.filter((name) => !catalog.get(name));
	const records = chosen.map((name) => catalog.get(name)).filter((record) => record && (record.kind === "block" || record.kind === "example"));
	const skipped = chosen.filter((name) => catalog.get(name) && !records.some((record) => record.name === name));
	const template = recipe && recipe.template ? catalog.get(`template-${recipe.template}`) : null;
	const install = records.length ? commands.forItems(records.map((record) => record.name), { style: input.style }) : null;
	return {
		intent: intent || null,
		archetype: recipe ? recipe.id : (intent ? "generic" : null),
		mode: input.prefer === "examples" ? "examples" : "blocks",
		sections: planned,
		unavailableSections: planned.filter((section) => !section.pick).map((section) => ({ id: section.id, title: section.title, compose: "No block or example fits: build it from components (search with type \"component\", then get_component)." })),
		template: template ? { name: template.name, title: template.title, description: template.description, download: template.download, install: commands.forItems([template.name]).shadcn } : null,
		assembled: records.length ? {
			items: records.map((record) => record.name),
			install,
			code: pageCode(records, catalog),
			file: "src/main.js",
			notes: [
				"Files land under src/ when the app has a src/ folder (the shadcn CLI's rule), so the imports are relative to src/main.js.",
				"qrp-setup (a dependency of every item) adds the theme, tw-animate-css and the @source line to the stylesheet; check it with get_project_context.",
				"Replace each block's sample data with real data: change data, copy and props, keep the structure and classes."
			]
		} : null,
		unknownItems: unknown,
		notComposable: skipped
	};
};

export default {
	RECIPES,
	recipeOf,
	compose
};
