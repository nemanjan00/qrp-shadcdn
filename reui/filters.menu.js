/**
 * reui/filters.menu.js — the one accessible list Filters draws everywhere: the
 * attribute picker (drill-down, deep search, breadcrumb), the condition menu
 * and every option editor. ReUI builds these on its Cascader run inline; this
 * is the subset of that markup and keyboard model Filters needs: a combobox
 * input owning `aria-activedescendant`, arrows/Enter/typeahead-by-filter,
 * Right to drill into a branch, Left/Backspace to go back.
 * Ported from ReUI (https://reui.io/docs/components/filters, MIT, Keenthemes).
 */

import { el, state, effect, derive, untracked, list, when, onDispose } from "@nemanjan00/qrp";
import { cn, uid } from "../utils/index.js";
import { ChevronRightIcon, ChevronLeftIcon } from "../icons/index.js";
import { normalizeFilterQuery, foldFilterText } from "./filters.core.js";

const ROW_INSET_CLASS = "[--cascader-row-inset:8px]";
const ROW_FLUSH_CLASS = "ps-[var(--cascader-row-inset,8px)]! pe-[var(--cascader-row-inset,8px)]!";
const ROW_GUTTER_CLASS = "ps-[var(--cascader-row-inset,8px)]! pe-[calc(var(--cascader-row-inset,8px)*2_+_16px)]!";
const ROW_THEME_CLASS = "data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground rounded-sm py-1.5 [&_svg:not([class*='size-'])]:size-4";
const ROW_SHELL_CLASS = `${ROW_THEME_CLASS} relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 ${ROW_INSET_CLASS}`;
const ROW_CLASS = `${ROW_SHELL_CLASS} gap-2 text-sm`;
const ACTION_CLASS = `${ROW_SHELL_CLASS} text-sm ${ROW_FLUSH_CLASS} hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground cursor-pointer gap-2 transition-colors aria-disabled:pointer-events-none aria-disabled:opacity-50`;
const AFFORDANCE_BOX_CLASS = "flex size-5 shrink-0 items-center justify-center rounded-sm";
const LIST_HEIGHT_CLASS = "max-h-[min(var(--available-height,100vh),var(--cascader-max-height,24rem))]";
const LIST_PAD_CLASS = "[--cascader-list-pad:4px]";
const SCROLL_CLASS = "**:data-[slot=scroll-area-viewport]:h-full **:data-[slot=scroll-area-viewport]:overscroll-contain **:data-[slot=scroll-area-viewport]:scroll-py-[max(var(--cascader-list-pad,4px),4px)] min-h-0 size-full";
const ROWS_CLASS = "p-(--cascader-list-pad,4px) data-empty:p-0";
const EMPTY_CLASS = "text-muted-foreground hidden w-full justify-center py-2 text-center text-sm group-data-empty/combobox-content:flex";
const ROOT_LEVEL = "Top level";
const ROW_SIZE = 32;
const VIRTUAL_THRESHOLD = 100;
const VIRTUAL_OVERSCAN = 8;
const LIST_PAD = 4;
const ANNOUNCE_DEBOUNCE = 150;

const itemCount = (count) => `${count} ${count === 1 ? "item" : "items"}`;

/** The hint Base UI's cascader reads after the input: the drill keys. */
export const DRILL_HINT = "Use the Right Arrow key to open a branch and the Left Arrow key to go back.";

/**
 * Base UI's ScrollArea, as markup: a viewport that scrolls natively with its
 * bar hidden, plus an overlay scrollbar that only EXISTS while the content
 * overflows (and the viewport is a tab stop only then).
 *
 * TODO(qrp-shadcdn): components/scroll-area.js wraps its children in an extra
 * `display: table` div and always renders the bar, so it cannot stand in for
 * Base UI's here; a `bare` option there would retire this.
 */
const scrollArea = (content) => {
	const viewport = el("div", {
		"data-slot": "scroll-area-viewport",
		tabindex: "-1",
		class: "base-ui-disable-scrollbar size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1",
		style: { overflow: "auto", scrollbarWidth: "none" }
	}, content);
	const thumb = el("div", { "data-slot": "scroll-area-thumb", "data-orientation": "vertical", class: "relative flex-1 rounded-full bg-border" });
	const bar = el("div", {
		"data-slot": "scroll-area-scrollbar",
		"data-orientation": "vertical",
		"aria-hidden": "true",
		class: "flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent",
		style: { position: "absolute", top: "0", right: "0", bottom: "0" }
	}, thumb);
	const root = el("div", { "data-slot": "scroll-area", role: "presentation", class: cn("relative", SCROLL_CLASS) }, viewport);

	const update = () => {
		const overflow = viewport.scrollHeight - viewport.clientHeight > 1;

		viewport.setAttribute("tabindex", overflow ? "0" : "-1");

		if(overflow && !bar.isConnected) {
			root.append(bar);
		} else if(!overflow && bar.isConnected) {
			bar.remove();
		}

		if(overflow) {
			const ratio = viewport.clientHeight / viewport.scrollHeight;
			const track = viewport.clientHeight - 2;
			const size = Math.max(18, track * ratio);
			const offset = (viewport.scrollTop / Math.max(1, viewport.scrollHeight - viewport.clientHeight)) * (track - size);

			Object.assign(thumb.style, { flex: "none", height: `${size}px`, transform: `translateY(${offset}px)` });
		}
	};

	viewport.addEventListener("scroll", update, { passive: true });

	const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);

	if(observer) {
		observer.observe(viewport);
		observer.observe(content);
	}

	if(typeof requestAnimationFrame === "function") {
		requestAnimationFrame(update);
	}

	onDispose(() => {
		if(observer) {
			observer.disconnect();
		}
	});

	return { root, viewport };
};

const matches = (node, normalized) => normalized === "" ||
	foldFilterText(node.label).includes(normalized) ||
	Boolean(node.keywords && node.keywords.some((keyword) => foldFilterText(keyword).includes(normalized)));

/**
 * One list. Everything is a thunk where it may change.
 *
 * @param {object} options
 * @param {Function} options.levelItems (path) => nodes at that level; a node is
 *   `{ value, label, icon?, description?, keywords?, disabled?, children?, count?, data? }`
 * @param {Function} [options.allItems] () => every leaf with `{ node, trail }` for deep search
 * @param {boolean} [options.drill] the list is a tree (field picker): back, breadcrumb, hint
 * @param {Function} [options.path] () => browsing path (array of node values)
 * @param {Function} [options.onPathChange] (path) => void
 * @param {Function} [options.query] () => search text
 * @param {Function} [options.onQueryChange] (text) => void
 * @param {Function} [options.selected] () => selected values
 * @param {boolean} [options.multiple]
 * @param {Function} options.onSelect (node, values) => void
 * @param {boolean} [options.indicator] reserve the check gutter (default true)
 * @param {Function} [options.renderItem] (node, { selected }) => Renderable, replaces the row body
 * @param {boolean} [options.preFiltered] the caller filters, never the list
 * @param {object} options.labels `{ search, empty, panelLabel, rootLevel, itemCount, branchAffordance, back, breadcrumb, resultsAnnouncement, hint, actionsLabel }`
 * @param {string} [options.ariaLabel] the input's name
 * @param {boolean} [options.searchable] show the search field (default true)
 * @param {string} [options.navClass] extra classes for the nav strip
 * @param {string} [options.listClass] extra classes for the listbox
 * @param {number} [options.maxHeight] px, published as `--cascader-max-height`
 * @param {Function} [options.empty] () => Renderable shown when nothing matches
 * @param {Function} [options.actions] () => footer actions `{ value, label, disabled, onSelect }`
 * @returns {{ panel: HTMLElement, hidden: HTMLElement, focus: Function }}
 */
export const filterListbox = (options) => {
	const baseId = uid("cascader");
	const listId = `${baseId}-column-0`;
	const hintId = `${baseId}-hint`;
	const local = state({ path: [], query: "", highlight: null, announce: "", seq: 0 });
	const path = options.path || (() => local.path);
	const setPath = (next) => {
		if(options.onPathChange) {
			options.onPathChange(next);
		} else {
			local.path = next;
		}
	};
	const query = options.query || (() => local.query);
	const setQuery = (next) => {
		if(options.onQueryChange) {
			options.onQueryChange(next);
		} else {
			local.query = next;
		}
	};
	const selected = options.selected || (() => []);
	const indicator = options.indicator !== false;
	const labels = options.labels;

	const nodeAt = (trail) => trail.reduce((found, value) => {
		const level = found ? found.children || [] : options.levelItems([]);

		return level.find((node) => node.value === value) || null;
	}, null);

	/** The rows on screen: the level, its query match, or deep search hits. */
	const computeRows = () => {
		const text = normalizeFilterQuery(query());
		const level = options.levelItems(path());

		if(options.preFiltered || text === "") {
			return level.map((node) => ({ node, trail: null }));
		}

		// Deep search runs over the BROWSED level's subtree, branches included.
		if(options.allItems) {
			const scope = path();

			return options.allItems()
				.filter((entry) => entry.ancestors.length >= scope.length && scope.every((value, at) => entry.ancestors[at] === value))
				.filter((entry) => matches(entry.node, text));
		}

		return level.filter((node) => matches(node, text)).map((node) => ({ node, trail: null }));
	};

	// Derived once per change: every row reads its position from it.
	const rowsDerived = derive(computeRows);
	const rows = () => rowsDerived.value;

	const isBranch = (node) => Boolean(node.children && node.children.length);

	// Windowing, as the cascader's virtual rows do it: past VIRTUAL_THRESHOLD
	// rows only the visible ones plus VIRTUAL_OVERSCAN each side are in the
	// DOM, absolutely placed over a spacer. Latched per browsed level, so a
	// query narrowing a long level does not tear the window down.
	const view = state({ top: 0, height: 0 });
	let latch = { key: null, on: false };
	const windowed = () => {
		if(!options.virtualize) {
			return false;
		}

		const key = path().join("\u0001");
		const wants = rows().length >= VIRTUAL_THRESHOLD;

		latch = latch.key === key ? { key, on: latch.on || wants } : { key, on: wants };

		return latch.on;
	};
	const visibleRows = () => {
		const all = rows();

		if(!windowed()) {
			return all;
		}

		const start = Math.max(0, Math.floor(view.top / ROW_SIZE));
		const last = all.findIndex((_row, at) => at >= start && (at + 1) * ROW_SIZE >= view.top + view.height);
		const end = last === -1 ? all.length - 1 : last;

		return all.slice(Math.max(0, start - VIRTUAL_OVERSCAN), Math.min(all.length, end + VIRTUAL_OVERSCAN + 1));
	};
	const rowId = new Map();
	const idOf = (value) => {
		if(!rowId.has(value)) {
			rowId.set(value, uid(`${baseId}-option`));
		}

		return rowId.get(value);
	};

	const highlighted = () => {
		const value = local.highlight;

		return value === null ? null : rows().find((row) => row.node.value === value) || null;
	};

	const announcement = () => {
		const text = query().trim();

		if(text && !options.preFiltered) {
			const count = rows().length;

			return count === 0 ? labels.empty : labels.resultsAnnouncement(count);
		}

		const trail = path();

		if(trail.length) {
			const parent = nodeAt(trail);

			return `${parent ? parent.label : ""}, level ${trail.length + 1}, ${itemCount(rows().length)}`;
		}

		return `${ROOT_LEVEL}, ${itemCount(rows().length)}`;
	};

	// The query count is the one debounced announcement, as in the cascader.
	let timer = null;

	effect(() => {
		const text = announcement();
		const deferred = Boolean(query().trim()) && !options.preFiltered;

		clearTimeout(timer);

		if(deferred) {
			timer = setTimeout(() => {
				local.announce = text;
			}, ANNOUNCE_DEBOUNCE);
		} else {
			untracked(() => {
				local.announce = text;
			});
		}
	});

	onDispose(() => clearTimeout(timer));

	// A pick that REORDERS the rows (pinning) moves the row out from under a
	// pointer: Base UI drops the highlight then, while a keyboard pick keeps
	// it on the same row (ReUI's pin keeper carries it across by value).
	let pointerPick = false;
	let lastOrder = null;
	let lastQuery = null;

	effect(() => {
		const order = rows().map((row) => row.node.value).join("\u0000");
		const text = query();

		untracked(() => {
			if(lastOrder !== null && order !== lastOrder && text === lastQuery && pointerPick) {
				local.highlight = null;
			}

			pointerPick = false;
			lastOrder = order;
			lastQuery = text;
		});
	});

	// A deep-search hit drills to ITS level, wherever the search ran from.
	const navigate = (node, ancestors) => {
		local.highlight = null;
		setQuery("");
		setPath((ancestors || path()).concat([node.value]));
	};

	const popLevel = () => {
		local.highlight = null;
		setQuery("");
		setPath(path().slice(0, -1));
	};

	const goToDepth = (depth) => {
		local.highlight = null;
		setQuery("");
		setPath(path().slice(0, depth));
	};

	const commit = (row) => {
		if(row.node.disabled) {
			return;
		}

		if(isBranch(row.node)) {
			navigate(row.node, row.ancestors);
			return;
		}

		const current = selected();
		const isOn = current.includes(row.node.value);
		let next = [row.node.value];

		if(options.multiple) {
			next = isOn ? current.filter((value) => value !== row.node.value) : current.concat([row.node.value]);
		} else if(isOn) {
			next = [];
		}

		options.onSelect(row, next);
	};

	const reveal = () => {
		const node = local.highlight === null ? null : document.getElementById(idOf(local.highlight));

		if(node && node.scrollIntoView) {
			node.scrollIntoView({ block: "nearest" });
		}
	};

	// Base UI loops focus THROUGH the input: past the last row the highlight
	// clears, and one more step comes back round to the other end.
	const move = (step) => {
		const all = rows().filter((row) => !row.node.disabled);

		if(all.length === 0) {
			return;
		}

		const at = all.findIndex((row) => row.node.value === local.highlight);
		const next = at + step;

		if(next >= all.length || (at !== -1 && next < 0)) {
			local.highlight = null;
			return;
		}

		local.highlight = all[next < 0 ? all.length - 1 : next].node.value;
		reveal();
	};

	const input = el("input", {
		"data-slot": "cascader-input",
		role: "combobox",
		"aria-autocomplete": "list",
		"aria-expanded": "true",
		"aria-haspopup": "listbox",
		"aria-controls": listId,
		"aria-describedby": hintId,
		"aria-label": options.ariaLabel,
		"aria-activedescendant": () => (highlighted() ? idOf(local.highlight) : null),
		"data-popup-open": "",
		"data-pressed": "",
		id: uid(`${baseId}-input`),
		placeholder: options.placeholder,
		autocomplete: "off",
		value: () => query(),
		class: () => cn("w-full flex-1 min-w-0 h-full bg-transparent px-1.5 text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50", options.drill && path().length > 0 && "ps-0"),
		oninput: (event) => {
			local.highlight = null;
			setQuery(event.target.value);
		},
		onkeydown: (event) => {
			const field = event.currentTarget;
			const caretAtStart = field.selectionStart === 0 && field.selectionEnd === 0;
			const caretAtEnd = field.selectionStart === field.value.length && field.selectionEnd === field.value.length;

			if(event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				move(event.key === "ArrowDown" ? 1 : -1);
				return;
			}

			if(event.key === "Enter") {
				const row = highlighted();

				if(row && !event.isComposing) {
					event.preventDefault();
					commit(row);
				}

				return;
			}

			if(options.drill && event.key === "ArrowRight" && caretAtEnd) {
				const row = highlighted();

				if(row && isBranch(row.node)) {
					event.preventDefault();
					navigate(row.node, row.ancestors);
				}

				return;
			}

			if(options.drill && ((event.key === "ArrowLeft" && caretAtStart) || (event.key === "Backspace" && field.value.length === 0))) {
				if(path().length > 0) {
					event.preventDefault();
					popLevel();
				}
			}
		}
	});

	const back = () => el("button", {
		type: "button",
		"data-slot": "cascader-back",
		"aria-label": labels.back,
		class: "text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 flex shrink-0 items-center justify-center rounded-md outline-hidden transition-colors focus-visible:ring-2 size-6",
		onclick: () => {
			popLevel();
			input.focus();
		}
	}, ChevronLeftIcon({ class: "size-4 rtl:-scale-x-100" }));

	const nav = el("div", {
		"data-slot": "cascader-nav",
		class: cn("border-border/60 flex shrink-0 flex-col gap-1 border-b px-1.5 py-1", options.navClass)
	}, el("div", { "data-slot": "cascader-input-row", class: "flex shrink-0 items-center gap-1 h-8" },
		options.drill ? when(() => path().length > 0, back) : null,
		input,
		el("span", { id: hintId, class: "sr-only" }, options.drill ? DRILL_HINT : null)));

	const breadcrumb = () => el("nav", {
		"data-slot": "cascader-breadcrumb",
		"aria-label": labels.breadcrumb || "Breadcrumb",
		class: "text-muted-foreground flex min-w-0 shrink-0 items-center gap-0.5 pt-1.5 pb-0.5 text-xs px-3"
	}, () => {
		const trail = path();

		return trail.flatMap((value, at) => {
			const node = nodeAt(trail.slice(0, at + 1));
			const current = at === trail.length - 1;
			const chevron = at > 0 ? [ChevronRightIcon({ class: "size-3 shrink-0 opacity-50 rtl:-scale-x-100" })] : [];

			if(!node) {
				return [];
			}

			return chevron.concat([current
				? el("span", { "data-slot": "cascader-breadcrumb-item", "aria-current": "page", class: "max-w-32 truncate text-foreground font-medium" }, node.label)
				: el("button", {
					type: "button",
					"data-slot": "cascader-breadcrumb-item",
					class: "hover:text-foreground focus-visible:ring-ring/50 max-w-32 truncate rounded-sm outline-hidden transition-colors focus-visible:ring-2",
					onclick: () => {
						goToDepth(at + 1);
						input.focus();
					}
				}, node.label)]);
		});
	});

	const rowBody = (row, isSelected) => {
		const node = row.node;
		const branch = isBranch(node);

		if(options.renderItem) {
			return options.renderItem(node, { selected: isSelected });
		}

		const count = branch ? (node.count === undefined ? node.children.length : node.count) : 0;
		const details = branch ? `, ${labels.itemCount(count)}, ${labels.branchAffordance}` : "";

		return [
			node.icon ? el("span", { "data-slot": "cascader-item-icon", class: "text-muted-foreground flex shrink-0 items-center justify-center" }, node.icon) : null,
			el("span", { class: "flex min-w-0 flex-1 flex-col items-start gap-0.5" },
				el("span", { class: "w-full truncate text-start" }, node.label),
				node.description ? el("span", { "data-slot": "cascader-item-description", class: "text-muted-foreground w-full truncate text-start text-xs" }, node.description) : null,
				row.trail && row.trail.length ? el("span", {
					"data-slot": "cascader-item-path",
					class: "text-muted-foreground flex w-full items-center gap-0.5 truncate text-start text-xs"
				}, ...row.trail.flatMap((label, at) => (at > 0 ? [el("span", { "aria-hidden": "true" }, labels.pathSeparator || "/")] : []).concat([el("span", { class: "truncate" }, label)]))) : null),
			details ? el("span", { "data-slot": "cascader-item-details", class: "sr-only" }, details) : null,
			branch ? el("span", { "data-slot": "cascader-item-trailing", "aria-hidden": "true", class: "text-muted-foreground ms-auto flex shrink-0 items-center gap-1 text-xs tabular-nums" },
				count > 0 ? el("span", { "data-slot": "cascader-item-count" }, String(count)) : null,
				el("span", { "data-slot": "cascader-item-chevron", "data-state": "idle", class: cn("-me-0.5", AFFORDANCE_BOX_CLASS) },
					ChevronRightIcon({ class: "size-4 rtl:-scale-x-100" }))) : null
		];
	};

	const rowFor = (row) => {
		const node = row.node;
		const branch = isBranch(node);
		const isSelected = () => selected().includes(node.value);
		const position = () => rows().findIndex((entry) => entry.node.value === node.value);

		return el("div", {
			id: idOf(node.value),
			role: "option",
			"data-slot": "cascader-item",
			"data-branch": branch ? "true" : null,
			"data-depth": String(row.ancestors ? row.ancestors.length : path().length),
			style: () => {
				if(!windowed()) {
					return null;
				}

				const at = rows().findIndex((entry) => entry.node.value === node.value);

				return { position: "absolute", top: "0", insetInlineStart: `${LIST_PAD}px`, insetInlineEnd: `${LIST_PAD}px`, transform: `translateY(${at * ROW_SIZE + LIST_PAD}px)` };
			},
			"aria-haspopup": branch ? "listbox" : null,
			"aria-selected": () => String(isSelected()),
			"data-selected": () => (isSelected() ? "" : null),
			"data-highlighted": () => (local.highlight === node.value ? "" : null),
			"data-disabled": node.disabled ? "" : null,
			"aria-disabled": node.disabled ? "true" : null,
			"aria-posinset": () => String(position() + 1),
			"aria-setsize": () => String(rows().length),
			class: cn(ROW_CLASS, !indicator || branch ? ROW_FLUSH_CLASS : ROW_GUTTER_CLASS),
			onmousemove: () => {
				if(!node.disabled && local.highlight !== node.value) {
					local.highlight = node.value;
				}
			},
			onmousedown: (event) => event.preventDefault(),
			onclick: () => {
				local.highlight = node.value;
				pointerPick = true;
				commit(row);
			}
		}, () => rowBody(row, isSelected()));
	};

	const listbox = el("div", {
		id: listId,
		role: "listbox",
		tabindex: "-1",
		"data-slot": "cascader-list",
		"aria-label": () => {
			const trail = path();
			const parent = trail.length ? nodeAt(trail) : null;

			return parent ? parent.label : labels.rootLevel;
		},
		"aria-activedescendant": () => (highlighted() ? idOf(local.highlight) : null),
		"aria-multiselectable": options.multiple ? "true" : null,
		"data-empty": () => (rows().length === 0 ? "" : null),
		"data-virtualized": () => (windowed() ? "true" : null),
		class: () => cn(options.listClass, ROWS_CLASS, windowed() && "relative")
	}, when(windowed, () => el("div", {
		role: "presentation",
		"data-slot": "cascader-virtual-spacer",
		style: () => ({ height: `${rows().length * ROW_SIZE}px` })
	})), list(() => visibleRows(), (row) => row.node.value, rowFor));

	const scroll = scrollArea(listbox);

	scroll.viewport.addEventListener("scroll", () => {
		view.top = scroll.viewport.scrollTop;
	}, { passive: true });

	if(typeof ResizeObserver !== "undefined") {
		const sizer = new ResizeObserver(() => {
			view.height = scroll.viewport.clientHeight;
		});

		sizer.observe(scroll.viewport);
		onDispose(() => sizer.disconnect());
	}

	const footer = () => {
		const actions = options.actions ? options.actions() : [];

		return actions.length ? el("div", {
			"data-slot": "cascader-footer",
			role: "group",
			"aria-label": labels.actionsLabel,
			class: cn("border-border/60 flex shrink-0 flex-col gap-0.5 border-t", LIST_PAD_CLASS, "p-(--cascader-list-pad,4px)")
		}, ...actions.map((action) => el("button", {
			type: "button",
			"data-slot": "cascader-action",
			"aria-disabled": action.disabled ? "true" : null,
			class: ACTION_CLASS,
			onclick: () => {
				if(!action.disabled) {
					action.onSelect();
				}
			}
		}, el("span", { class: "flex min-w-0 flex-1 items-center truncate text-start" }, action.label)))) : null;
	};

	const panel = el("div", {
		"data-slot": "cascader-panel",
		"data-mode": "drill",
		class: "flex max-h-full min-h-0 w-full flex-col"
	},
	nav,
	options.drill ? when(() => path().length > 0, breadcrumb) : null,
	el("div", {
		"data-slot": "cascader-empty",
		"data-state": "empty",
		class: EMPTY_CLASS
	}, when(() => rows().length === 0, () => (options.empty ? options.empty() : labels.empty))),
	el("div", {
		"data-slot": "cascader-list-shell",
		class: cn("relative flex max-h-full min-h-0", LIST_PAD_CLASS),
		style: options.maxHeight ? { "--cascader-max-height": `${options.maxHeight}px` } : null
	}, el("div", {
		"data-slot": "cascader-list-bounds",
		class: cn("flex w-full min-w-0 flex-col overscroll-contain", LIST_HEIGHT_CLASS)
	}, scroll.root)),
	() => footer(),
	el("div", {
		"data-slot": "cascader-status",
		role: "status",
		"aria-live": "polite",
		"aria-atomic": "true",
		class: "sr-only"
	}, () => local.announce));

	if(!options.searchable && options.searchable !== undefined) {
		nav.classList.add("sr-only");
	}

	// Base UI's combobox keeps a hidden form input beside the panel.
	const hidden = el("input", { "aria-hidden": "true", id: uid(`${baseId}-hidden`), tabindex: "-1", value: () => (options.multiple ? "" : String(selected()[0] || "")), style: { position: "absolute", pointerEvents: "none", opacity: "0", width: "1px", height: "1px" } });

	// Opening on a value highlights it, the first one in list order.
	untracked(() => {
		const current = selected();
		const first = rows().find((row) => current.includes(row.node.value));

		if(first) {
			local.highlight = first.node.value;
		}
	});

	return {
		panel,
		hidden,
		input,
		focus: () => input.focus({ preventScroll: true })
	};
};
