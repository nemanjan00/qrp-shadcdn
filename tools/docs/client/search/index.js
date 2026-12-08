// The site search (⌘K): a dialog over /search.json, loaded on first open.
// Every word of the query must appear in an entry's title, section,
// description or keywords; title matches rank first.
import { el, state, list, scoped, effect } from "@nemanjan00/qrp";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@nemanjan00/qrp-shadcdn";

const INDEX_URL = "/search.json";
const MAX_RESULTS = 60;

let index = null;
const loadIndex = () => {
	if(!index) {
		index = fetch(INDEX_URL)
			.then((response) => response.json())
			.then((entries) => entries.map((entry) => Object.assign({}, entry, {
				haystack: `${entry.t} ${entry.s} ${entry.d || ""} ${entry.k || ""}`.toLowerCase(),
				title: entry.t.toLowerCase()
			})))
			.catch((error) => {
				index = null;
				throw error;
			});
	}
	return index;
};

const rank = (entries, query) => {
	const words = query.toLowerCase().split(/\s+/).filter(Boolean);
	if(!words.length) {
		return entries.filter((entry) => entry.s === "Docs" || entry.s === "Pages").slice(0, MAX_RESULTS);
	}
	return entries
		.filter((entry) => words.every((word) => entry.haystack.includes(word)))
		.map((entry) => ({ entry, score: words.reduce((sum, word) => sum + (entry.title.startsWith(word) ? 4 : 0) + (entry.title.includes(word) ? 2 : 0), 0) - entry.t.length / 100 }))
		.sort((a, b) => b.score - a.score)
		.slice(0, MAX_RESULTS)
		.map((hit) => hit.entry);
};

/** Mounts the dialog once and returns `open()`. */
export const createSearch = () => {
	const ui = state({ open: false, query: "", results: [], active: 0, status: "" });
	const input = el("input", {
		type: "search",
		placeholder: "Search components, patterns, blocks, docs…",
		"aria-label": "Search",
		autocomplete: "off",
		spellcheck: "false",
		class: "h-11 w-full border-0 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground",
		bind: [ui, "query"]
	});

	const go = (entry) => {
		if(entry) {
			location.href = entry.u;
		}
	};

	const update = () => loadIndex().then((entries) => {
		ui.results = rank(entries, ui.query);
		ui.active = 0;
		ui.status = ui.results.length ? "" : "No results.";
	}, () => {
		ui.status = "The search index could not be loaded.";
	});

	effect(() => {
		ui.query;
		if(ui.open) {
			update();
		}
	});

	input.addEventListener("keydown", (event) => {
		if(event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			const step = event.key === "ArrowDown" ? 1 : -1;
			ui.active = Math.max(0, Math.min(ui.results.length - 1, ui.active + step));
			const node = document.querySelector(`[data-search-result="${ui.active}"]`);
			if(node) {
				node.scrollIntoView({ block: "nearest" });
			}
		} else if(event.key === "Enter") {
			event.preventDefault();
			go(ui.results[ui.active]);
		}
	});

	const result = (entry) => el("a", {
		href: entry.u,
		"data-search-result": () => String(ui.results.indexOf(entry)),
		"aria-selected": () => String(ui.results[ui.active] === entry),
		class: "flex items-center gap-3 rounded-md px-3 py-2 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground",
		onmousemove: () => {
			const at = ui.results.indexOf(entry);
			if(at !== ui.active) {
				ui.active = at;
			}
		}
	},
	el("span", { class: "min-w-0 flex-1" },
		el("span", { class: "block truncate font-medium" }, entry.t),
		entry.d ? el("span", { class: "block truncate text-xs text-muted-foreground" }, entry.d) : null),
	el("span", { class: "shrink-0 rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground" }, entry.s));

	const dialog = scoped(() => Dialog({ open: [ui, "open"] },
		DialogContent({ class: "top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl", showCloseButton: false },
			DialogTitle({ class: "sr-only" }, "Search"),
			DialogDescription({ class: "sr-only" }, "Search the components, patterns, blocks and docs."),
			el("div", { class: "flex items-center gap-2 border-b px-3" },
				el("svg", { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2", class: "size-4 shrink-0 text-muted-foreground", "aria-hidden": "true" },
					el("circle", { cx: "11", cy: "11", r: "8" }), el("path", { d: "m21 21-4.3-4.3" })),
				input),
			el("div", { class: "max-h-[min(60svh,28rem)] overflow-y-auto p-2", role: "listbox", "aria-label": "Results" },
				el("p", { class: "px-3 py-6 text-center text-sm text-muted-foreground", hidden: () => !ui.status }, () => ui.status),
				list(() => ui.results, (entry) => entry.u, result)),
			el("div", { class: "flex items-center gap-3 border-t px-3 py-2 text-xs text-muted-foreground" },
				el("span", {}, "↑↓ to move"), el("span", {}, "↵ to open"), el("span", {}, "esc to close")))));

	document.body.appendChild(dialog.value);

	return {
		open: () => {
			ui.open = true;
			setTimeout(() => {
				input.focus();
				input.select();
			}, 30);
		}
	};
};

export default { createSearch };
