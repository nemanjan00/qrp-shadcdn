// Ranked search over components, examples, blocks and templates, shaped like
// ReUI's MCP search: scores relative to the top hit, term coverage, the query
// words an item misses, and a weak-match flag when the best answer covers
// less than half of the query.
import text from "../utils/text/index.js";

// Field weights: a word in the name or title says more than one in the prose.
const WEIGHTS = { name: 6, title: 5, label: 5, categories: 4, components: 3, description: 1.5 };
// The registry's words for what people ask for.
const SYNONYMS = {
	table: ["data", "grid", "datagrid", "table"],
	datatable: ["data", "grid", "table"],
	grid: ["grid", "data"],
	modal: ["dialog"],
	popup: ["dialog", "popover"],
	toast: ["sonner", "toast", "notification"],
	notification: ["sonner", "toast"],
	dropdown: ["dropdown", "menu", "select"],
	login: ["login", "auth", "authentication", "sign"],
	signin: ["login", "auth", "sign"],
	signup: ["signup", "auth", "register"],
	register: ["signup", "auth"],
	auth: ["auth", "authentication", "login"],
	date: ["date", "calendar", "picker", "selector"],
	calendar: ["calendar", "date", "event"],
	board: ["kanban", "board"],
	kanban: ["kanban", "board"],
	dashboard: ["dashboard", "stat", "chart"],
	graph: ["chart"],
	upload: ["file", "upload"],
	shop: ["ecommerce", "shop", "product", "cart"],
	store: ["shop", "product"],
	cart: ["cart", "shopping"],
	nav: ["navbar", "navigation", "sidebar", "menu"],
	navigation: ["navbar", "navigation", "sidebar"],
	sidebar: ["sidebar", "shell"],
	landing: ["hero", "cta", "marketing", "pricing"],
	chat: ["chat", "message", "ai"],
	steps: ["stepper", "wizard"],
	stepper: ["stepper", "wizard", "step"],
	wizard: ["wizard", "stepper"],
	tag: ["badge", "tag"],
	status: ["badge", "status"],
	filter: ["filter"],
	search: ["search", "command", "filter", "autocomplete"],
	phone: ["phone"],
	color: ["color"],
	time: ["time"],
	tree: ["tree"],
	drag: ["sortable", "drag", "drop", "kanban"],
	reorder: ["sortable", "drag"],
	settings: ["setting", "profile", "account"],
	pricing: ["pricing", "plan"],
	empty: ["empty"],
	form: ["form", "field"]
};

const fieldsOf = (record) => ({
	name: text.tokens(record.name),
	title: text.tokens(record.title),
	label: text.tokens(record.label || ""),
	categories: text.tokens((record.categories || []).concat([record.family || "", record.category || "", record.group || ""]).join(" ")),
	components: text.tokens((record.components || []).join(" ")),
	description: text.tokens(record.description)
});

/** How well one query term matches a record: the best field weight, a prefix counting 60%. */
const termScore = (term, fields) => Object.keys(WEIGHTS).reduce((best, field) => {
	const list = fields[field];
	if(list.includes(term)) {
		return Math.max(best, WEIGHTS[field]);
	}
	// A prefix either way: "paginat" finds "pagination", "filtering" finds "filter" (a stem, not "space" in "spaceship").
	if(term.length >= 3 && list.some((token) => token.startsWith(term) || (token.length >= 4 && term.startsWith(token) && term.length - token.length <= 3))) {
		return Math.max(best, WEIGHTS[field] * 0.6);
	}
	return best;
}, 0);

const fieldOf = (term, fields) => Object.keys(WEIGHTS).find((field) => fields[field].includes(term) || fields[field].some((token) => term.length >= 3 && token.startsWith(term)));

/**
 * @param {object} catalog
 * @param {object} query
 * @param {string} query.query
 * @param {string} [query.type] component | example | block | template
 * @param {string} [query.component] only items that are or use this component
 * @param {string} [query.category] a block category, example family or component library
 * @param {string} [query.group] a block group
 * @param {number} [query.limit]
 */
const run = (catalog, query) => {
	const terms = Array.from(new Set(text.tokens(query.query)));
	const limit = Math.min(Math.max(query.limit || 8, 1), 50);
	const component = query.component ? catalog.findComponent(query.component) : null;
	const candidates = catalog.records.filter((record) => ["component", "example", "block", "template"].includes(record.kind))
		.filter((record) => !query.type || record.kind === query.type)
		.filter((record) => !query.group || record.group === query.group)
		.filter((record) => !query.category || [record.category, record.family, record.library].concat(record.categories).includes(query.category))
		.filter((record) => !component || record.name === component.name || (record.components || []).includes(component.name) || record.family === component.name.replace(/^reui-/, ""));
	const scored = candidates.map((record) => {
		const fields = fieldsOf(record);
		const perTerm = terms.map((term) => {
			const own = termScore(term, fields);
			const viaSynonym = (SYNONYMS[term] || []).reduce((best, synonym) => Math.max(best, termScore(synonym, fields) * 0.7), 0);
			return { term, score: Math.max(own, viaSynonym), field: own ? fieldOf(term, fields) : (viaSynonym ? "synonym" : null) };
		});
		const matched = perTerm.filter((entry) => entry.score > 0);
		// A component outranks its own examples on a tie; examples outrank blocks for single-pattern asks.
		const kindBoost = { component: 1.05, example: 1, block: 1, template: 0.95 }[record.kind] || 1;
		const raw = matched.reduce((sum, entry) => sum + entry.score, 0) * kindBoost;
		return { record, raw, matched, missed: perTerm.filter((entry) => !entry.score).map((entry) => entry.term) };
	}).filter((entry) => !terms.length || entry.matched.length)
		.sort((a, b) => b.raw - a.raw || a.record.name.localeCompare(b.record.name, undefined, { numeric: true }));
	const top = scored.length ? scored[0].raw || 1 : 1;
	const results = scored.slice(0, limit).map((entry) => ({
		record: entry.record,
		score: Math.round((entry.raw / top) * 100),
		termCoverage: terms.length ? Number((entry.matched.length / terms.length).toFixed(2)) : 1,
		whyMatch: entry.matched.map((match) => `${match.term} (${match.field})`).join(", ") || "filters only",
		missedTerms: entry.missed
	}));
	const unmatchedTerms = terms.filter((term) => !results.some((result) => !result.missedTerms.includes(term)));
	const weak = results.length > 0 && results[0].termCoverage < 0.5;
	return { terms, total: scored.length, results, unmatchedTerms, weakMatch: weak || !results.length };
};

export default {
	SYNONYMS,
	run
};
