/**
 * reui/cascader.js — Cascader: pick a value out of a tree by drilling through
 * its levels (`mode: "drill"`), walking side-by-side columns (`"columns"`) or
 * expanding branches in place (`"tree"`). Single or multiple selection
 * (`multiple`, `max`, `cascade`), search within a level or across the tree
 * (`searchScope: "level" | "deep" | "global"`), lazy children (`getChildren`),
 * a footer of commands (`CascaderFooter`, `CascaderAction`, `CascaderSubmenu`)
 * and chips for a multi-select (`CascaderChips`).
 *
 *   Cascader({ items, value: () => s.value, onValueChange: (v) => { s.value = v; } },
 *     CascaderTrigger({ "aria-label": "Attribute", render: Button({ variant: "outline" }) },
 *       CascaderValue({ placeholder: "Select an attribute" })),
 *     CascaderContent(CascaderPanel(
 *       CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(),
 *       CascaderList(CascaderItems()), CascaderStatus())))
 *
 * Parts are built before the root (qrp builds children first), so every part
 * is a deferred piece: the root hands it its controller, or the part finds it
 * through the qrp context of the element it was put in. `withCascader(fn)`
 * gives custom parts the same controller (`useCascaderSelection(cascader)` …).
 *
 * Ported from ReUI (https://reui.io/docs/components/cascader, MIT, Keenthemes).
 */

import { el, state, effect, derive, onChange, onDispose, untracked, batch, list, when, renderable, raw } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, controllable, uid, read } from "../utils/index.js";
import { layerWhen } from "../utils/layer.js";
import { Virtualizer, defaultRangeExtractor, elementScroll, observeElementOffset, observeElementRect } from "@tanstack/virtual-core";
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, Loader2Icon, MinusIcon, XIcon } from "../icons/index.js";

// --- constants ----------------------------------------------------------------

export const CASCADER_ROOT_KEY = "\u0000root";
export const CASCADER_MORE_PREFIX = "\u0000more:";
const SEARCH_KEY = "\u0000search";
// Word joiner. A polite region reads only MUTATIONS, so the cascader alternates it.
const ANNOUNCE_MARKER = "⁠";
const ANNOUNCE_DEBOUNCE = 150;
// Base UI marks a live region's first text for this long so Safari announces it.
const STATUS_MOUNT_MARK = 200;
const HOVER_EXPAND_DELAY = 150;
const PREFETCH_DELAY = 150;
const SEARCH_DEBOUNCE = 250;

export const CASCADER_LIST_HEIGHT_CLASS = "max-h-[min(var(--available-height,100vh),var(--cascader-max-height,24rem))]";
export const CASCADER_LIST_PAD_CLASS = "[--cascader-list-pad:4px]";
export const CASCADER_SCROLL_CLASS = "size-full min-h-0 **:data-[slot=scroll-area-viewport]:h-full **:data-[slot=scroll-area-viewport]:overscroll-contain **:data-[slot=scroll-area-viewport]:scroll-py-[max(var(--cascader-list-pad,4px),4px)]";
export const CASCADER_ROWS_CLASS = "p-(--cascader-list-pad,4px) data-empty:p-0";

const TRIGGER_ICON_CLASS = "text-muted-foreground size-4";
const TRIGGER_ICON_FALLBACK_CLASS = "[&_svg:not([class*='size-'])]:size-4";
const CHIPS_CLASS = "flex flex-wrap items-center border bg-clip-padding dark:bg-input/30 border-input focus-within:border-ring focus-within:ring-ring/50 has-aria-invalid:ring-destructive/20 dark:has-aria-invalid:ring-destructive/40 has-aria-invalid:border-destructive dark:has-aria-invalid:border-destructive/50 min-h-9 gap-1.5 rounded-md bg-transparent px-2.5 py-1.5 text-sm shadow-xs transition-[color,box-shadow] focus-within:ring-3 has-aria-invalid:ring-3 has-data-[slot=combobox-chip]:px-1.5";
const CHIP_CLASS = "text-foreground flex w-fit items-center justify-center gap-1 font-medium whitespace-nowrap bg-muted h-[calc(--spacing(5.5))] rounded-sm px-1.5 text-xs has-data-[slot=combobox-chip-remove]:pr-0";
const CHIP_REMOVE_CLASS = "opacity-50 hover:opacity-100 -ml-1";
const CONTENT_SURFACE_CLASS = "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 overflow-hidden ring-1 duration-100 ring-foreground/10 rounded-md shadow-md data-[side=inline-start]:slide-in-from-right-2 data-[side=inline-end]:slide-in-from-left-2";
const EMPTY_CLASS = "text-muted-foreground hidden w-full justify-center py-2 text-center group-data-empty/combobox-content:flex text-sm";

const ROW_INSET_CLASS = "[--cascader-row-inset:8px]";
const ROW_FLUSH_CLASS = "ps-[var(--cascader-row-inset,8px)]! pe-[var(--cascader-row-inset,8px)]!";
const ROW_GUTTER_CLASS = "ps-[var(--cascader-row-inset,8px)]! pe-[calc(var(--cascader-row-inset,8px)*2_+_16px)]!";
const INDICATOR_CLASS = "pointer-events-none absolute flex items-center justify-center size-4 end-[var(--cascader-row-inset,8px)]! rtl:right-auto!";
const ROW_THEME_CLASS = "data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=destructive]:data-highlighted:**:text-accent-foreground rounded-sm py-1.5 [&_svg:not([class*='size-'])]:size-4";
const ROW_SHELL_CLASS = `${ROW_THEME_CLASS} relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 ${ROW_INSET_CLASS}`;
const ROW_CLASS = `${ROW_SHELL_CLASS} gap-2 text-sm`;
const CASCADER_ACTION_INSET_CLASS = `${ROW_INSET_CLASS} ${ROW_FLUSH_CLASS}`;
export const CASCADER_ACTION_CLASS = `${ROW_SHELL_CLASS} text-sm ${ROW_FLUSH_CLASS} hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground cursor-pointer gap-2 transition-colors aria-disabled:pointer-events-none aria-disabled:opacity-50`;
const AFFORDANCE_BOX_CLASS = "flex size-5 shrink-0 items-center justify-center rounded-sm";
const AFFORDANCE_HOVER_CLASS = "transition-[background-color,box-shadow,color] hover:bg-background hover:text-foreground! hover:**:text-foreground! hover:shadow-xs";
const CHECKBOX_MARK_CLASS = "text-primary-foreground! **:text-primary-foreground!";
const INDICATOR_MARK_CLASS = "text-foreground! **:text-foreground!";
const CHECKBOX_CLASS = "border-input in-data-[selected]:bg-primary in-data-[selected]:border-primary in-data-[selected]:text-primary-foreground in-data-[indeterminate]:bg-primary in-data-[indeterminate]:border-primary in-data-[indeterminate]:text-primary-foreground flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors";
const LABEL_CLASS = `text-muted-foreground text-xs py-1.5 ${CASCADER_ACTION_INSET_CLASS} block truncate`;
const SEPARATOR_CLASS = "h-px bg-border my-1 mx-[calc(var(--cascader-list-pad,4px)*-1)]! shrink-0";
const COLUMN_PANEL_CLASS = `flex w-(--cascader-column-width) shrink-0 flex-col overscroll-contain not-first:w-[calc(var(--cascader-column-width)_+_1px)] not-first:border-border/60 not-first:border-s ${CASCADER_LIST_HEIGHT_CLASS}`;
const FLYOUT_SURFACE_CLASS = "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 max-h-72 overflow-hidden ring-1 duration-100 ring-foreground/10 rounded-md shadow-md";
const RETRY_CLASS = "text-foreground hover:bg-accent focus-visible:ring-ring/50 rounded-md px-2 py-0.5 font-medium outline-hidden transition-colors focus-visible:ring-2";
const COLUMN_RETRY_CLASS = "text-foreground hover:bg-accent focus-visible:ring-ring/50 rounded-md px-1 font-medium outline-hidden transition-colors focus-visible:ring-2";
// ScrollArea parts (stock shadcn slots, so these keep shadcn's classes; the
// viewport hides the native bar with `no-scrollbar`, as components/scroll-area does).
const SCROLL_VIEWPORT_CLASS = "size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 no-scrollbar";
const SCROLLBAR_CLASS = "flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent";
const SCROLL_THUMB_CLASS = "relative flex-1 rounded-full bg-border";
// Base UI hides the form value input like this.
const HIDDEN_INPUT_STYLE = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: -1px; position: absolute; top: 0px; left: 0px;";
const TAB_STOP_SELECTOR = "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex=\"-1\"])";
const TAB_SKIP_SELECTOR = "[data-slot=\"scroll-area-viewport\"]";
const TAB_HIDDEN_SELECTOR = "[hidden],[inert],[aria-hidden='true']";
const FOOTER_SWALLOWED_KEYS = ["Enter", " ", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];

// --- labels -------------------------------------------------------------------

const ROOT_LEVEL = "Top level";
const itemCount = (count) => `${count} ${count === 1 ? "item" : "items"}`;

export const CASCADER_LABELS = Object.freeze({
	search: (parentLabel) => (parentLabel ? `Search ${parentLabel}...` : "Search..."),
	back: "Back",
	loading: "Loading...",
	loadingMore: "Loading more...",
	loadMore: "Load more",
	error: "Could not load items.",
	retry: "Retry",
	empty: "No results found.",
	selectedCount: (count) => `${count} selected`,
	breadcrumbLabel: "Breadcrumb",
	chipsLabel: "Selected items",
	removeChip: (label) => `Remove ${label}`,
	pathSeparator: "/",
	rootLevel: ROOT_LEVEL,
	itemCount,
	branchAffordance: "submenu",
	selectedState: "selected",
	partiallySelectedState: "partially selected",
	columnsLabel: "Levels",
	actionsLabel: "Actions",
	submenuAffordance: "opens a menu",
	panelLabel: "Options",
	keyboardHint: (mode, dir) => {
		const open = dir === "rtl" ? "Left" : "Right";
		const back = dir === "rtl" ? "Right" : "Left";

		if(mode === "tree") {
			return `Use the ${open} Arrow key to expand and the ${back} Arrow key to collapse.`;
		}

		if(mode === "columns") {
			return `Use the ${open} Arrow key to open the next column and the ${back} Arrow key to go back.`;
		}

		return `Use the ${open} Arrow key to open a branch and the ${back} Arrow key to go back.`;
	},
	rootAnnouncement: (count) => `${ROOT_LEVEL}, ${itemCount(count)}`,
	expandedAnnouncement: (label, count) => `${label} expanded, ${itemCount(count)}`,
	collapsedAnnouncement: (label) => `${label} collapsed`,
	levelAnnouncement: (parentLabel, depth, count) => `${parentLabel}, level ${depth}, ${itemCount(count)}`,
	resultsAnnouncement: (count) => (count === 1 ? "1 result" : `${count} results`),
	maxReachedAnnouncement: (max) => `Selection limit of ${max} reached`,
	cascadeAnnouncement: (label, count, selecting) => `${label} ${selecting ? "selected" : "deselected"}, ${itemCount(count)} followed`,
	searchingAnnouncement: "Searching..."
});

/** Default labels with any overrides. */
export const resolveCascaderLabels = (labels) => (labels ? Object.assign({}, CASCADER_LABELS, labels) : CASCADER_LABELS);

const searchLabel = (labels, parentLabel) => (typeof labels.search === "function" ? labels.search(parentLabel) : labels.search);

// --- tree index ----------------------------------------------------------------

const depthFrom = (parentOf, value) => {
	const seen = new Set([value]);
	let depth = 0;
	let cursor = parentOf.get(value) ?? null;

	while(cursor !== null && !seen.has(cursor)) {
		seen.add(cursor);
		depth += 1;
		cursor = parentOf.get(cursor) ?? null;
	}

	return depth;
};

const pushChild = (childrenOf, key, node) => {
	const bucket = childrenOf.get(key);

	if(bucket) {
		bucket.push(node);
	} else {
		childrenOf.set(key, [node]);
	}
};

/**
 * Index a nested tree (or a flat list with `getParent`) by value.
 *
 * @param {Array} items
 * @param {Function} [getParent] (node) => parent value, for flat lists
 * @returns {{ byValue: Map, childrenOf: Map, parentOf: Map, depthOf: Map, roots: Array, all: Array }}
 */
export const buildCascaderIndex = (items, getParent) => {
	const byValue = new Map();
	const childrenOf = new Map();
	const parentOf = new Map();
	const depthOf = new Map();
	const all = [];
	const nodes = Array.from(raw(items) || []).map(raw).filter((node) => node !== null && node !== undefined);

	if(getParent) {
		nodes.forEach((node) => {
			if(!byValue.has(node.value)) {
				byValue.set(node.value, node);
				all.push(node);
			}
		});
		all.forEach((node) => {
			const rawParent = getParent(node);
			const parent = rawParent !== null && rawParent !== undefined && byValue.has(rawParent) ? rawParent : null;

			parentOf.set(node.value, parent);
			pushChild(childrenOf, parent ?? CASCADER_ROOT_KEY, node);
		});
		all.forEach((node) => depthOf.set(node.value, depthFrom(parentOf, node.value)));
	} else {
		const walk = (list, parent, depth) => {
			Array.from(raw(list) || []).map(raw).forEach((node) => {
				if(node === null || node === undefined || byValue.has(node.value)) {
					return;
				}

				byValue.set(node.value, node);
				parentOf.set(node.value, parent);
				depthOf.set(node.value, depth);
				all.push(node);
				pushChild(childrenOf, parent ?? CASCADER_ROOT_KEY, node);

				if(node.children && node.children.length) {
					walk(node.children, node.value, depth + 1);
				}
			});
		};

		walk(nodes, null, 0);
	}

	return { byValue, childrenOf, parentOf, depthOf, roots: childrenOf.get(CASCADER_ROOT_KEY) || [], all };
};

/** Merge loaded pages (`getChildren`) and detached search hits into an index. */
const mergeCascaderIndex = (base, pages, detached) => {
	if(pages.size === 0 && detached.size === 0) {
		return base;
	}

	const byValue = new Map(base.byValue);
	const childrenOf = new Map(base.childrenOf);
	const parentOf = new Map(base.parentOf);
	const depthOf = new Map(base.depthOf);
	const copied = new Set();
	const append = (key, node) => {
		if(!copied.has(key)) {
			childrenOf.set(key, (childrenOf.get(key) || []).slice());
			copied.add(key);
		}

		childrenOf.get(key).push(node);
	};
	const insert = (key, nodes) => nodes.forEach((node) => {
		if(byValue.has(node.value)) {
			return;
		}

		byValue.set(node.value, node);
		parentOf.set(node.value, key === CASCADER_ROOT_KEY ? null : key);
		append(key, node);

		if(node.children && node.children.length) {
			insert(node.value, node.children);
		}
	});

	pages.forEach((nodes, key) => insert(key, nodes));
	byValue.forEach((_node, value) => {
		if(!depthOf.has(value)) {
			depthOf.set(value, depthFrom(parentOf, value));
		}
	});

	const all = [];
	const visited = new Set();
	const walk = (nodes) => nodes.forEach((node) => {
		if(visited.has(node.value)) {
			return;
		}

		visited.add(node.value);
		all.push(node);
		walk(childrenOf.get(node.value) || []);
	});

	walk(childrenOf.get(CASCADER_ROOT_KEY) || []);
	byValue.forEach((node, value) => {
		if(!visited.has(value)) {
			visited.add(value);
			all.push(node);
		}
	});
	detached.forEach((node, value) => {
		if(!byValue.has(value)) {
			byValue.set(value, node);
		}
	});

	return { byValue, childrenOf, parentOf, depthOf, roots: childrenOf.get(CASCADER_ROOT_KEY) || [], all };
};

export const createCascaderMoreNode = (parentKey, loadedCount = 0) => ({ value: `${CASCADER_MORE_PREFIX}${parentKey}`, label: "", count: loadedCount });
export const isCascaderMoreNode = (node) => String(node.value).startsWith(CASCADER_MORE_PREFIX);
const moreParentOf = (node) => (isCascaderMoreNode(node) ? node.value.slice(CASCADER_MORE_PREFIX.length) : null);

export const getCascaderChildren = (index, parent) => index.childrenOf.get(parent ?? CASCADER_ROOT_KEY) || [];
export const isCascaderBranch = (index, node) => Boolean(node.hasChildren) || (index.childrenOf.get(node.value) || []).length > 0;
export const getCascaderCount = (index, node) => (typeof node.count === "number" ? node.count : (index.childrenOf.get(node.value) || []).length);

export const isCascaderDisabled = (index, node) => {
	const own = index.byValue.get(node.value);

	if(node.disabled || (own && own.disabled)) {
		return true;
	}

	const seen = new Set([node.value]);
	let cursor = index.parentOf.get(node.value) ?? null;

	while(cursor !== null && !seen.has(cursor)) {
		seen.add(cursor);

		const parent = index.byValue.get(cursor);

		if(parent && parent.disabled) {
			return true;
		}

		cursor = index.parentOf.get(cursor) ?? null;
	}

	return false;
};

export const isCascaderSelectable = (index, node, selectable) => {
	if(isCascaderMoreNode(node) || isCascaderDisabled(index, node)) {
		return false;
	}

	if(typeof selectable === "function") {
		return Boolean(selectable(node));
	}

	if(selectable === "any") {
		return true;
	}

	return !isCascaderBranch(index, node);
};

/** The chain of nodes from a root down to `value` (inclusive). */
export const getCascaderPath = (index, value) => {
	const chain = [];
	const seen = new Set();
	let cursor = value ?? null;

	while(cursor !== null && !seen.has(cursor)) {
		seen.add(cursor);

		const node = index.byValue.get(cursor);

		if(!node) {
			break;
		}

		chain.push(node);
		cursor = index.parentOf.get(cursor) ?? null;
	}

	return chain.reverse();
};

const fold = (text) => String(text).toLocaleLowerCase();
const normalizeQuery = (query) => fold(String(query || "").trim());

export const matchesCascaderQuery = (node, normalized) => {
	if(!normalized) {
		return true;
	}

	return fold(node.label ?? "").includes(normalized) || (node.keywords || []).some((keyword) => fold(keyword).includes(normalized));
};

const filterLevel = (nodes, query, matches) => {
	const normalized = normalizeQuery(query);

	return normalized ? nodes.filter((node) => (matches || matchesCascaderQuery)(node, normalized)) : nodes;
};

const searchDeep = (index, query, within, matches) => {
	const normalized = normalizeQuery(query);

	if(!normalized) {
		return [];
	}

	const isWithin = (node) => {
		if(within === null || within === undefined) {
			return true;
		}

		return getCascaderPath(index, node.value).slice(0, -1).some((ancestor) => ancestor.value === within);
	};

	return index.all.filter((node) => (matches || matchesCascaderQuery)(node, normalized) && isWithin(node)).slice(0, 200);
};

const listedValues = (index) => {
	const seen = new Set();
	const walk = (nodes) => nodes.forEach((node) => {
		if(!seen.has(node.value)) {
			seen.add(node.value);
			walk(index.childrenOf.get(node.value) || []);
		}
	});

	walk(index.roots);

	return seen;
};

const withMoreRow = (rows, more) => rows.concat([more]);

/** Rows of a tree with `expanded` branches open, depth-first. */
export const flattenCascaderTree = (index, expanded, sentinels) => {
	const rows = [];
	const walk = (nodes, parentKey, depth) => {
		const items = sentinels && sentinels.has(parentKey) ? withMoreRow(nodes, createCascaderMoreNode(parentKey, nodes.length)) : nodes;

		items.forEach((node, i) => {
			if(isCascaderMoreNode(node)) {
				rows.push({ node, depth, branch: false, expanded: false, setSize: items.length, posInSet: i + 1 });
				return;
			}

			const branch = isCascaderBranch(index, node);
			const isExpanded = branch && expanded.has(node.value);

			rows.push({ node, depth, branch, expanded: isExpanded, setSize: items.length, posInSet: i + 1 });

			if(isExpanded) {
				walk(index.childrenOf.get(node.value) || [], node.value, depth + 1);
			}
		});
	};

	walk(index.roots, CASCADER_ROOT_KEY, 0);

	return rows;
};

/** Shorten a path to `maxSegments`, hiding the middle (or the start) behind an ellipsis. */
export const collapseCascaderPath = (path, options = {}) => {
	const maxSegments = options.maxSegments === undefined ? 3 : options.maxSegments;
	const collapse = options.collapse || "middle";
	const asNodes = (nodes) => nodes.map((node) => ({ type: "node", node }));

	if(collapse === "none" || maxSegments <= 0 || path.length <= maxSegments) {
		return asNodes(path);
	}

	if(collapse === "start") {
		return [{ type: "ellipsis", hidden: path.slice(0, path.length - maxSegments) }].concat(asNodes(path.slice(path.length - maxSegments)));
	}

	const tailCount = maxSegments - 1;
	const hidden = path.slice(1, path.length - tailCount);

	if(hidden.length === 0) {
		return asNodes(path);
	}

	return asNodes(path.slice(0, 1)).concat([{ type: "ellipsis", hidden }], asNodes(path.slice(path.length - tailCount)));
};

const selectionChildren = (index) => {
	const map = new Map();

	index.parentOf.forEach((parent, value) => {
		const node = index.byValue.get(value);

		if(node) {
			pushChild(map, parent ?? CASCADER_ROOT_KEY, node);
		}
	});

	return map;
};

const collectSubtree = (index, value) => {
	const root = index.byValue.get(value);

	if(!root) {
		return [];
	}

	const childrenOf = selectionChildren(index);
	const out = [];
	const seen = new Set();
	const walk = (node) => {
		if(seen.has(node.value)) {
			return;
		}

		seen.add(node.value);
		out.push(node);
		(childrenOf.get(node.value) || []).forEach(walk);
	};

	walk(root);

	return out;
};

/** Select or deselect `value` with its whole subtree, then settle every ancestor. */
export const applyCascadeSelection = (index, selected, value, select, isSelectable = () => true) => {
	const next = new Set(selected);
	const subtree = collectSubtree(index, value);
	const childrenOf = selectionChildren(index);

	if(subtree.length === 0) {
		if(select) {
			next.add(value);
		} else {
			next.delete(value);
		}
	}

	subtree.filter((node) => node.value === value || isSelectable(node)).forEach((node) => {
		if(select) {
			next.add(node.value);
		} else {
			next.delete(node.value);
		}
	});

	const seen = new Set([value]);
	let cursor = index.parentOf.get(value) ?? null;

	while(cursor !== null && !seen.has(cursor)) {
		seen.add(cursor);

		const parent = index.byValue.get(cursor);
		const selectable = (childrenOf.get(cursor) || []).filter((child) => isSelectable(child));
		const full = selectable.length > 0 && selectable.every((child) => next.has(child.value)) && Boolean(parent) && isSelectable(parent);

		if(full) {
			next.add(cursor);
		} else {
			next.delete(cursor);
		}

		cursor = index.parentOf.get(cursor) ?? null;
	}

	return Array.from(next);
};

/** How many selected values sit under each ancestor. */
export const getCascaderSelectedDescendants = (index, selected) => {
	const counts = new Map();

	selected.forEach((value) => {
		const seen = new Set([value]);
		let cursor = index.parentOf.get(value) ?? null;

		while(cursor !== null && !seen.has(cursor)) {
			seen.add(cursor);
			counts.set(cursor, (counts.get(cursor) || 0) + 1);
			cursor = index.parentOf.get(cursor) ?? null;
		}
	});

	return counts;
};

/** Selected values for chips: all, only the topmost ("parent"), or only the deepest ("child"). */
export const getCascaderCheckedValues = (index, selected, strategy) => {
	if(strategy === "all") {
		return selected;
	}

	const set = new Set(selected);

	if(strategy === "parent") {
		return selected.filter((value) => {
			const parent = index.parentOf.get(value);

			return parent === null || parent === undefined || !set.has(parent);
		});
	}

	const withSelectedChild = new Set(selected.map((value) => index.parentOf.get(value)).filter((parent) => parent !== null && parent !== undefined));

	return selected.filter((value) => !withSelectedChild.has(value));
};

const ambiguousLabels = (nodes) => {
	const firstByLabel = new Map();
	const ambiguous = new Set();

	nodes.forEach((node) => {
		if(!firstByLabel.has(node.label)) {
			firstByLabel.set(node.label, node.value);
			return;
		}

		ambiguous.add(node.value);
		ambiguous.add(firstByLabel.get(node.label));
	});

	return ambiguous;
};

const toArray = (value) => {
	const plain = raw(value);

	if(plain === null || plain === undefined) {
		return [];
	}

	if(Array.isArray(plain)) {
		return plain.filter((entry) => entry !== "");
	}

	return plain === "" ? [] : [plain];
};

const isRtl = (element) => {
	const explicit = element.closest("[dir]");
	const dir = explicit ? String(explicit.getAttribute("dir")).toLowerCase() : "";

	if(dir === "rtl" || dir === "ltr") {
		return dir === "rtl";
	}

	return typeof getComputedStyle === "function" && getComputedStyle(element).direction === "rtl";
};

const tabStops = (panel) => Array.from(panel.querySelectorAll(TAB_STOP_SELECTOR))
	.filter((stop) => stop.getAttribute("tabindex") !== "-1" && !stop.matches(TAB_SKIP_SELECTOR) && !stop.closest(TAB_HIDDEN_SELECTOR));

const footerStops = (scope) => {
	const footer = scope.matches("[data-slot=\"cascader-footer\"]") ? scope : scope.querySelector("[data-slot=\"cascader-footer\"]");

	return footer ? tabStops(footer) : [];
};

const focusHome = (from) => {
	const panel = from.closest("[data-slot=\"cascader-panel\"]");
	const home = (panel && panel.querySelector("[data-slot=\"cascader-input\"]")) || from.closest("[data-slot=\"cascader-content\"]") || panel;

	if(home && home === panel && !home.hasAttribute("tabindex")) {
		home.setAttribute("tabindex", "-1");
	}

	if(home) {
		home.focus();
	}
};

/** The page's next tab stop after `from`, outside the popup. */
const pageStopAfter = (from, popup) => Array.from(document.querySelectorAll(TAB_STOP_SELECTOR))
	.filter((node) => node !== from && !(popup && popup.contains(node)) && !node.closest(TAB_HIDDEN_SELECTOR) && node.getClientRects().length > 0)
	.find((node) => from.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) || null;

const tabTarget = (panel, from, backwards) => {
	const stops = tabStops(panel);

	if(stops.length === 0 || !from) {
		return null;
	}

	const index = stops.indexOf(from);

	if(index !== -1) {
		return stops[index + (backwards ? -1 : 1)] || null;
	}

	if(backwards) {
		return stops.slice().reverse().find((stop) => from.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_PRECEDING) || null;
	}

	return stops.find((stop) => from.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING) || null;
};

// --- deferred parts ---------------------------------------------------------------

/** The Cascader controller its parts read. */
const CascaderContext = createContext(null);
const PART = Symbol("qrp-shadcdn.cascader.part");

/**
 * A part that needs the controller: the root (or a parent part) calls
 * `build(cascader)` directly; anywhere else it renders once the controller is
 * found through the element it was put in.
 */
// Elements holding a deferred part that is still looking for its controller.
const waiting = new Set();

const deferred = (build) => {
	const piece = { [PART]: build };

	piece[renderable] = (parent) => {
		waiting.add(parent);

		return when(() => CascaderContext.read(parent), (cascader) => {
			waiting.delete(parent);

			return build(cascader);
		})[renderable](parent);
	};

	return piece;
};

/**
 * A thunk child that also works inside an array (qrp binds a function only as
 * a direct child of el(); nested in an array it would be stringified).
 */
const reactiveChild = (thunk) => ({
	[renderable]: (parent) => {
		parent.append(...el("div", {}, thunk).childNodes);
	}
});

/** Build deferred children against a controller; plain elements get it through context. */
const resolve = (cascader, child) => {
	if(child === null || child === undefined || child === false || child === true) {
		return null;
	}

	if(Array.isArray(child)) {
		return child.map((entry) => resolve(cascader, entry));
	}

	if(child[PART]) {
		return child[PART](cascader);
	}

	if(typeof child === "function") {
		return reactiveChild(() => resolve(cascader, child()));
	}

	// Only an element with a part inside still waiting gets the controller (a
	// provide re-runs every context reader, so plain content skips it).
	if(child instanceof Element && Array.from(waiting).some((node) => child === node || child.contains(node))) {
		CascaderContext.provide(child, cascader);
	}

	return child;
};

/**
 * A custom part with the controller in hand: `withCascader((cascader) => …)`.
 *
 * @param {Function} render (cascader) => Renderable
 * @returns {object} a renderable piece
 */
export const withCascader = (render) => deferred((cascader) => resolve(cascader, render(cascader)));

/** A fresh copy of an icon given as data (a node can only live in one place). */
const iconNode = (icon) => {
	if(icon === null || icon === undefined || icon === false) {
		return null;
	}

	if(typeof icon === "function") {
		return icon();
	}

	if(icon instanceof Node) {
		return icon.cloneNode(true);
	}

	if(Array.isArray(icon)) {
		return icon.map(iconNode);
	}

	return icon;
};

/** A memoised reactive computation whose result is never proxied. */
const computed = (fn) => {
	const box = derive(() => Object.freeze({ v: fn() }));

	return () => box.value.v;
};

// --- the controller -----------------------------------------------------------

const ROOT_PROPS = ["items", "getParent", "getChildren", "onSearch", "searchDebounce", "loadKey", "prefetch", "onLoadError",
	"value", "bind", "defaultValue", "onValueChange", "multiple", "selectable", "indicator", "cascade", "max", "mode", "expandTrigger",
	"path", "defaultPath", "onPathChange", "expanded", "defaultExpanded", "onExpandedChange", "open", "defaultOpen", "onOpenChange",
	"closeOnSelect", "inputValue", "defaultInputValue", "onInputValueChange", "searchScope", "filter", "revealSelected", "maxHeight",
	"virtualize", "virtualizeThreshold", "estimateRowSize", "overscan", "labels", "renderItem", "renderLabel", "disabled", "name",
	"form", "id", "required", "readOnly", "invalid", "inline"];

const NO_LOAD_STATE = Object.freeze({ loading: false, error: false, hasMore: false });

/**
 * Lazy children (`getChildren`) and server search (`onSearch`): pages, load
 * states and in-flight requests per level. Plain Maps, published through
 * `s.loadVersion` so computations that read them re-run.
 */
const createLoader = (own, s, baseIndex) => {
	const pages = new Map();
	const states = new Map();
	const detached = new Map();
	const known = new Map();
	const controllers = new Map();
	const inflight = new Map();
	const moreLatch = new Map();
	const requestIds = new Map();
	const timers = { prefetch: null, search: null };
	const search = { query: null, results: [], loading: false, error: false };
	let epoch = 0;

	const publish = () => {
		s.loadVersion += 1;
	};
	const setState = (key, update) => {
		states.set(key, Object.assign({}, states.get(key) || NO_LOAD_STATE, update));
		publish();
	};
	const remember = (nodes) => nodes.forEach((node) => {
		known.set(node.value, node);

		if(node.children && node.children.length) {
			remember(node.children);
		}
	});
	const abortKey = (key) => {
		const controller = controllers.get(key);

		if(controller) {
			controllers.delete(key);
			inflight.delete(key);
			controller.abort();
		}
	};
	const runLoad = (key, reason, cursor, append) => {
		if(!own.getChildren) {
			return;
		}

		const signature = `${append ? "1" : "0"}:${cursor ?? ""}`;

		if(inflight.get(key) === signature) {
			return;
		}

		abortKey(key);

		const controller = new AbortController();
		const requestId = (requestIds.get(key) || 0) + 1;
		const startEpoch = epoch;
		const node = key === CASCADER_ROOT_KEY ? null : (baseIndex().byValue.get(key) || known.get(key) || { value: key, label: key });
		const stale = () => controller.signal.aborted || startEpoch !== epoch || requestId !== requestIds.get(key);
		const settle = () => {
			if(inflight.get(key) === signature) {
				inflight.delete(key);
			}

			if(controllers.get(key) === controller) {
				controllers.delete(key);
			}
		};

		controllers.set(key, controller);
		inflight.set(key, signature);
		requestIds.set(key, requestId);
		setState(key, { loading: true, error: false });

		Promise.resolve()
			.then(() => own.getChildren(node, { signal: controller.signal, cursor, reason }))
			.then((result) => {
				settle();

				if(stale()) {
					return;
				}

				const items = Array.from(raw(Array.isArray(result) ? result : result.items) || []).map(raw);
				const nextCursor = Array.isArray(result) ? undefined : result.nextCursor;
				const hasMore = Array.isArray(result) ? false : (result.hasMore ?? nextCursor !== undefined);
				const previous = append ? (pages.get(key) || []) : [];
				const seen = new Set(previous.map((entry) => entry.value));

				if(!append) {
					moreLatch.delete(key);
				}

				remember(items);
				pages.set(key, previous.concat(items.filter((item) => !seen.has(item.value))));
				states.set(key, { loading: false, error: false, hasMore, cursor: nextCursor });
				publish();
			})
			.catch((error) => {
				settle();

				if(stale()) {
					return;
				}

				setState(key, { loading: false, error: true });

				if(own.onLoadError) {
					own.onLoadError(error, { parent: key === CASCADER_ROOT_KEY ? null : key, reason });
				}
			});
	};

	const loader = {
		active: () => typeof own.getChildren === "function",
		pages,
		detached,
		state: (key) => {
			s.loadVersion;

			return states.get(key) || null;
		},
		states: () => {
			s.loadVersion;

			return states;
		},
		ensureLevel: (key, reason) => {
			if(!own.getChildren || states.has(key) || baseIndex().childrenOf.has(key)) {
				return;
			}

			runLoad(key, reason, undefined, false);
		},
		loadMore: (key) => {
			const current = states.get(key);

			if(!own.getChildren || !current || current.loading || !current.hasMore) {
				return;
			}

			const signature = `${(pages.get(key) || []).length}:${current.cursor ?? ""}`;

			if(moreLatch.get(key) === signature) {
				return;
			}

			moreLatch.set(key, signature);
			runLoad(key, "more", current.cursor, true);
		},
		retryLevel: (key) => {
			const current = states.get(key);

			if(!own.getChildren || !current || !current.error) {
				return;
			}

			const loaded = (pages.get(key) || []).length;

			moreLatch.delete(key);
			runLoad(key, "retry", loaded > 0 ? current.cursor : undefined, loaded > 0);
		},
		invalidateLevel: (value) => {
			const key = value ?? CASCADER_ROOT_KEY;

			abortKey(key);
			requestIds.set(key, (requestIds.get(key) || 0) + 1);
			moreLatch.delete(key);

			if(states.has(key) || pages.has(key)) {
				states.delete(key);
				pages.delete(key);
				publish();
			}
		},
		prefetchNode: (node) => {
			if(!own.prefetch || !own.getChildren || !node || isCascaderMoreNode(node) || !node.hasChildren || states.has(node.value)) {
				return;
			}

			clearTimeout(timers.prefetch);
			timers.prefetch = setTimeout(() => {
				timers.prefetch = null;
				loader.ensureLevel(node.value, "prefetch");
			}, PREFETCH_DELAY);
		},
		/** Abort what an open panel asked for once it closes. */
		cancelPanel: () => {
			const keys = Array.from(controllers.keys());

			keys.forEach((key) => {
				controllers.get(key).abort();
				controllers.delete(key);

				const current = states.get(key);

				if(current && current.loading) {
					if((pages.get(key) || []).length > 0) {
						states.set(key, Object.assign({}, current, { loading: false }));
					} else {
						states.delete(key);
					}
				}
			});
			inflight.clear();
			clearTimeout(timers.prefetch);

			if(search.loading) {
				search.loading = false;
			}

			if(keys.length) {
				publish();
			}
		},
		reset: () => {
			epoch += 1;
			controllers.forEach((controller) => controller.abort());
			controllers.clear();
			inflight.clear();
			moreLatch.clear();
			known.clear();
			pages.clear();
			states.clear();
			detached.clear();
			Object.assign(search, { query: null, results: [], loading: false, error: false });
			publish();
		},
		runSearch: (text, path) => {
			if(!own.onSearch) {
				return;
			}

			abortKey(SEARCH_KEY);

			const controller = new AbortController();
			const requestId = (requestIds.get(SEARCH_KEY) || 0) + 1;
			const startEpoch = epoch;
			const stale = () => controller.signal.aborted || startEpoch !== epoch || requestId !== requestIds.get(SEARCH_KEY);

			controllers.set(SEARCH_KEY, controller);
			requestIds.set(SEARCH_KEY, requestId);
			Object.assign(search, { query: text, loading: true, error: false });
			publish();

			Promise.resolve()
				.then(() => own.onSearch(text, { signal: controller.signal, path }))
				.then((result) => {
					if(controllers.get(SEARCH_KEY) === controller) {
						controllers.delete(SEARCH_KEY);
					}

					if(stale()) {
						return;
					}

					const items = Array.from(raw(Array.isArray(result) ? result : result.items) || []).map(raw);

					remember(items);
					items.forEach((item) => detached.set(item.value, item));
					Object.assign(search, { query: text, results: items, loading: false, error: false });
					publish();
				})
				.catch((error) => {
					if(controllers.get(SEARCH_KEY) === controller) {
						controllers.delete(SEARCH_KEY);
					}

					if(stale()) {
						return;
					}

					Object.assign(search, { query: text, loading: false, error: true });
					publish();

					if(own.onLoadError) {
						own.onLoadError(error, { parent: null, reason: "search" });
					}
				});
		},
		scheduleSearch: (text, path) => {
			clearTimeout(timers.search);
			abortKey(SEARCH_KEY);

			if(!text) {
				if(search.query !== null) {
					Object.assign(search, { query: null, results: [], loading: false, error: false });
					publish();
				}

				return;
			}

			timers.search = setTimeout(() => loader.runSearch(text, path), own.searchDebounce === undefined ? SEARCH_DEBOUNCE : own.searchDebounce);
		},
		searchResults: (trimmed) => {
			s.loadVersion;

			if(!own.onSearch || !trimmed) {
				return null;
			}

			return search.query === trimmed ? search.results : [];
		},
		searchState: (trimmed) => {
			s.loadVersion;

			if(!own.onSearch || !trimmed) {
				return null;
			}

			const settled = search.query === trimmed;

			return { loading: !settled || search.loading, error: settled && search.error, hasMore: false };
		},
		dispose: () => {
			controllers.forEach((controller) => controller.abort());
			clearTimeout(timers.prefetch);
			clearTimeout(timers.search);
		}
	};

	return loader;
};

/**
 * Build the controller every part reads.
 *
 * @param {object} props Cascader props (see `Cascader`)
 * @returns {object} the cascader controller
 */
const createCascader = (props) => {
	const [own] = pick(props, ROOT_PROPS);
	const mode = own.mode || "drill";
	const multiple = Boolean(own.multiple);
	const cascade = Boolean(own.cascade);
	const selectable = own.selectable || "leaf";
	const indicator = own.indicator !== false;
	const searchScope = own.searchScope || "level";
	const closeOnSelect = own.closeOnSelect !== false;
	const revealSelected = own.revealSelected !== false;
	const inline = Boolean(own.inline);
	const labels = resolveCascaderLabels(own.labels);
	const baseId = uid("cascader");
	const s = state({
		highlight: null,
		pointer: false,
		seq: 0,
		toggled: null,
		notice: null,
		announced: "",
		loadVersion: 0,
		pending: null,
		touched: false,
		flyouts: 0,
		rowsVersion: 0,
		virtualized: false
	});

	const value = controllable(own.bind || own.value, own.defaultValue !== undefined ? own.defaultValue : (multiple ? [] : ""));
	const reasons = { path: "external", open: "none" };
	const path = controllable(own.path, own.defaultPath || [], (next) => {
		if(own.onPathChange) {
			own.onPathChange(next, { reason: reasons.path });
		}
	});
	const expandedList = controllable(own.expanded, own.defaultExpanded || [], own.onExpandedChange);
	const open = controllable(own.open, Boolean(own.defaultOpen), (next) => {
		if(own.onOpenChange) {
			own.onOpenChange(next, { reason: reasons.open });
		}
	});
	const query = controllable(own.inputValue, own.defaultInputValue || "", own.onInputValueChange);

	const pathList = () => Array.from(raw(path.get()) || []);
	const expandedValues = () => Array.from(raw(expandedList.get()) || []);
	const queryText = () => String(query.get() ?? "");
	const isOpen = () => Boolean(open.get());
	const enabled = () => isOpen() || inline;
	const selectedValues = computed(() => toArray(value.get()));
	const baseIndex = computed(() => buildCascaderIndex(read(own.items), own.getParent));
	const loader = createLoader(own, s, baseIndex);
	const index = computed(() => {
		s.loadVersion;

		return mergeCascaderIndex(baseIndex(), loader.pages, loader.detached);
	});

	const setPath = (next, reason) => {
		const resolved = typeof next === "function" ? next(pathList()) : next;

		reasons.path = reason || "external";

		try {
			path.set(resolved);
		} finally {
			reasons.path = "external";
		}
	};
	const setQuery = (next) => {
		if(queryText() !== next) {
			query.set(next);
		}
	};

	const currentParentValue = () => {
		const list = pathList();

		return list.length ? list[list.length - 1] : null;
	};
	const currentParent = () => {
		const parent = currentParentValue();

		return parent === null ? null : (index().byValue.get(parent) || null);
	};
	const currentLevelKey = () => currentParentValue() ?? CASCADER_ROOT_KEY;
	const trimmedQuery = () => queryText().trim();
	const needsChildren = (node) => {
		if(!loader.active()) {
			return false;
		}

		const current = loader.state(node.value);

		if(current) {
			return current.loading || current.error;
		}

		return !baseIndex().childrenOf.has(node.value);
	};
	const needsMoreRow = (key, childCount) => {
		const current = loader.state(key);

		if(!current) {
			return false;
		}

		if(childCount > 0) {
			return current.hasMore || current.loading || current.error;
		}

		return mode === "tree" && (current.loading || current.error);
	};

	const isDeepSearching = () => (searchScope === "deep" || searchScope === "global") && trimmedQuery().length > 0 && mode !== "tree";
	const deepResults = computed(() => {
		const remote = loader.searchResults(mode === "tree" ? "" : trimmedQuery());

		if(remote) {
			return remote;
		}

		if(!isDeepSearching()) {
			return null;
		}

		return searchDeep(index(), queryText(), searchScope === "global" ? null : currentParentValue(), own.filter);
	});
	const levelItems = computed(() => filterLevel(getCascaderChildren(index(), currentParentValue()), queryText(), own.filter));
	const levelRendered = computed(() => {
		const deep = deepResults();

		if(deep) {
			return deep;
		}

		const items = levelItems();

		return needsMoreRow(currentLevelKey(), items.length) ? withMoreRow(items, createCascaderMoreNode(currentLevelKey(), items.length)) : items;
	});
	const columns = computed(() => {
		if(mode !== "columns") {
			return [];
		}

		const list = pathList();

		return Array.from({ length: list.length + 1 }, (_, depth) => {
			const parentValue = depth === 0 ? null : list[depth - 1];
			const parent = parentValue === null ? null : (index().byValue.get(parentValue) || null);
			const active = depth === list.length;
			const key = parentValue ?? CASCADER_ROOT_KEY;
			const children = getCascaderChildren(index(), parentValue);
			const items = active
				? levelRendered()
				: (needsMoreRow(key, children.length) ? withMoreRow(children, createCascaderMoreNode(key, children.length)) : children);

			return { parent, depth, activeValue: list[depth] ?? null, active, items };
		});
	});
	const expanded = computed(() => new Set(expandedValues()));
	const treeRows = computed(() => {
		if(mode !== "tree") {
			return [];
		}

		const tree = index();
		const open = expanded();
		const sentinels = new Set([CASCADER_ROOT_KEY].concat(Array.from(open))
			.filter((key) => needsMoreRow(key, (tree.childrenOf.get(key) || []).length)));
		const rows = flattenCascaderTree(tree, open, sentinels.size ? sentinels : null);
		const normalized = normalizeQuery(queryText());

		if(!normalized) {
			return rows;
		}

		const keep = new Set();
		const listed = listedValues(tree);

		tree.all.filter((node) => listed.has(node.value) && (own.filter ? own.filter(node, normalized) : matchesCascaderQuery(node, normalized)))
			.forEach((node) => getCascaderPath(tree, node.value).forEach((ancestor) => keep.add(ancestor.value)));

		return flattenCascaderTree(tree, new Set(Array.from(open).concat(Array.from(keep)))).filter((row) => keep.has(row.node.value));
	});
	const rendered = computed(() => (mode === "tree" ? treeRows().map((row) => row.node) : levelRendered()));
	const renderedByValue = computed(() => new Map(rendered().map((node) => [node.value, node])));

	const isBranch = (node) => isCascaderBranch(index(), node);
	const isSelectable = (node) => isCascaderSelectable(index(), node, selectable);
	const isDisabled = (node) => isCascaderDisabled(index(), node);
	const selectedSet = computed(() => new Set(selectedValues()));
	const isSelected = (node) => selectedSet().has(node.value);
	const selectedDescendants = computed(() => getCascaderSelectedDescendants(index(), selectedValues()));
	const selectedDescendantCount = (node) => selectedDescendants().get(node.value) || 0;
	const indeterminate = computed(() => {
		if(!cascade || !multiple) {
			return new Set();
		}

		const selected = selectedSet();

		return new Set(Array.from(selectedDescendants()).filter(([valueKey, count]) => count > 0 && !selected.has(valueKey)).map(([valueKey]) => valueKey));
	});
	const isIndeterminate = (node) => indeterminate().has(node.value);
	const resolveNode = (nodeValue) => index().byValue.get(nodeValue) || renderedByValue().get(nodeValue) || { value: nodeValue, label: nodeValue };

	// --- announcements ---

	const bump = (toggled) => {
		batch(() => {
			s.seq += 1;
			s.toggled = toggled;
			s.notice = null;
		});
	};
	const notice = (text) => {
		batch(() => {
			s.seq += 1;
			s.toggled = null;
			s.notice = text;
		});
	};
	const announcementTarget = () => {
		if(!enabled()) {
			return { text: "", defer: false };
		}

		const nodes = rendered();
		const marker = ANNOUNCE_MARKER.repeat(s.seq % 2);

		if(s.notice) {
			return { text: `${s.notice}${marker}`, defer: false };
		}

		const tree = index();
		const toggled = mode === "tree" && s.toggled ? (tree.byValue.get(s.toggled) || null) : null;
		const pendingState = s.pending ? loader.state(s.pending.value) : null;
		const levelState = trimmedQuery() ? loader.searchState(mode === "tree" ? "" : trimmedQuery()) : loader.state(currentLevelKey());
		const hasRows = nodes.some((node) => !isCascaderMoreNode(node));
		const matches = () => {
			const deep = deepResults();

			if(deep) {
				return deep.length;
			}

			const normalized = normalizeQuery(queryText());

			return nodes.filter((node) => !isCascaderMoreNode(node) && (own.filter || matchesCascaderQuery)(node, normalized)).length;
		};
		const parent = currentParent();
		let text = "";
		let defer = false;

		if(pendingState && pendingState.error) {
			text = labels.error;
		} else if(s.pending) {
			text = labels.loading;
		} else if(levelState && levelState.error) {
			text = labels.error;
		} else if(levelState && levelState.loading) {
			if(trimmedQuery()) {
				text = labels.searchingAnnouncement;
			} else {
				text = hasRows ? labels.loadingMore : labels.loading;
			}
		} else if(trimmedQuery()) {
			const count = matches();

			text = count === 0 ? labels.empty : labels.resultsAnnouncement(count);
			defer = true;
		} else if(toggled) {
			text = expanded().has(toggled.value)
				? labels.expandedAnnouncement(toggled.label, getCascaderCount(tree, toggled))
				: labels.collapsedAnnouncement(toggled.label);
		} else if(parent) {
			text = labels.levelAnnouncement(parent.label, pathList().length + 1, nodes.length);
		} else {
			text = labels.rootAnnouncement(nodes.length);
		}

		return { text: `${text}${marker}`, defer };
	};

	// --- navigation ---

	const pushLevel = (nodeValue) => {
		batch(() => {
			setPath((prev) => prev.concat([nodeValue]), "drill");
			setQuery("");
			bump(null);
		});
	};
	const popLevel = () => {
		batch(() => {
			setPath((prev) => (prev.length ? prev.slice(0, -1) : prev), "back");
			setQuery("");
			s.pending = null;
			bump(null);
		});
	};
	const goToDepth = (depth) => {
		batch(() => {
			setPath((prev) => prev.slice(0, Math.max(0, depth)), "breadcrumb");
			setQuery("");
			s.pending = null;
			bump(null);
		});
	};
	const goToLevelAt = (nodeValue, depth) => {
		batch(() => {
			setPath((prev) => prev.slice(0, Math.max(0, depth)).concat([nodeValue]), "drill");
			setQuery("");
			bump(null);
		});
	};
	const goToTrail = (trail) => {
		const current = pathList();
		const stays = trail.length === current.length && trail.every((entry, i) => entry === current[i]);

		batch(() => {
			if(stays) {
				s.highlight = null;
			} else {
				setPath(trail, "drill");
			}

			setQuery("");
			bump(null);
		});
	};
	const toggleExpanded = (nodeValue) => {
		const list = expandedValues();

		batch(() => {
			expandedList.set(list.includes(nodeValue) ? list.filter((entry) => entry !== nodeValue) : list.concat([nodeValue]));
			bump(nodeValue);
		});
	};
	const requestChildren = (node, pending) => {
		s.pending = pending;
		loader.retryLevel(node.value);
		loader.ensureLevel(node.value, "level");
		bump(null);
	};
	const navigateAt = (node, depth) => {
		if(isDisabled(node)) {
			return;
		}

		if(mode === "tree") {
			toggleExpanded(node.value);
			return;
		}

		if(needsChildren(node)) {
			requestChildren(node, { value: node.value, kind: "at", depth });
			return;
		}

		goToLevelAt(node.value, depth);
	};
	const navigate = (node) => {
		if(isDisabled(node)) {
			return;
		}

		if(mode === "tree") {
			if(!expanded().has(node.value) && needsChildren(node)) {
				requestChildren(node, { value: node.value, kind: "expand", depth: 0 });
				return;
			}

			toggleExpanded(node.value);
			return;
		}

		if(deepResults()) {
			const trail = getCascaderPath(index(), node.value).map((entry) => entry.value);

			if(needsChildren(node)) {
				requestChildren(node, { value: node.value, kind: "trail", trail });
				return;
			}

			goToTrail(trail);
			return;
		}

		if(needsChildren(node)) {
			requestChildren(node, { value: node.value, kind: "push", depth: 0 });
			return;
		}

		pushLevel(node.value);
	};

	// A requested level finished loading: finish the navigation it was for.
	effect(() => {
		const pending = s.pending;

		if(!pending) {
			return;
		}

		const current = loader.state(pending.value);

		if(!current || current.loading || current.error) {
			return;
		}

		untracked(() => {
			s.pending = null;

			const target = index().byValue.get(pending.value);

			if(target && isDisabled(target)) {
				return;
			}

			if(pending.kind === "expand") {
				toggleExpanded(pending.value);
			} else if(pending.kind === "trail") {
				goToTrail(pending.trail);
			} else if(pending.kind === "at") {
				goToLevelAt(pending.value, pending.depth);
			} else {
				pushLevel(pending.value);
			}
		});
	});

	// --- selection ---

	const emitSelection = (nextValues, node, reason) => {
		const current = selectedValues();
		const unchanged = nextValues.length === current.length && nextValues.every((entry, i) => entry === current[i]);

		if(unchanged) {
			return;
		}

		const next = multiple ? nextValues : (nextValues[0] ?? "");

		value.set(next);

		if(own.onValueChange) {
			const chain = node ? getCascaderPath(index(), node.value) : [];

			own.onValueChange(next, {
				node,
				path: node ? (chain.length ? chain : [node]) : [],
				nodes: nextValues.map(resolveNode),
				reason
			});
		}
	};
	const setSelection = (values, reason) => {
		const current = selectedValues();
		const before = new Set(current);
		const after = new Set(values);
		const added = values.find((entry) => !before.has(entry));
		const removed = current.find((entry) => !after.has(entry));

		if(reason === "clear") {
			emitSelection(values, null, "clear");
		} else if(added !== undefined) {
			emitSelection(values, resolveNode(added), reason || "select");
		} else if(removed !== undefined) {
			emitSelection(values, resolveNode(removed), reason || "deselect");
		} else {
			emitSelection(values, null, reason || "select");
		}
	};

	const setOpen = (next, reason) => {
		if(Boolean(next) === isOpen()) {
			return;
		}

		if(!next && reason === "escape-key" && s.flyouts > 0) {
			return;
		}

		batch(() => {
			reasons.open = reason || "none";
			open.set(Boolean(next));
			reasons.open = "none";

			if(!next) {
				setQuery("");
				s.pending = null;

				// An inline list stays on screen, and Base UI keeps its highlight.
				if(!inline) {
					s.highlight = null;
				}

				return;
			}

			cascader.levelSwapped = false;

			if(revealSelected) {
				setQuery("");

				const first = selectedValues()[0];

				if(mode !== "tree") {
					const before = pathList();
					const next = first ? getCascaderPath(index(), first).slice(0, -1).map((node) => node.value) : [];

					// A new level swaps the list out, and Base UI's open highlight is lost with it.
					cascader.levelSwapped = next.length !== before.length || next.some((entry, i) => entry !== before[i]);
					setPath(next, "reveal");
				}
			}
		});
	};

	const commit = (node) => {
		const current = selectedValues();
		const selecting = !multiple || !current.includes(node.value);

		if(selecting && isDisabled(node)) {
			return;
		}

		if(!multiple) {
			emitSelection([node.value], node, "select");

			if(closeOnSelect) {
				setOpen(false, "item-press");
			} else {
				setQuery("");
			}

			return;
		}

		if(cascade) {
			const next = applyCascadeSelection(index(), current, node.value, selecting, isSelectable);

			if(selecting && own.max !== undefined && own.max !== null && next.length > own.max && next.length > current.length) {
				notice(labels.maxReachedAnnouncement(own.max));
				return;
			}

			emitSelection(next, node, selecting ? "select" : "deselect");

			const before = new Set(current);
			const after = new Set(next);
			const swept = (selecting ? next : current).filter((entry) => entry !== node.value && (selecting ? !before.has(entry) : !after.has(entry))).length;

			if(swept > 0) {
				notice(labels.cascadeAnnouncement(node.label ?? node.value, swept, selecting));
			}

			clearAfterPick(node, selecting);
			return;
		}

		if(current.includes(node.value)) {
			emitSelection(current.filter((entry) => entry !== node.value), node, "deselect");
		} else if(own.max === undefined || own.max === null || current.length < own.max) {
			emitSelection(current.concat([node.value]), node, "select");
		} else {
			notice(labels.maxReachedAnnouncement(own.max));
		}

		clearAfterPick(node, selecting);
	};

	/** What pressing (clicking, Enter) a row does — Base UI's item selection plus the cascader's veto. */
	const press = (node) => {
		if(isCascaderMoreNode(node) || isDisabled(node)) {
			return;
		}

		if(!isSelectable(node) && isBranch(node)) {
			navigate(node);
			return;
		}

		if(!multiple) {
			commit(node);
			return;
		}

		if(cascade) {
			commit(node);
			return;
		}

		const current = selectedValues();

		if(current.includes(node.value)) {
			setSelection(current.filter((entry) => entry !== node.value));
		} else if(own.max !== undefined && own.max !== null && current.length + 1 > own.max) {
			notice(labels.maxReachedAnnouncement(own.max));
			return;
		} else {
			setSelection(current.concat([node.value]));
		}

		clearAfterPick(node, !current.includes(node.value));
	};

	const highlightIndex = () => {
		const target = s.highlight;

		return target === null ? -1 : rendered().findIndex((node) => node.value === target);
	};
	const highlighted = () => (s.highlight === null ? null : (renderedByValue().get(s.highlight) || null));
	// Floating UI's list cursor: where the next arrow key moves from. It can sit
	// on a row that is not highlighted (a level swap clears the highlight but a
	// selection keeps the cursor), and Base UI's selected index is the anchor
	// it starts from — computed against the list as it was while closed.
	const nav = { cursor: -1, selectedIndex: null, restore: null };
	// A multiple pick made while filtering clears the query (Base UI's inputClear).
	const clearAfterPick = (node, selecting) => {
		if(queryText().trim() !== "") {
			nav.restore = { toggled: selecting ? node.value : null };
		}

		setQuery("");
	};
	const selectionIndex = () => {
		const selected = selectedSet();
		const at = rendered().findIndex((node) => selected.has(node.value));

		return at === -1 ? null : at;
	};
	const setHighlight = (nodeValue, byPointer) => {
		batch(() => {
			s.highlight = nodeValue;
			s.pointer = Boolean(byPointer);
		});

		if(nodeValue === null) {
			nav.cursor = -1;
			return;
		}

		nav.cursor = rendered().findIndex((node) => node.value === nodeValue);
		loader.prefetchNode(renderedByValue().get(nodeValue));
	};
	const highlightSelected = () => {
		nav.cursor = nav.selectedIndex ?? -1;

		if(nav.selectedIndex === null) {
			return;
		}

		const node = rendered()[nav.selectedIndex];

		if(node) {
			batch(() => {
				s.highlight = node.value;
				s.pointer = false;
			});
		}
	};
	/** One arrow step (Floating UI's getNextListIndex: wraps through "nothing highlighted"). */
	const stepHighlight = (down) => {
		const nodes = rendered();

		if(nodes.length === 0) {
			return null;
		}

		const active = highlightIndex();
		const current = active !== -1 ? active : nav.cursor;
		const max = nodes.length - 1;
		let next = 0;

		if(down ? current >= max : current <= 0) {
			const outside = down ? nodes.length : -1;

			if(current !== outside && current !== -1) {
				next = -1;
			} else {
				next = down ? 0 : max;
			}
		} else {
			next = current + (down ? 1 : -1);
		}

		nav.cursor = next;
		batch(() => {
			s.highlight = next === -1 ? null : nodes[next].value;
			s.pointer = false;
		});

		return next === -1 ? null : nodes[next];
	};

	const cascader = {
		own,
		s,
		mode,
		multiple,
		cascade,
		selectable,
		branchesSelectable: selectable !== "leaf",
		indicator,
		searchScope,
		inline,
		labels,
		baseId,
		expandTrigger: own.expandTrigger,
		maxHeight: own.maxHeight,
		invalid: () => Boolean(read(own.invalid)),
		disabled: () => Boolean(read(own.disabled)),
		loader,
		parts: { trigger: null, content: null, positioner: null, input: null, list: null, anchor: null },
		rows: new Map(),
		// state
		index,
		path: pathList,
		expanded,
		query: queryText,
		isOpen,
		enabled,
		currentParent,
		currentLevelKey,
		levelItems,
		deepResults,
		rendered,
		renderedByValue,
		columns,
		treeRows,
		selectedValues,
		selectedDescendants,
		announcement: () => s.announced,
		loadState: (key) => loader.state(key ?? CASCADER_ROOT_KEY),
		searchState: () => loader.searchState(mode === "tree" ? "" : trimmedQuery()),
		// actions
		setPath,
		setQuery,
		setOpen,
		pushLevel,
		popLevel,
		goToDepth,
		toggleExpanded,
		navigate,
		navigateAt,
		commit,
		press,
		setSelection,
		resolveNode,
		isBranch,
		isSelectable,
		isDisabled,
		isSelected,
		isIndeterminate,
		selectedDescendantCount,
		highlighted,
		highlightIndex,
		restoreHighlight: (toggled) => {
			nav.restore = { toggled };
		},
		// Typing drops Base UI's selected-index anchor until the next close
		// (its input clears the highlight and the selected index together).
		forgetSelectionAnchor: () => {
			nav.selectedIndex = null;
		},
		setHighlight,
		highlightSelected,
		stepHighlight,
		loadMore: (key) => loader.loadMore(key),
		retryLevel: (key) => loader.retryLevel(key),
		retrySearch: () => {
			const text = trimmedQuery();

			if(text) {
				loader.runSearch(text, searchScope === "global" ? [] : pathList());
			}
		},
		invalidateLevel: (nodeValue) => loader.invalidateLevel(nodeValue),
		setFlyoutOpen: (isFlyoutOpen) => {
			s.flyouts = Math.max(0, s.flyouts + (isFlyoutOpen ? 1 : -1));
		},
		hasOpenFlyout: () => s.flyouts > 0
	};

	// The live region: immediate, except result counts while typing (debounced).
	// The debounce starts a frame late, where React's passive effect would.
	let announceTimer = null;
	let announceFrame = null;
	const cancelAnnounce = () => {
		clearTimeout(announceTimer);

		if(announceFrame !== null && typeof cancelAnimationFrame === "function") {
			cancelAnimationFrame(announceFrame);
		}

		announceFrame = null;
	};

	effect(() => {
		const target = announcementTarget();

		cancelAnnounce();

		if(!target.defer) {
			untracked(() => {
				s.announced = target.text;
			});
			return;
		}

		const later = () => {
			announceFrame = null;
			announceTimer = setTimeout(() => {
				s.announced = target.text;
			}, ANNOUNCE_DEBOUNCE);
		};

		if(typeof requestAnimationFrame === "function") {
			announceFrame = requestAnimationFrame(later);
		} else {
			later();
		}
	});

	// A new level, a new query: the highlight goes back to the input.
	onChange(() => `${currentLevelKey()}\u0001${queryText()}`, () => {
		const restore = nav.restore;

		nav.restore = null;

		// Base UI's selection-driven clear: the item just picked stays
		// highlighted, a deselection falls back to the first selected row, and
		// a selection no longer on screen drops the highlight.
		if(restore && queryText() === "") {
			const nodes = rendered();
			const selected = selectedSet();
			const toggledAt = restore.toggled === null ? -1 : nodes.findIndex((node) => node.value === restore.toggled);
			const at = toggledAt !== -1 ? toggledAt : nodes.findIndex((node) => selected.has(node.value));

			if(at !== -1) {
				const target = nodes[at].value;

				s.highlight = target;
				nav.cursor = at;
				// Its row mounts with the cleared list; bring it into view then.
				requestAnimationFrame(() => {
					const row = cascader.rows.get(target);

					if(row && s.highlight === target && typeof row.scrollIntoView === "function") {
						row.scrollIntoView({ block: "nearest" });
					}
				});
				return;
			}
		}

		s.highlight = null;

		if(nav.selectedIndex === null) {
			nav.cursor = -1;
		}
	});
	// Base UI re-anchors its selected index only while closed.
	nav.selectedIndex = untracked(selectionIndex);
	onChange(() => `${isOpen()}\u0001${selectedValues().join("\u0001")}`, () => {
		if(!isOpen()) {
			nav.selectedIndex = selectionIndex();
			nav.cursor = -1;
		}
	});

	// Lazy levels: load what is on screen.
	effect(() => {
		if(!enabled() || !loader.active()) {
			return;
		}

		const levels = mode === "tree"
			? [CASCADER_ROOT_KEY].concat(expandedValues())
			: (mode === "columns" ? [CASCADER_ROOT_KEY].concat(pathList()) : [currentLevelKey()]);

		s.loadVersion;
		untracked(() => levels.forEach((key) => loader.ensureLevel(key, "level")));
	});
	effect(() => {
		if(!enabled()) {
			untracked(() => loader.cancelPanel());
		}
	});
	onChange(() => read(own.loadKey), () => loader.reset());
	// Server search follows the query.
	effect(() => {
		if(!own.onSearch || mode === "tree") {
			return;
		}

		const text = enabled() ? trimmedQuery() : "";
		const scope = searchScope === "global" ? [] : pathList();

		untracked(() => loader.scheduleSearch(text, scope));
	});
	onDispose(() => {
		cancelAnnounce();
		loader.dispose();
	});

	return cascader;
};

// --- hooks ---------------------------------------------------------------------

/**
 * The selection, read live: `selected`, `paths`, `first`, `firstPath`, `count`,
 * `isEmpty`, `multiple` are getters (read them inside a thunk), `remove(value)`
 * and `clear()` change it.
 *
 * @param {object} cascader the controller from `withCascader`
 */
export const useCascaderSelection = (cascader) => ({
	get selected() {
		return cascader.selectedValues().map((entry) => cascader.index().byValue.get(entry)).filter(Boolean);
	},
	get paths() {
		return cascader.selectedValues().map((entry) => getCascaderPath(cascader.index(), entry));
	},
	get first() {
		return this.selected[0] || null;
	},
	get firstPath() {
		return this.paths[0] || [];
	},
	get count() {
		return cascader.selectedValues().length;
	},
	get isEmpty() {
		return cascader.selectedValues().length === 0;
	},
	multiple: cascader.multiple,
	remove: (entry) => cascader.setSelection(cascader.selectedValues().filter((current) => current !== entry)),
	clear: () => cascader.setSelection([], "clear")
});

/** The controller's state (index, path, query, selection…) as live getters. */
export const useCascaderState = (cascader) => ({
	get index() {
		return cascader.index();
	},
	get path() {
		return cascader.path();
	},
	get expanded() {
		return cascader.expanded();
	},
	get query() {
		return cascader.query();
	},
	get currentParent() {
		return cascader.currentParent();
	},
	get levelItems() {
		return cascader.levelItems();
	},
	get deepResults() {
		return cascader.deepResults();
	},
	get renderedItems() {
		return cascader.rendered();
	},
	get columns() {
		return cascader.columns();
	},
	get treeRows() {
		return cascader.treeRows();
	},
	get selectedValues() {
		return cascader.selectedValues();
	},
	get announcement() {
		return cascader.announcement();
	}
});

/** The controller's actions (`setPath`, `pushLevel`, `commit`, `setSelection`…). */
export const useCascaderActions = (cascader) => cascader;

// --- root ------------------------------------------------------------------------

/**
 * Cascader root. Renders its children in place plus the hidden form input;
 * the content part floats.
 *
 * @param {object} props
 * @param {Array|Function} props.items the tree (`{ value, label, icon?, description?, children?, hasChildren?, count?, disabled?, keywords?, data? }`)
 * @param {*} [props.value] string (or string[] with `multiple`), thunk, or [state, key]
 * @param {*} [props.defaultValue]
 * @param {Function} [props.onValueChange] (value, { node, path, nodes, reason }) => void
 * @param {boolean} [props.multiple]
 * @param {number} [props.max] multiple: the most values that can be picked
 * @param {boolean} [props.cascade] multiple: a branch selects its whole subtree
 * @param {("leaf"|"any"|Function)} [props.selectable] which rows commit (default leaves)
 * @param {boolean} [props.indicator] single: draw the check (default true)
 * @param {("drill"|"columns"|"tree")} [props.mode]
 * @param {("level"|"deep"|"global")} [props.searchScope]
 * @param {*} [props.path] drill/columns trail, thunk or [state, key]; `onPathChange(path, { reason })`
 * @param {*} [props.expanded] tree: open branches; `onExpandedChange`
 * @param {*} [props.open] popup open state; `onOpenChange(open, { reason })`
 * @param {*} [props.inputValue] the search query; `onInputValueChange`
 * @param {Function} [props.getChildren] (node|null, { signal, cursor, reason }) => items | { items, nextCursor, hasMore } (or a Promise)
 * @param {Function} [props.onSearch] (query, { signal, path }) => items (or a Promise)
 * @param {object} [props.labels] text overrides (see CASCADER_LABELS)
 * @param {Function} [props.renderItem] (node, state) => row body
 * @param {Function} [props.renderLabel] (node, state) => label block
 * @param {boolean} [props.inline] no popup: the panel sits in the page
 * @param {string} [props.name] form field name
 */
export const Cascader = (...args) => {
	const { props, children } = parseArgs(args);
	const cascader = createCascader(props);
	const own = cascader.own;
	const hidden = el("input", Object.assign({
		"aria-hidden": "true",
		tabindex: "-1",
		style: HIDDEN_INPUT_STYLE,
		// A multi-select posts one hidden input per value instead (below).
		value: () => (cascader.multiple ? "" : cascader.selectedValues().join(",")),
		required: own.required ? true : null,
		disabled: () => cascader.disabled() || null
	}, own.name ? { name: own.name } : { id: own.id || uid("cascader-value") }, own.form ? { form: own.form } : {}));

	const perValue = cascader.multiple && own.name
		? list(() => cascader.selectedValues(), (entry) => entry, (entry) => el("input", { type: "hidden", name: own.name, value: entry }))
		: null;

	return [resolve(cascader, children), hidden, perValue];
};

// --- trigger and value -------------------------------------------------------------

/**
 * The button that opens the popup. `render: Button({ variant: "outline" })`
 * styles it as that element; `showIcon` (bool or thunk) hides the chevron.
 */
export const CascaderTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "showIcon", "render"]);

	return deferred((cascader) => {
		const showIcon = () => (own.showIcon === undefined ? true : Boolean(read(own.showIcon)));
		const attributes = Object.assign({
			"data-slot": "cascader-trigger",
			id: uid("cascader-trigger"),
			type: "button",
			role: "combobox",
			tabindex: "0",
			"aria-haspopup": "dialog",
			"aria-expanded": () => String(cascader.isOpen()),
			"aria-controls": () => (cascader.isOpen() && cascader.parts.content ? cascader.parts.content.id : null),
			"data-popup-open": () => (cascader.isOpen() ? "" : null),
			"data-placeholder": () => (cascader.selectedValues().length ? null : ""),
			"aria-invalid": () => (cascader.invalid() ? "true" : null),
			"data-invalid": () => (cascader.invalid() ? "" : null),
			disabled: () => cascader.disabled() || null
		}, rest);
		const kids = [resolve(cascader, children), () => (showIcon() ? ChevronDownIcon({ class: `${TRIGGER_ICON_CLASS} pointer-events-none shrink-0` }) : null)];
		let node = null;

		if(own.render instanceof Element) {
			node = own.render;

			const extra = cn(TRIGGER_ICON_FALLBACK_CLASS, own.class);

			Object.keys(attributes).forEach((key) => {
				const entry = attributes[key];

				if(key.startsWith("on") && typeof entry === "function") {
					node.addEventListener(key.slice(2).toLowerCase(), entry);
				} else if(typeof entry === "function") {
					effect(() => {
						const next = entry();

						if(next === null || next === undefined || next === false) {
							node.removeAttribute(key);
						} else {
							node.setAttribute(key, next === true ? "" : next);
						}
					});
				} else if(entry !== undefined) {
					node.setAttribute(key, entry);
				}
			});
			node.classList.add(...String(read(extra)).split(/\s+/).filter(Boolean));
			node.append(...el("div", {}, ...kids).childNodes);
		} else {
			node = el("button", Object.assign({}, attributes, { class: cn(TRIGGER_ICON_FALLBACK_CLASS, own.class) }), ...kids);
		}

		let pointerToggle = false;

		node.addEventListener("mousedown", (event) => {
			if(event.button !== 0 || cascader.disabled()) {
				return;
			}

			// Base UI toggles on press; focus goes to the search field, not here.
			event.preventDefault();
			pointerToggle = true;
			// The press would have focused the trigger in Base UI, so that is
			// where focus returns on close, not wherever it was before.
			cascader.pressedTrigger = !cascader.isOpen();
			cascader.setOpen(!cascader.isOpen(), "trigger-press");
		});
		node.addEventListener("click", () => {
			if(pointerToggle) {
				pointerToggle = false;
				return;
			}

			if(!cascader.disabled()) {
				cascader.setOpen(!cascader.isOpen(), "trigger-press");
			}
		});
		node.addEventListener("keydown", (event) => {
			if(event.key !== "ArrowDown" && event.key !== "ArrowUp") {
				return;
			}

			event.preventDefault();
			event.stopPropagation();
			cascader.setOpen(true, "list-navigation");

			if(cascader.parts.input) {
				cascader.parts.input.focus();
			}
		});

		cascader.parts.trigger = node;

		return node;
	});
};

const pathChevron = () => ChevronRightIcon({ class: "size-3 shrink-0 opacity-50 rtl:-scale-x-100" });

/**
 * The selection, shown in the trigger: the path (collapsed to `maxSegments`),
 * the leaf (`display: "leaf"`) or a count (`display: "count"`, or several
 * values). A function child `(selected, path) => …` replaces the default.
 */
export const CascaderValue = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "display", "maxSegments", "collapse", "separator", "showIcon", "placeholder"]);
	const render = children.find((child) => typeof child === "function" && !child[PART]) || null;

	return deferred((cascader) => {
		const labels = cascader.labels;
		const content = () => {
			const selectedValues = cascader.selectedValues();
			const selected = selectedValues.map(cascader.resolveNode);
			const resolvedPath = selectedValues.length === 1 ? getCascaderPath(cascader.index(), selectedValues[0]) : [];
			const path = resolvedPath.length > 0 ? resolvedPath : (selected.length === 1 ? selected : []);

			if(render) {
				return resolve(cascader, render(selected, path));
			}

			if(selectedValues.length === 0) {
				return el("span", { class: "text-muted-foreground truncate" }, own.placeholder ?? null);
			}

			const display = read(own.display);
			const maxSegments = read(own.maxSegments);

			if(display === "count" || (cascader.multiple && selectedValues.length > 1)) {
				return labels.selectedCount(selectedValues.length);
			}

			const leaf = path[path.length - 1] || selected[0];
			const segments = display === "leaf"
				? [{ type: "node", node: leaf }]
				: collapseCascaderPath(path, { maxSegments: maxSegments === undefined ? 3 : maxSegments, collapse: read(own.collapse) || "middle" });

			return [
				read(own.showIcon) !== false && leaf && leaf.icon
					? el("span", { "data-slot": "cascader-value-icon", class: "text-muted-foreground flex shrink-0 items-center" }, iconNode(leaf.icon))
					: null,
				segments.map((segment, i) => [
					i > 0 ? (own.separator !== undefined ? iconNode(own.separator) : pathChevron()) : null,
					segment.type === "ellipsis"
						? el("span", {
							"data-slot": "cascader-value-ellipsis",
							title: segment.hidden.map((node) => node.label).join(` ${labels.pathSeparator} `),
							class: "text-muted-foreground shrink-0"
						}, "…")
						: el("span", { class: cn("truncate", i < segments.length - 1 && "text-muted-foreground") }, segment.node ? segment.node.label : null)
				])
			];
		};

		return el("span", Object.assign({ "data-slot": "cascader-value" }, rest, {
			class: cn("flex min-w-0 items-center gap-1 truncate", own.class)
		}), content);
	});
};

// --- content (the popup) -------------------------------------------------------------

const POSITIONER_STYLE = "--available-height: var(--qrp-available-height); --available-width: var(--qrp-available-width); --anchor-width: var(--qrp-anchor-width); --anchor-height: var(--qrp-anchor-height); --transform-origin: var(--qrp-transform-origin);";
const LOGICAL_SIDES = { "inline-end": "right", "inline-start": "left" };

/**
 * Float `popup` (inside a Base UI-style positioner) next to `reference` while
 * `open.get()` is true. Mirrors the side/align the positioner settled on onto
 * the popup, which is what the slide-in classes read.
 */
const floatPopup = (options) => {
	const positioner = el("div", { role: "presentation", class: "isolate z-50", style: POSITIONER_STYLE }, options.popup);
	const side = options.side || "bottom";
	const sync = () => {
		const actual = positioner.getAttribute("data-side");
		const logical = Object.keys(LOGICAL_SIDES).find((key) => LOGICAL_SIDES[key] === actual && LOGICAL_SIDES[key] === LOGICAL_SIDES[side] && key === side);
		const shown = logical || actual;

		[positioner, options.popup].forEach((node) => {
			if(shown && node.getAttribute("data-side") !== shown) {
				node.setAttribute("data-side", shown);
			}

			const align = positioner.getAttribute("data-align");

			if(align && node.getAttribute("data-align") !== align) {
				node.setAttribute("data-align", align);
			}
		});
	};

	if(typeof MutationObserver !== "undefined") {
		const observer = new MutationObserver(sync);

		observer.observe(positioner, { attributes: true, attributeFilter: ["data-side", "data-align"] });
		onDispose(() => observer.disconnect());
	}

	layerWhen(options.open, () => ({
		content: positioner,
		inside: options.inside(),
		escape: true,
		outside: true,
		focus: false,
		anchor: Object.assign({
			reference: options.reference(),
			side: LOGICAL_SIDES[side] || side,
			align: options.align || "start",
			sideOffset: options.sideOffset === undefined ? 6 : options.sideOffset,
			alignOffset: options.alignOffset || 0
		}, options.collisionPadding !== undefined ? { collisionPadding: options.collisionPadding } : {}),
		onDismiss: options.onDismiss
	}), (handle) => {
		sync();

		if(options.onOpen) {
			options.onOpen(handle);
		}
	});

	return positioner;
};

/** The floating panel: `side` (default "bottom"), `align` ("start"), `sideOffset` (6), `alignOffset`, `anchor`. */
export const CascaderContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "side", "sideOffset", "align", "alignOffset", "anchor", "collisionBoundary", "collisionPadding", "sticky", "positionMethod", "container"]);

	return deferred((cascader) => {
		const popup = el("div", Object.assign({
			"data-slot": "cascader-content",
			"data-menu-target": "",
			id: uid("cascader-content"),
			role: "dialog",
			tabindex: "-1",
			"aria-label": cascader.labels.panelLabel,
			"data-open": () => (cascader.isOpen() ? "" : null),
			"data-closed": () => (cascader.isOpen() ? null : ""),
			"data-empty": () => (cascader.rendered().length === 0 ? "" : null)
		}, rest, {
			class: cn(CONTENT_SURFACE_CLASS, "group/combobox-content relative flex max-h-(--available-height) max-w-(--available-width) min-w-(--anchor-width) origin-(--transform-origin) flex-col", own.class)
		}), resolve(cascader, children));

		cascader.parts.content = popup;
		// Base UI's popup hands focus that lands on itself (a press on plain
		// text in it) or inside the list back to the search field.
		popup.addEventListener("focusin", (event) => {
			const input = popup.querySelector("[data-slot=cascader-input]");
			const list = cascader.parts.list;

			if(input && event.target !== input && (event.target === popup || (list && list.contains(event.target)))) {
				input.focus({ preventScroll: true });
			}
		});

		const positioner = floatPopup({
			popup,
			open: { get: cascader.isOpen, set: (next) => cascader.setOpen(next) },
			side: own.side,
			align: own.align,
			sideOffset: own.sideOffset,
			alignOffset: own.alignOffset,
			collisionPadding: own.collisionPadding,
			inside: () => [cascader.parts.trigger].filter(Boolean),
			reference: () => {
				const anchor = read(own.anchor);
				const node = anchor && anchor.current !== undefined ? anchor.current : anchor;

				return node || cascader.parts.trigger;
			},
			onDismiss: (reason) => cascader.setOpen(false, reason === "escape" ? "escape-key" : "outside-press"),
			onOpen: () => {
				const input = popup.querySelector("[data-slot=cascader-input]");
				const previous = document.activeElement;

				// Base UI's focus manager returns focus where it was before opening.
				returnFocus.node = !cascader.pressedTrigger && previous && previous !== document.body && !positioner.contains(previous) ? previous : null;
				cascader.pressedTrigger = false;
				(input || popup).focus({ preventScroll: true });
				cascader.highlightSelected();
			}
		});
		const returnFocus = { node: null };

		cascader.parts.positioner = positioner;

		onChange(cascader.isOpen, (isOpen) => {
			const active = document.activeElement;
			const target = returnFocus.node && returnFocus.node.isConnected ? returnFocus.node : cascader.parts.trigger;

			if(!isOpen && target && (!active || active === document.body || positioner.contains(active))) {
				target.focus({ preventScroll: true });
			}
		});

		return null;
	});
};

/** The panel body (search, list, footer…); `data-mode` mirrors the root's mode. Tab walks its stops. */
export const CascaderPanel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred((cascader) => {
		const panel = el("div", Object.assign({ "data-slot": "cascader-panel", "data-mode": cascader.mode }, rest, {
			class: cn("flex max-h-full min-h-0 w-full flex-col", own.class)
		}), resolve(cascader, children));

		panel.addEventListener("keydown", (event) => {
			if(event.key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
				return;
			}

			if(!panel.contains(event.target)) {
				return;
			}

			const next = tabTarget(panel, event.target, event.shiftKey);

			if(next) {
				event.preventDefault();
				next.focus();
				return;
			}

			// Off either end of a popup: Base UI's focus guards close it and hand
			// focus back to the page around the trigger.
			const trigger = cascader.parts.trigger;

			if(cascader.inline || !trigger || !cascader.isOpen() || !(cascader.parts.content && cascader.parts.content.contains(panel))) {
				return;
			}

			event.preventDefault();

			const target = event.shiftKey ? trigger : (pageStopAfter(trigger, cascader.parts.positioner) || trigger);

			target.focus();
			cascader.setOpen(false, "focus-out");
		});

		return panel;
	});
};

// --- navigation row ---------------------------------------------------------------

/** The row above the list: search field, back button, breadcrumb. */
export const CascaderNav = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred((cascader) => el("div", Object.assign({ "data-slot": "cascader-nav" }, rest, {
		class: cn("border-border/60 flex shrink-0 flex-col gap-1 border-b px-1.5 py-1", own.class)
	}), resolve(cascader, children)));
};

/** One level up (drill mode, below the top level only). */
export const CascaderBack = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred((cascader) => when(() => cascader.mode === "drill" && cascader.path().length > 0, () => {
		const button = el("button", Object.assign({
			"data-slot": "cascader-back",
			type: "button",
			"aria-label": cascader.labels.back
		}, rest, {
			class: cn("text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring/50 flex shrink-0 items-center justify-center rounded-md outline-hidden transition-colors focus-visible:ring-2", "size-6", own.class)
		}), children.length ? resolve(cascader, children) : ChevronLeftIcon({ class: "size-4 rtl:-scale-x-100" }));

		button.addEventListener("click", () => cascader.popLevel());

		return button;
	}));
};

/** Where the drill is: a trail of buttons back up (drill mode, below the top level). */
export const CascaderBreadcrumb = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "maxSegments", "collapse", "interactive"]);
	const interactive = own.interactive !== false;

	return deferred((cascader) => {
		const nodes = () => cascader.path().map((entry) => cascader.index().byValue.get(entry)).filter(Boolean);

		return when(() => cascader.mode === "drill" && nodes().length > 0, () => el("nav", Object.assign({
			"data-slot": "cascader-breadcrumb",
			"aria-label": cascader.labels.breadcrumbLabel
		}, rest, {
			class: cn("text-muted-foreground flex min-w-0 shrink-0 items-center gap-0.5 pt-1.5 pb-0.5 text-xs", "px-3", own.class)
		}), () => {
			const trail = nodes();
			const current = trail.length ? trail[trail.length - 1].value : null;
			const segments = collapseCascaderPath(trail, { maxSegments: own.maxSegments === undefined ? 3 : own.maxSegments, collapse: own.collapse || "middle" });

			return segments.map((segment, i) => {
				const separator = i > 0 ? pathChevron() : null;

				if(segment.type === "ellipsis") {
					return [separator, el("span", {
						"data-slot": "cascader-breadcrumb-ellipsis",
						title: segment.hidden.map((node) => node.label).join(` ${cascader.labels.pathSeparator} `),
						class: "shrink-0"
					}, "…")];
				}

				if(interactive && segment.node.value !== current) {
					const button = el("button", {
						type: "button",
						"data-slot": "cascader-breadcrumb-item",
						class: "hover:text-foreground focus-visible:ring-ring/50 max-w-32 truncate rounded-sm outline-hidden transition-colors focus-visible:ring-2"
					}, segment.node.label);

					button.addEventListener("click", () => {
						const depth = cascader.path().indexOf(segment.node.value);

						if(depth >= 0) {
							cascader.goToDepth(depth + 1);
						}
					});

					return [separator, button];
				}

				const isCurrent = segment.node.value === current;

				return [separator, el("span", Object.assign({ "data-slot": "cascader-breadcrumb-item" }, isCurrent ? { "aria-current": "page" } : {}, {
					class: cn("max-w-32 truncate", isCurrent && "text-foreground font-medium")
				}), segment.node.label)];
			});
		}));
	});
};

/** The highlighted row's id, for aria-activedescendant on the input and the listbox. */
const activeDescendant = (cascader) => {
	const highlighted = cascader.s.highlight;
	const row = highlighted === null ? null : cascader.rows.get(highlighted);

	cascader.s.rowsVersion;

	return row ? row.id : null;
};

/** The list's id for the column the input drives. */
const listIdFor = (cascader) => `${cascader.baseId}-column-${cascader.mode === "columns" ? cascader.path().length : 0}`;

const treeKeyDown = (cascader, event, caret, keys) => {
	const forward = event.key === keys.forward;

	if(!forward && event.key !== keys.back) {
		return;
	}

	if(forward ? !caret.atEnd : !caret.atStart) {
		return;
	}

	const highlighted = cascader.highlighted();

	if(!highlighted) {
		return;
	}

	const rows = cascader.treeRows();
	const rowIndex = rows.findIndex((row) => row.node.value === highlighted.value);

	if(rowIndex < 0) {
		return;
	}

	const row = rows[rowIndex];

	if(forward) {
		if(!row.branch) {
			return;
		}

		event.preventDefault();

		if(!row.expanded) {
			cascader.navigate(row.node);
			return;
		}

		const child = rows[rowIndex + 1];

		if(child && child.depth === row.depth + 1) {
			cascader.setHighlight(child.node.value, false);
		}

		return;
	}

	const heldByQuery = cascader.isDisabled(row.node) && !cascader.expanded().has(row.node.value);

	if(row.branch && row.expanded && !heldByQuery) {
		event.preventDefault();
		cascader.toggleExpanded(row.node.value);
		return;
	}

	const parentValue = cascader.index().parentOf.get(row.node.value);

	if(!parentValue || !rows.some((entry) => entry.node.value === parentValue)) {
		return;
	}

	event.preventDefault();
	cascader.setHighlight(parentValue, false);
};

/** Base UI's list navigation on the input: arrows move the highlight (wrapping through the input), Enter presses it. */
const listKeyDown = (cascader, event) => {
	if(event.key === "ArrowDown" || event.key === "ArrowUp") {
		if(!cascader.isOpen() && !cascader.inline) {
			event.preventDefault();
			cascader.setOpen(true, "list-navigation");
			return;
		}

		event.preventDefault();

		const node = cascader.stepHighlight(event.key === "ArrowDown");
		const row = node ? cascader.rows.get(node.value) : null;

		if(row && typeof row.scrollIntoView === "function") {
			row.scrollIntoView({ block: "nearest" });
		}

		return;
	}

	if(event.key === "Home" || event.key === "End") {
		event.preventDefault();

		const input = event.currentTarget;
		const cursor = event.key === "Home" ? 0 : input.value.length;

		input.setSelectionRange(cursor, cursor);

		// The popup's list navigation also takes Home/End (its reference is the
		// trigger, not a typeable field): the highlight jumps to either end.
		const nodes = cascader.mode === "tree" ? cascader.treeRows().map((row) => row.node) : cascader.rendered();

		if(cascader.isOpen() && nodes.length > 0) {
			const node = event.key === "Home" ? nodes[0] : nodes[nodes.length - 1];
			const row = cascader.rows.get(node.value);

			cascader.setHighlight(node.value, false);

			if(row && typeof row.scrollIntoView === "function") {
				row.scrollIntoView({ block: "nearest" });
			}
		}

		return;
	}

	if(event.key === "Enter") {
		const highlighted = cascader.highlighted();

		if(!highlighted) {
			if(!cascader.inline && cascader.isOpen()) {
				// Closing hands focus straight back to the trigger, and the same
				// Enter would then press it and reopen the popup (Base UI returns
				// focus a frame later). The field lives in a portal, outside any
				// form, so there is no submission to keep.
				event.preventDefault();
				cascader.setOpen(false, "none");
			}

			return;
		}

		event.preventDefault();
		event.stopPropagation();

		const row = cascader.rows.get(highlighted.value);

		if(row) {
			row.click();
		} else {
			cascader.press(highlighted);
		}
	}
};

/**
 * The search field. Right Arrow opens the highlighted branch, Left Arrow (or
 * Backspace on an empty query) goes back; in tree mode they expand/collapse.
 */
export const CascaderInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "showBack", "placeholder", "onKeyDown", "onkeydown", "aria-describedby"]);
	const showBack = own.showBack !== false;

	return deferred((cascader) => {
		const hintId = `${cascader.baseId}-hint`;
		const labels = cascader.labels;
		const backVisible = () => showBack && cascader.mode === "drill" && cascader.path().length > 0;
		const placeholder = () => {
			if(own.placeholder !== undefined) {
				return read(own.placeholder);
			}

			const parent = cascader.currentParent();

			return searchLabel(labels, cascader.searchScope === "global" || !parent ? undefined : parent.label);
		};
		const input = el("input", Object.assign({
			"data-slot": "cascader-input",
			id: uid("cascader-input"),
			role: "combobox",
			autocomplete: "off",
			"aria-autocomplete": "list",
			"aria-expanded": () => String(cascader.isOpen() || cascader.inline),
			"aria-haspopup": cascader.mode === "tree" ? "tree" : "listbox",
			"data-popup-open": () => (cascader.isOpen() ? "" : null),
			"aria-controls": () => (cascader.isOpen() || cascader.inline ? listIdFor(cascader) : null),
			"aria-describedby": [own["aria-describedby"], hintId].filter(Boolean).join(" "),
			"aria-activedescendant": () => activeDescendant(cascader),
			"aria-invalid": () => (cascader.invalid() ? "true" : null),
			"data-invalid": () => (cascader.invalid() ? "" : null),
			disabled: () => cascader.disabled() || null,
			placeholder,
			value: () => cascader.query()
		}, rest, {
			class: () => cn("placeholder:text-muted-foreground h-full w-full min-w-0 flex-1 bg-transparent px-1.5 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50", backVisible() && "ps-0", read(own.class))
		}));

		cascader.parts.input = input;

		if(cascader.inline) {
			// Inline still has Base UI's open state: a press on the field opens
			// it, a single pick closes it, and typing reopens it (and the reveal
			// on open clears the query, as ReUI's handleOpenChange does).
			effect(() => {
				input.toggleAttribute("data-popup-open", cascader.isOpen());
			});
			input.addEventListener("mousedown", () => {
				cascader.setOpen(true, "trigger-press");
			});
		}

		input.addEventListener("input", () => {
			// Typing the query away hands the highlight back to the selection.
			if(input.value.trim() === "" && cascader.query().trim() !== "") {
				cascader.restoreHighlight(null);
			}

			cascader.forgetSelectionAnchor();
			cascader.setQuery(input.value);

			if(cascader.inline && !cascader.isOpen()) {
				cascader.setOpen(true, "input-change");
			}
		});
		input.addEventListener("keydown", (event) => {
			const userHandler = own.onKeyDown || own.onkeydown;

			if(userHandler) {
				userHandler(event);
			}

			if(event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
				return;
			}

			const query = cascader.query();
			const caret = {
				atStart: input.selectionStart === 0 && input.selectionEnd === 0,
				atEnd: input.selectionStart === query.length && input.selectionEnd === query.length
			};

			if(event.key === "ArrowDown") {
				const rows = cascader.mode === "tree" ? cascader.treeRows().map((row) => row.node) : cascader.rendered();
				const highlighted = cascader.highlighted();
				const atEnd = rows.length === 0 || (highlighted !== null && rows.length > 0 && highlighted.value === rows[rows.length - 1].value);
				const panel = input.closest("[data-slot=\"cascader-panel\"]");
				const stop = atEnd && panel ? footerStops(panel)[0] : null;

				if(stop) {
					event.preventDefault();
					// Base UI's wrap still runs on this press: it clears the
					// highlight, so no stale row stays active behind the command.
					// (Tab keeps it: only this hand-off clears.)
					cascader.setHighlight(null, false);
					stop.focus();
					return;
				}
			}

			const rtl = isRtl(input);
			const keys = { forward: rtl ? "ArrowLeft" : "ArrowRight", back: rtl ? "ArrowRight" : "ArrowLeft" };

			if(cascader.mode === "tree") {
				treeKeyDown(cascader, event, caret, keys);
			} else if(event.key === keys.forward && caret.atEnd) {
				const highlighted = cascader.highlighted();

				if(highlighted && cascader.isBranch(highlighted)) {
					event.preventDefault();
					cascader.navigate(highlighted);
					return;
				}
			} else if((event.key === keys.back && caret.atStart) || (event.key === "Backspace" && query.length === 0)) {
				if(cascader.path().length > 0) {
					event.preventDefault();
					cascader.popLevel();
					return;
				}
			}

			if(!event.defaultPrevented) {
				listKeyDown(cascader, event);
			}
		});

		const hint = el("span", { id: hintId, class: "sr-only" }, () => labels.keyboardHint(cascader.mode, isRtl(document.documentElement) ? "rtl" : "ltr"));

		return el("div", { "data-slot": "cascader-input-row", class: cn("flex shrink-0 items-center gap-1", "h-8") },
			showBack ? CascaderBack()[PART](cascader) : null,
			input,
			hint);
	});
};

// --- list -----------------------------------------------------------------------

/**
 * Base UI's ScrollArea, as markup: a root, a native-scrolling viewport (a tab
 * stop only while it overflows) and a vertical scrollbar that exists only
 * while there is something to scroll.
 */
const scrollArea = (className, content) => {
	const overflow = state({ y: false, thumb: 0, offset: 0 });
	const viewport = el("div", {
		"data-slot": "scroll-area-viewport",
		tabindex: () => (overflow.y ? "0" : "-1"),
		"data-has-overflow-y": () => (overflow.y ? "" : null),
		class: SCROLL_VIEWPORT_CLASS,
		style: "overflow: hidden scroll; scrollbar-width: none;"
	}, content);
	const measure = () => {
		const view = viewport.clientHeight;
		const total = viewport.scrollHeight;
		const hasOverflow = total - view > 1;
		const thumb = hasOverflow && total > 0 ? Math.max(18, (view / total) * view) : 0;
		const range = Math.max(0, total - view);
		const offset = range > 0 ? (viewport.scrollTop / range) * (view - thumb) : 0;

		batch(() => {
			overflow.y = hasOverflow;
			overflow.thumb = thumb;
			overflow.offset = offset;
		});
	};
	const root = el("div", {
		"data-slot": "scroll-area",
		role: "presentation",
		"data-has-overflow-y": () => (overflow.y ? "" : null),
		class: cn("relative", className)
	}, viewport, when(() => overflow.y, () => el("div", {
		"data-slot": "scroll-area-scrollbar",
		"data-orientation": "vertical",
		"aria-hidden": "true",
		class: SCROLLBAR_CLASS,
		style: "position: absolute; top: 0; bottom: 0; inset-inline-end: 0;"
	}, el("div", {
		"data-slot": "scroll-area-thumb",
		"data-orientation": "vertical",
		class: SCROLL_THUMB_CLASS,
		style: () => ({ height: `${overflow.thumb}px`, flex: "none", transform: `translateY(${overflow.offset}px)` })
	}))));

	viewport.addEventListener("scroll", measure, { passive: true });

	if(typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(measure);

		observer.observe(viewport);

		if(content instanceof Element) {
			observer.observe(content);
		}

		onDispose(() => observer.disconnect());
	}

	return root;
};

/** The listbox (or tree) of the current level. `maxHeight` caps it (default 24rem). */
export const CascaderList = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "style", "maxHeight"]);

	return deferred((cascader) => {
		const resolvedHeight = own.maxHeight ?? cascader.maxHeight;
		const listName = () => {
			if(cascader.searchScope === "global" && cascader.deepResults()) {
				return cascader.labels.rootLevel;
			}

			const parent = cascader.currentParent();

			return parent ? parent.label : cascader.labels.rootLevel;
		};
		const listNode = el("div", Object.assign({
			"data-slot": "cascader-list",
			id: `${cascader.baseId}-column-0`,
			role: cascader.mode === "tree" ? "tree" : "listbox",
			tabindex: "-1",
			"aria-label": listName,
			"aria-multiselectable": cascader.multiple ? "true" : null,
			"aria-activedescendant": () => activeDescendant(cascader),
			"data-empty": () => (cascader.rendered().length === 0 ? "" : null),
			"data-virtualized": () => (cascader.s.virtualized ? "true" : null)
		}, rest, {
			class: () => cn(CASCADER_ROWS_CLASS, cascader.s.virtualized && "relative", own.class)
		}), resolve(cascader, children));

		cascader.parts.list = listNode;

		const height = resolvedHeight === undefined || resolvedHeight === null ? null : (typeof resolvedHeight === "number" ? `${resolvedHeight}px` : resolvedHeight);

		return el("div", {
			"data-slot": "cascader-list-shell",
			style: Object.assign({}, own.style || {}, height ? { "--cascader-max-height": height } : {}),
			class: cn("relative flex max-h-full min-h-0", CASCADER_LIST_PAD_CLASS)
		}, el("div", {
			"data-slot": "cascader-list-bounds",
			class: cn("flex w-full min-w-0 flex-col overscroll-contain", CASCADER_LIST_HEIGHT_CLASS)
		}, scrollArea(CASCADER_SCROLL_CLASS, listNode)));
	});
};

/** Shown while the level has no rows: "No results", loading, or an error with Retry. */
export const CascaderEmpty = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "skeletonRows"]);

	return deferred((cascader) => {
		const loadState = () => {
			const level = cascader.loadState(cascader.currentLevelKey());

			return cascader.query().trim() ? (cascader.searchState() || level) : level;
		};
		const body = () => {
			if(cascader.rendered().length > 0) {
				return null;
			}

			const current = loadState();

			if(current && current.error) {
				const retry = el("button", { type: "button", "data-slot": "cascader-retry", class: RETRY_CLASS }, cascader.labels.retry);

				retry.addEventListener("click", () => {
					focusHome(retry);

					const searchState = cascader.searchState();

					if(cascader.query().trim() && searchState && searchState.error) {
						cascader.retrySearch();
					} else {
						cascader.retryLevel(cascader.currentLevelKey());
					}
				});

				return el("span", { "data-slot": "cascader-error", class: "flex flex-col items-center gap-1.5" }, el("span", {}, cascader.labels.error), retry);
			}

			if(current && current.loading) {
				return el("span", { "data-slot": "cascader-loading", class: "flex w-full items-center justify-center" }, cascader.labels.loading);
			}

			return children.length ? resolve(cascader, children) : cascader.labels.empty;
		};

		return el("div", Object.assign({
			"data-slot": "cascader-empty",
			"data-state": () => {
				const current = loadState();

				if(current && current.error) {
					return "error";
				}

				return current && current.loading ? "loading" : "empty";
			}
		}, rest, {
			class: cn(EMPTY_CLASS, own.class)
		}), body);
	});
};

/** The polite live region: level changes, result counts, limits. */
export const CascaderStatus = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred((cascader) => {
		// Base UI marks the region's first text (a word joiner) for 200ms after it mounts.
		const mark = state({ text: null });
		let timer = null;
		const markNow = () => {
			mark.text = cascader.s.announced;
			clearTimeout(timer);
			timer = setTimeout(() => {
				mark.text = null;
			}, STATUS_MOUNT_MARK);
		};

		if(cascader.inline) {
			markNow();
		} else {
			onChange(cascader.isOpen, (isOpen) => {
				if(isOpen) {
					markNow();
				}
			});
		}

		onDispose(() => clearTimeout(timer));

		return el("div", Object.assign({
			"data-slot": "cascader-status",
			role: "status",
			"aria-live": "polite",
			"aria-atomic": "true"
		}, rest, {
			class: cn("sr-only", own.class)
		}), children.length ? resolve(cascader, children) : () => {
			const text = cascader.s.announced;

			return mark.text !== null && mark.text === text && text ? `${text}${ANNOUNCE_MARKER}` : text;
		});
	});
};

// --- rows -----------------------------------------------------------------------

const itemDetails = (cascader, info) => {
	const labels = cascader.labels;

	return [
		info.branch ? labels.itemCount(info.count) : null,
		info.showsSelectedCount ? labels.selectedCount(info.selectedDescendants) : null,
		info.branch && cascader.mode !== "tree" ? labels.branchAffordance : null,
		info.asButton && info.selected ? labels.selectedState : null,
		info.asButton && info.indeterminate ? labels.partiallySelectedState : null
	].filter(Boolean).map((detail) => `, ${detail}`).join("");
};

const checkboxMark = (indeterminate) => el("span", { "data-slot": "cascader-item-checkbox", class: CHECKBOX_CLASS },
	indeterminate
		? MinusIcon({ "data-slot": "cascader-item-dash", class: cn(CHECKBOX_MARK_CLASS, "size-3") })
		: CheckIcon({ "data-slot": "cascader-item-tick", class: cn(CHECKBOX_MARK_CLASS, "size-3 opacity-0 in-data-[selected]:opacity-100") }));

const affordanceIcon = (info, className) => {
	if(info.childrenLoading) {
		return Loader2Icon({ "data-slot": "spinner", role: "status", "aria-label": "Loading", "aria-hidden": "true", class: "size-4 animate-spin" });
	}

	if(info.childrenError) {
		return RotateCwIcon({ class: "size-4" });
	}

	return ChevronRightIcon({ class: className });
};

// lucide rotate-cw (ISC), for a level that failed to load.
const RotateCwIcon = (props) => el("svg", {
	xmlns: "http://www.w3.org/2000/svg",
	width: "24",
	height: "24",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "2",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"aria-hidden": "true",
	class: cn("lucide lucide-rotate-cw", props.class)
}, el("path", { d: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" }), el("path", { d: "M21 3v5h-5" }));

/** Everything a row draws, from the controller and the row's own overrides. */
const rowInfo = (cascader, options) => {
	const node = options.node();
	const override = (key, fallback) => (options[key] === undefined ? fallback() : read(options[key]));
	const branch = override("branch", () => cascader.isBranch(node));
	const selectable = override("selectable", () => cascader.isSelectable(node));
	const disabled = cascader.isDisabled(node);
	const selected = override("selected", () => cascader.isSelected(node));
	const indeterminate = !selected && override("indeterminate", () => cascader.isIndeterminate(node));
	const count = branch ? getCascaderCount(cascader.index(), node) : 0;
	const depth = override("depth", () => cascader.index().depthOf.get(node.value) ?? 0);
	const selectedDescendants = branch ? override("selectedCount", () => cascader.selectedDescendantCount(node)) : 0;
	const showsSelectedCount = cascader.multiple && selectedDescendants > 0;
	const loadState = cascader.loadState(node.value);
	const moreParent = moreParentOf(node);
	const moreState = moreParent === null ? null : cascader.loadState(moreParent);

	return {
		node,
		branch,
		selectable,
		disabled,
		selected,
		indeterminate,
		count,
		depth,
		selectedDescendants,
		showsSelectedCount,
		trailingCount: showsSelectedCount ? selectedDescendants : count,
		expanded: Boolean(read(options.expanded)),
		asButton: options.as === "button",
		showPath: Boolean(read(options.showPath)),
		leadingCheckbox: cascader.mode === "tree" && cascader.multiple,
		showsIndicator: cascader.indicator || cascader.multiple,
		childrenLoading: options.childrenLoading === undefined ? Boolean(loadState && loadState.loading) : Boolean(read(options.childrenLoading)),
		childrenError: options.childrenError === undefined ? Boolean(loadState && loadState.error) : Boolean(read(options.childrenError)),
		loading: options.loading === undefined ? Boolean(moreState && moreState.loading) : Boolean(read(options.loading)),
		error: options.error === undefined ? Boolean(moreState && moreState.error) : Boolean(read(options.error))
	};
};

const itemPath = (cascader, node) => {
	const ancestors = getCascaderPath(cascader.index(), node.value).slice(0, -1);

	if(!ancestors.length) {
		return null;
	}

	return el("span", {
		"data-slot": "cascader-item-path",
		class: "text-muted-foreground flex w-full items-center gap-0.5 truncate text-start text-xs"
	}, ancestors.map((ancestor, i) => [
		i > 0 ? el("span", { "aria-hidden": "true" }, cascader.labels.pathSeparator) : null,
		el("span", { class: "truncate" }, ancestor.label)
	]));
};

/** The default row body: expander, checkbox, icon, label, details, count + chevron, indicator. */
const rowBody = (cascader, info, handlers, children) => {
	const node = info.node;
	const tree = cascader.mode === "tree";
	const state = {
		branch: info.branch,
		selected: info.selected,
		disabled: info.disabled,
		depth: info.depth,
		count: info.count,
		path: info.showPath ? getCascaderPath(cascader.index(), node.value).slice(0, -1) : []
	};
	const custom = cascader.own.renderItem ? cascader.own.renderItem(node, state) : null;

	if(custom !== null && custom !== undefined) {
		return resolve(cascader, custom);
	}

	if(children && children.length) {
		return resolve(cascader, children);
	}

	const customLabel = cascader.own.renderLabel ? cascader.own.renderLabel(node, state) : null;
	const details = itemDetails(cascader, info);
	const indicatorMark = cascader.multiple
		? checkboxMark(info.indeterminate)
		: CheckIcon({ "data-slot": "cascader-item-check", class: cn("pointer-events-none", INDICATOR_MARK_CLASS) });
	const showIndicator = info.selectable && !info.leadingCheckbox && info.showsIndicator && (cascader.multiple || info.indeterminate || info.selected);
	let expander = null;

	if(tree && info.branch) {
		expander = el("span", {
			"data-slot": "cascader-item-expander",
			"aria-hidden": "true",
			"data-state": info.childrenError ? "error" : (info.childrenLoading ? "loading" : "idle"),
			class: cn("-ms-0.5", info.childrenError ? "text-destructive" : "text-muted-foreground", AFFORDANCE_BOX_CLASS, AFFORDANCE_HOVER_CLASS,
				info.disabled && info.expanded && "pointer-events-auto", info.childrenLoading && "pointer-events-none")
		}, affordanceIcon(info, cn("size-4 transition-transform", info.expanded ? "rotate-90" : "rtl:-scale-x-100")));
		expander.addEventListener("click", handlers.expander);
	} else if(tree) {
		expander = el("span", { "data-slot": "cascader-item-expander-spacer", "aria-hidden": "true", class: cn("-ms-0.5", AFFORDANCE_BOX_CLASS) });
	}

	let trailing = null;

	if(info.branch && !tree) {
		const chevron = el("span", {
			"data-slot": "cascader-item-chevron",
			"data-state": info.childrenError ? "error" : (info.childrenLoading ? "loading" : "idle"),
			class: cn("-me-0.5", AFFORDANCE_BOX_CLASS, info.selectable && AFFORDANCE_HOVER_CLASS, info.childrenError && "text-destructive", info.childrenLoading && "pointer-events-none")
		}, affordanceIcon(info, "size-4 rtl:-scale-x-100"));

		if(info.selectable) {
			chevron.addEventListener("click", handlers.chevron);
		}

		if(info.asButton) {
			chevron.addEventListener("mousedown", (event) => event.preventDefault());
		}

		trailing = el("span", {
			"data-slot": "cascader-item-trailing",
			"aria-hidden": "true",
			class: "text-muted-foreground ms-auto flex shrink-0 items-center gap-1 text-xs tabular-nums"
		}, info.trailingCount > 0
			? el("span", Object.assign({ "data-slot": "cascader-item-count" }, info.showsSelectedCount ? { "data-selected-count": "" } : {}, {
				class: cn(info.showsSelectedCount && "text-primary!")
			}), String(info.trailingCount))
			: null, chevron);
	}

	return [
		expander,
		info.leadingCheckbox
			? (info.selectable ? checkboxMark(info.indeterminate) : el("span", { "data-slot": "cascader-item-checkbox-spacer", "aria-hidden": "true", class: "size-4 shrink-0" }))
			: null,
		node.icon ? el("span", { "data-slot": "cascader-item-icon", class: "text-muted-foreground flex shrink-0 items-center justify-center" }, iconNode(node.icon)) : null,
		el("span", { class: "flex min-w-0 flex-1 flex-col items-start gap-0.5" },
			customLabel !== null && customLabel !== undefined
				? resolve(cascader, customLabel)
				: [
					el("span", { class: "w-full truncate text-start" }, node.label),
					node.description ? el("span", { "data-slot": "cascader-item-description", class: "text-muted-foreground w-full truncate text-start text-xs" }, node.description) : null
				],
			info.showPath ? itemPath(cascader, node) : null),
		details ? el("span", { "data-slot": "cascader-item-details", class: "sr-only" }, details) : null,
		trailing,
		info.branch && tree && info.trailingCount > 0
			? el("span", Object.assign({ "data-slot": "cascader-item-count" }, info.showsSelectedCount ? { "data-selected-count": "" } : {}, {
				"aria-hidden": "true",
				class: cn("text-muted-foreground ms-auto shrink-0 text-xs tabular-nums", info.showsSelectedCount && "text-primary!")
			}), String(info.trailingCount))
			: null,
		showIndicator ? el("span", { "data-slot": "cascader-item-indicator", "aria-hidden": "true", class: INDICATOR_CLASS }, indicatorMark) : null
	];
};

const moreBody = (cascader, info, children) => {
	if(children && children.length) {
		return resolve(cascader, children);
	}

	const labels = cascader.labels;
	let text = labels.loadMore;

	if(info.error) {
		text = labels.error;
	} else if(info.loading) {
		text = info.node.count ? labels.loadingMore : labels.loading;
	}

	return [
		info.loading ? Loader2Icon({ class: "size-3.5 animate-spin", "aria-hidden": "true" }) : null,
		el("span", {}, text),
		info.error ? el("span", { class: "text-foreground font-medium" }, labels.retry) : null
	];
};

/**
 * One row. `options.node` is a thunk (rows are reused while their value stays
 * on screen); the rest are values or thunks overriding what the controller
 * would compute (`branch`, `selected`, `depth`, `expanded`, `as`, …).
 */
const itemRow = (cascader, options) => {
	const info = () => rowInfo(cascader, options);
	const asButton = options.as === "button";
	const tree = cascader.mode === "tree";
	const id = uid("cascader-item");
	const value = () => options.node().value;
	const more = () => isCascaderMoreNode(options.node());
	const extra = options.attributes || {};
	const hoverTimer = { id: null };
	const indentStyle = () => {
		const depth = info().depth;

		return tree && depth > 0 ? `--cascader-indent: ${depth * (options.indent === undefined ? 16 : options.indent)}px;` : "";
	};
	const className = () => {
		const current = info();

		if(more()) {
			return cn(ROW_SHELL_CLASS, ROW_FLUSH_CLASS, "text-muted-foreground justify-center gap-1.5 text-xs", !current.error && !current.loading && "hover:text-foreground",
				tree && "ps-[calc(var(--cascader-row-inset,8px)_+_var(--cascader-indent,0px))]!", read(options.class));
		}

		return cn(ROW_CLASS,
			current.leadingCheckbox || !current.showsIndicator || (current.branch && !cascader.branchesSelectable) ? ROW_FLUSH_CLASS : ROW_GUTTER_CLASS,
			tree && "ps-[calc(var(--cascader-row-inset,8px)_+_var(--cascader-indent,0px))]!",
			read(options.class));
	};
	const pressMore = () => {
		const current = info();
		const parent = moreParentOf(current.node);

		if(parent === null) {
			return;
		}

		if(current.error) {
			cascader.retryLevel(parent);
		} else if(!current.loading) {
			cascader.loadMore(parent);
		}
	};
	const handlers = {
		expander: (event) => {
			event.stopPropagation();

			const current = info();

			if(current.expanded) {
				if(!current.disabled || cascader.expanded().has(current.node.value)) {
					cascader.toggleExpanded(current.node.value);
				}
			} else if(!current.disabled) {
				cascader.navigate(current.node);
			}
		},
		chevron: (event) => {
			event.stopPropagation();

			const current = info();

			if(current.disabled) {
				return;
			}

			if(asButton) {
				cascader.navigateAt(current.node, current.depth);
			} else {
				cascader.navigate(current.node);
			}
		}
	};
	const body = () => {
		const current = info();

		return more() ? moreBody(cascader, current, options.children) : rowBody(cascader, current, handlers, options.children);
	};
	const shared = {
		"data-slot": "cascader-item",
		id,
		"data-more": () => (more() ? "" : null),
		"data-state": () => {
			if(!more()) {
				return null;
			}

			const current = info();

			if(current.error) {
				return "error";
			}

			return current.loading ? "loading" : "idle";
		},
		"data-branch": () => (!more() && info().branch ? "true" : null),
		"data-selected": () => (!more() && info().selected ? "true" : null),
		"data-indeterminate": () => (!more() && info().indeterminate ? "true" : null),
		"data-depth": () => String(info().depth),
		"data-expanded": () => (!more() && info().expanded ? "true" : null),
		style: indentStyle,
		class: className
	};
	let row = null;

	if(asButton) {
		row = el("button", Object.assign({}, shared, {
			type: "button",
			tabindex: "-1",
			disabled: () => (!more() && info().disabled) || null,
			"aria-disabled": () => (!more() && info().disabled ? "true" : null)
		}, extra), body);
		row.addEventListener("mousedown", (event) => event.preventDefault());
		row.addEventListener("click", (event) => {
			if(options.onClick) {
				options.onClick(event);
			}

			const current = info();

			if(more()) {
				pressMore();
				return;
			}

			if(current.disabled) {
				return;
			}

			if(current.branch && !current.selectable) {
				cascader.navigateAt(current.node, current.depth);
				return;
			}

			if(current.selectable) {
				cascader.commit(current.node);
			}
		});
	} else {
		row = el("div", Object.assign({}, shared, {
			role: tree ? "treeitem" : "option",
			"aria-selected": () => String(!more() && info().selected),
			"aria-disabled": () => (!more() && info().disabled ? "true" : null),
			"data-disabled": () => (!more() && info().disabled ? "" : null),
			"data-highlighted": () => (cascader.s.highlight === value() ? "" : null),
			"aria-level": tree ? () => String(info().depth + 1) : null,
			"aria-expanded": tree ? () => (!more() && info().branch ? String(info().expanded) : null) : null,
			"aria-haspopup": () => (!tree && !more() && info().branch ? "listbox" : null),
			"aria-checked": () => (!more() && info().indeterminate ? "mixed" : null)
		}, extra), body);

		const lastPointer = { x: null, y: null };

		row.addEventListener("pointerdown", (event) => event.preventDefault());
		row.addEventListener("mousedown", (event) => event.preventDefault());
		row.addEventListener("pointermove", (event) => {
			if(lastPointer.x === event.clientX && lastPointer.y === event.clientY) {
				return;
			}

			lastPointer.x = event.clientX;
			lastPointer.y = event.clientY;

			if(cascader.s.highlight !== value()) {
				cascader.setHighlight(value(), true);
			}
		});
		row.addEventListener("pointerleave", () => {
			lastPointer.x = null;
			lastPointer.y = null;
			clearTimeout(hoverTimer.id);

			if(cascader.s.pointer && cascader.s.highlight === value()) {
				cascader.setHighlight(null, true);
			}
		});

		if(cascader.expandTrigger === "hover" && cascader.mode === "columns") {
			row.addEventListener("pointerenter", () => {
				const current = info();

				if(!current.branch || current.disabled) {
					return;
				}

				clearTimeout(hoverTimer.id);
				hoverTimer.id = setTimeout(() => cascader.navigate(current.node), HOVER_EXPAND_DELAY);
			});
			onDispose(() => clearTimeout(hoverTimer.id));
		}

		row.addEventListener("click", (event) => {
			if(options.onClick) {
				options.onClick(event);
			}

			if(more()) {
				pressMore();
				return;
			}

			const current = info();

			if(current.disabled) {
				return;
			}

			cascader.press(current.node);
		});
	}

	// The input points at rows by id (aria-activedescendant); keep a value → row map.
	effect(() => {
		const key = value();

		untracked(() => {
			cascader.rows.set(key, row);
			cascader.s.rowsVersion += 1;
		});
		onDispose(() => {
			if(cascader.rows.get(key) === row) {
				cascader.rows.delete(key);
			}
		});
	});

	return row;
};

const ITEM_OPTIONS = ["node", "index", "depth", "showPath", "as", "expanded", "indent", "branch", "selectable", "selected", "indeterminate",
	"selectedCount", "loading", "error", "childrenLoading", "childrenError", "class", "onClick", "onclick"];

/**
 * One row, written out by hand (custom lists). `node` is required; the other
 * props override what the cascader would compute.
 */
export const CascaderItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ITEM_OPTIONS);

	return deferred((cascader) => itemRow(cascader, Object.assign({}, own, {
		node: () => read(own.node),
		onClick: own.onClick || own.onclick,
		attributes: rest,
		children
	})));
};

/** The rows of the current level (or the whole visible tree). A function child `(node, index) => row` renders them yourself. */
export const CascaderItems = (...args) => {
	const { children } = parseArgs(args);
	const render = children.find((child) => typeof child === "function" && !child[PART]) || null;

	return deferred((cascader) => {
		if(cascader.mode === "tree") {
			const rowsByValue = computed(() => new Map(cascader.treeRows().map((row, i) => [row.node.value, Object.assign({ i }, row)])));

			return list(() => cascader.treeRows().map((row) => row.node.value), (key) => key, (key) => {
				// The last known row: a collapse drops the key, and its bindings can
				// still re-run once before the list disposes them.
				const seen = { row: null };
				const row = () => {
					seen.row = rowsByValue().get(key) || seen.row;

					return seen.row;
				};

				if(render) {
					return resolve(cascader, render(row().node, row().i));
				}

				return itemRow(cascader, {
					node: () => row().node,
					depth: () => row().depth,
					expanded: () => row().expanded,
					branch: () => row().branch,
					attributes: {
						"aria-setsize": () => String(row().setSize),
						"aria-posinset": () => String(row().posInSet)
					}
				});
			});
		}

		const positions = computed(() => new Map(cascader.rendered().map((node, i) => [node.value, i])));

		return list(() => cascader.rendered().map((node) => node.value), (key) => key, (key) => {
			const node = () => cascader.renderedByValue().get(key) || cascader.resolveNode(key);

			if(render) {
				return resolve(cascader, render(node(), positions().get(key)));
			}

			return itemRow(cascader, {
				node,
				showPath: () => cascader.deepResults() !== null,
				attributes: {
					"aria-setsize": () => String(cascader.rendered().length),
					"aria-posinset": () => String((positions().get(key) ?? 0) + 1)
				}
			});
		});
	});
};

// --- groups, labels, separators ---------------------------------------------------

/** A labelled run of rows or actions. */
export const CascaderGroup = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred((cascader) => {
		const labelId = uid("cascader-label");
		const scoped = Object.assign(Object.create(cascader), { groupLabelId: labelId });
		const kids = resolve(scoped, children);
		const hasLabel = Boolean(scoped.groupLabelUsed);

		return el("div", Object.assign({ "data-slot": "cascader-group", role: "group" }, hasLabel ? { "aria-labelledby": labelId } : {}, rest, {
			class: cn("flex flex-col", own.class)
		}), kids);
	});
};

/** A heading: a group's label inside `CascaderGroup`, a plain caption elsewhere. */
export const CascaderLabel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred((cascader) => {
		const grouped = Boolean(cascader.groupLabelId);

		if(grouped) {
			cascader.groupLabelUsed = true;
		}

		return el("div", Object.assign({ "data-slot": "cascader-label" }, grouped ? { id: cascader.groupLabelId, "aria-hidden": "true" } : {}, rest, {
			class: cn(LABEL_CLASS, own.class)
		}), resolve(cascader, children));
	});
};

/** A hairline between runs. */
export const CascaderSeparator = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return deferred(() => el("div", Object.assign({
		"data-slot": "cascader-separator",
		role: "presentation",
		"aria-hidden": "true",
		"data-orientation": "horizontal"
	}, rest, {
		class: cn(SEPARATOR_CLASS, own.class)
	})));
};

// --- columns ---------------------------------------------------------------------

const columnEmpty = (cascader, column) => {
	const key = column.parent ? column.parent.value : CASCADER_ROOT_KEY;
	const loadState = cascader.loadState(key);
	let body = cascader.labels.empty;

	if(loadState && loadState.error) {
		const retry = el("button", { type: "button", "data-slot": "cascader-retry", class: COLUMN_RETRY_CLASS }, cascader.labels.retry);

		retry.addEventListener("click", () => {
			focusHome(retry);
			cascader.retryLevel(key);
		});
		body = [cascader.labels.error, " ", retry];
	} else if(loadState && loadState.loading) {
		body = el("span", { class: "flex items-center gap-1.5" }, Loader2Icon({ class: "size-3.5 animate-spin", "aria-hidden": "true" }), cascader.labels.loading);
	}

	return el("p", {
		"data-slot": "cascader-column-empty",
		"data-state": loadState && loadState.error ? "error" : (loadState && loadState.loading ? "loading" : "empty"),
		class: "text-muted-foreground px-2 py-1.5 text-sm"
	}, body);
};

/** One column: the active one is the listbox the input drives, the ones before it are groups of buttons. */
const columnPanel = (cascader, depth) => {
	const column = () => cascader.columns()[depth];

	return when(() => (column() ? (column().active ? "active" : "trail") : null), (kind) => {
		const active = kind === "active";
		const rows = () => column().items;
		const positions = computed(() => new Map(rows().map((node, i) => [node.value, i])));
		const body = el("div", Object.assign({
			"data-slot": "cascader-column",
			"data-active": active ? "true" : null,
			"data-depth": String(depth),
			id: `${cascader.baseId}-column-${depth}`,
			"aria-label": () => {
				const current = column();

				if(!current) {
					return null;
				}

				if(current.active && cascader.searchScope === "global" && cascader.deepResults()) {
					return cascader.labels.rootLevel;
				}

				return current.parent ? current.parent.label : cascader.labels.rootLevel;
			},
			class: CASCADER_ROWS_CLASS
		}, active ? { role: "listbox", tabindex: "-1", "aria-activedescendant": () => activeDescendant(cascader) } : { role: "group" }), () => (column() && column().items.length === 0 ? columnEmpty(cascader, column()) : null),
		list(() => (column() ? column().items.map((node) => node.value) : []), (key) => key, (key) => {
			const node = () => {
				const current = column();
				const found = current ? current.items.find((entry) => entry.value === key) : null;

				return found || cascader.resolveNode(key);
			};
			const isOpenRow = () => Boolean(column()) && column().activeValue === key;

			return itemRow(cascader, {
				node,
				as: active ? "option" : "button",
				depth: () => depth,
				class: () => (isOpenRow() ? "bg-accent/60 text-accent-foreground" : undefined),
				attributes: Object.assign({
					"data-open": () => (isOpenRow() ? "true" : null)
				}, active ? {
					"aria-setsize": () => String(rows().length),
					"aria-posinset": () => String((positions().get(key) ?? 0) + 1)
				} : {
					"aria-expanded": () => (isOpenRow() ? "true" : null),
					"aria-controls": () => (isOpenRow() ? `${cascader.baseId}-column-${depth + 1}` : null)
				})
			});
		}));

		if(active) {
			cascader.parts.list = body;
		}

		return el("div", {
			"data-slot": "cascader-column-bounds",
			"data-active": active ? "true" : null,
			"data-depth": String(depth),
			class: COLUMN_PANEL_CLASS
		}, scrollArea(CASCADER_SCROLL_CLASS, body));
	});
};

/** Columns mode: one column per level of the path, side by side. `columnWidth` (220), `maxHeight`. */
export const CascaderColumns = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "columnWidth", "maxHeight"]);

	return deferred((cascader) => {
		if(cascader.mode !== "columns") {
			return null;
		}

		const toCss = (entry) => (typeof entry === "number" ? `${entry}px` : entry);
		const height = own.maxHeight ?? cascader.maxHeight;

		return el("div", Object.assign({
			"data-slot": "cascader-columns",
			role: "group",
			"aria-label": cascader.labels.columnsLabel,
			style: Object.assign({ "--cascader-column-width": toCss(own.columnWidth === undefined ? 220 : own.columnWidth) }, height !== undefined && height !== null ? { "--cascader-max-height": toCss(height) } : {})
		}, rest, {
			class: cn("flex max-h-full min-h-0 items-stretch overflow-x-auto overscroll-x-contain", CASCADER_LIST_PAD_CLASS, own.class)
		}), list(() => cascader.columns().map((column) => column.depth), (depth) => depth, (depth) => columnPanel(cascader, depth)));
	});
};

// --- windowed rows -------------------------------------------------------------------

/**
 * The rows, windowed once a level is long (`virtualize`, or
 * `virtualizeThreshold` rows): only what is in view is in the DOM.
 * Below the threshold it renders like `CascaderItems`.
 */
export const CascaderVirtualItems = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["estimateSize", "overscan"]);

	return deferred((cascader) => {
		const threshold = cascader.own.virtualizeThreshold === undefined ? 100 : cascader.own.virtualizeThreshold;
		// Latched per level: a query narrowing a long level below the threshold
		// keeps the window instead of tearing it down on every keystroke.
		const latch = { key: null, on: false };
		const wanted = computed(() => {
			const key = cascader.mode === "tree" ? CASCADER_ROOT_KEY : cascader.currentLevelKey();
			const count = cascader.rendered().length;
			const wants = cascader.own.virtualize !== undefined ? Boolean(cascader.own.virtualize) : count >= threshold;

			if(latch.key !== key) {
				latch.key = key;
				latch.on = wants;
			} else if(wants) {
				latch.on = true;
			}

			return latch.on;
		});

		effect(() => {
			const on = wanted();

			untracked(() => {
				cascader.s.virtualized = on;
			});
		});
		onDispose(() => {
			cascader.s.virtualized = false;
		});

		return when(wanted, () => virtualRows(cascader, own), () => CascaderItems()[PART](cascader));
	});
};

/**
 * TanStack's virtualizer on qrp (`@tanstack/virtual-core`, as ReUI's
 * `useVirtualizer`): `tick` counts its changes so the window re-renders on
 * scroll and resize, the highlighted row always stays in the window, and a
 * new highlight is scrolled into view.
 */
const virtualRows = (cascader, own) => {
	const tree = cascader.mode === "tree";
	const flat = () => (tree ? cascader.treeRows() : cascader.rendered().map((node) => ({ node })));
	const size = own.estimateSize || cascader.own.estimateRowSize || 32;
	const overscan = own.overscan ?? cascader.own.overscan ?? 8;
	const tick = state({ n: 0 });
	// The list's own padding: rows are absolutely placed inside it.
	const gutter = { block: 0, inline: 0 };
	const current = { rows: untracked(flat), active: -1 };
	const scroller = () => {
		const content = spacer.parentElement;

		return content ? (content.closest("[data-slot=\"scroll-area-viewport\"]") || content) : null;
	};
	const options = () => ({
		count: current.rows.length,
		getScrollElement: scroller,
		estimateSize: () => size,
		overscan,
		getItemKey: (i) => (current.rows[i] ? current.rows[i].node.value : i),
		rangeExtractor: (range) => {
			const indices = new Set(defaultRangeExtractor(range));

			if(current.active !== -1) {
				indices.add(current.active);
			}

			return Array.from(indices).sort((x, y) => x - y);
		},
		observeElementRect,
		observeElementOffset,
		scrollToFn: elementScroll,
		onChange: () => {
			tick.n += 1;
		}
	});
	const virtualizer = new Virtualizer(options());
	const spacer = el("div", {
		role: "presentation",
		"data-slot": "cascader-virtual-spacer",
		style: () => {
			tick.n;

			return `height: ${virtualizer.getTotalSize()}px;`;
		}
	});
	const mounted = { cleanup: null };
	const update = () => {
		const content = spacer.parentElement;

		if(content && content.isConnected) {
			const styles = getComputedStyle(content);

			gutter.block = Number.parseFloat(styles.paddingTop) || 0;
			gutter.inline = Number.parseFloat(styles.paddingInlineStart || styles.paddingLeft) || 0;
		}

		virtualizer.setOptions(options());

		if(!mounted.cleanup && scroller()) {
			mounted.cleanup = virtualizer._didMount();
		}

		virtualizer._willUpdate();
		tick.n += 1;
	};

	effect(() => {
		const rows = flat();
		const active = cascader.highlightIndex();

		cascader.isOpen();
		untracked(() => {
			const countChanged = rows.length !== current.rows.length;

			current.rows = rows;
			current.active = active >= 0 && active < rows.length ? active : -1;
			update();

			if(current.active !== -1) {
				virtualizer.scrollToIndex(current.active, { align: "auto" });
			} else if(countChanged) {
				tick.n += 1;
			}
		});
	});
	queueMicrotask(update);
	onDispose(() => {
		if(mounted.cleanup) {
			mounted.cleanup();
		}
	});

	cascader.parts.virtual = true;

	const windowed = computed(() => {
		tick.n;

		return virtualizer.getVirtualItems().filter((item) => current.rows[item.index]);
	});
	const byKey = computed(() => new Map(windowed().map((item) => [item.key, item])));

	return [spacer, list(() => windowed().map((item) => item.key), (key) => key, (key) => {
		const seen = { item: null };
		const item = () => {
			seen.item = byKey().get(key) || seen.item;

			return seen.item;
		};
		const entry = () => current.rows[item().index] || { node: cascader.resolveNode(key) };
		const indent = () => {
			const depth = tree ? entry().depth || 0 : 0;

			return depth > 0 ? `--cascader-indent: ${depth * 16}px; ` : "";
		};
		const row = itemRow(cascader, Object.assign({
			node: () => entry().node,
			showPath: () => !tree && cascader.deepResults() !== null,
			attributes: {
				"data-index": () => String(item().index),
				style: () => `${indent()}position: absolute; top: 0px; inset-inline-start: ${gutter.inline}px; inset-inline-end: ${gutter.inline}px; transform: translateY(${item().start + gutter.block}px);`,
				"aria-setsize": () => String(tree ? entry().setSize : current.rows.length),
				"aria-posinset": () => String(tree ? entry().posInSet : item().index + 1)
			}
		}, tree ? {
			depth: () => entry().depth,
			expanded: () => entry().expanded,
			branch: () => entry().branch
		} : {}));

		// Measured, not estimated: a row with a description or a search path
		// is taller, and scrollToIndex would land on the wrong row otherwise.
		queueMicrotask(() => {
			if(row.isConnected) {
				virtualizer.measureElement(row);
			}
		});

		return row;
	})];
};

// --- footer, actions, submenus ----------------------------------------------------------

/**
 * Commands below the list. Arrow keys walk its buttons; Up from the first
 * goes back to the search field. Without children it renders the root's
 * `actions`.
 */
export const CascaderFooter = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "onKeyDown", "onkeydown"]);

	return deferred((cascader) => {
		const actions = cascader.own.actions || [];

		if(!children.length && !actions.length) {
			return null;
		}

		const footer = el("div", Object.assign({
			"data-slot": "cascader-footer",
			role: "group",
			"aria-label": cascader.labels.actionsLabel
		}, rest, {
			class: cn("border-border/60 flex shrink-0 flex-col gap-0.5 border-t", CASCADER_LIST_PAD_CLASS, "p-(--cascader-list-pad,4px)", own.class)
		}), children.length ? resolve(cascader, children) : footerActions(cascader, actions));

		footer.addEventListener("keydown", (event) => {
			const userHandler = own.onKeyDown || own.onkeydown;

			if(userHandler) {
				userHandler(event);
			}

			if(event.defaultPrevented || !FOOTER_SWALLOWED_KEYS.includes(event.key)) {
				return;
			}

			event.stopPropagation();

			if(event.key !== "ArrowDown" && event.key !== "ArrowUp") {
				return;
			}

			const stops = footerStops(footer);
			const at = stops.indexOf(document.activeElement);

			if(at === -1) {
				return;
			}

			event.preventDefault();

			const next = event.key === "ArrowDown" ? stops[at + 1] : stops[at - 1];

			if(next) {
				next.focus();
				return;
			}

			if(event.key === "ArrowUp" && at > 0) {
				return;
			}

			const panel = footer.closest("[data-slot=\"cascader-panel\"]");
			const input = panel ? panel.querySelector("[data-slot=\"cascader-input\"]") : null;

			if(input) {
				input.focus();
			}
		});

		return footer;
	});
};

const actionKey = (action, index) => (action.value ?? (typeof action.label === "string" ? action.label : String(index)));

const footerActions = (cascader, actions) => actions.map((action, i) => (action.items && action.items.length
	? CascaderSubmenu({ key: actionKey(action, i) },
		CascaderSubmenuTrigger({ icon: action.icon, disabled: action.disabled }, action.label),
		CascaderSubmenuContent(actionList(action.items)))
	: CascaderAction({ icon: action.icon, disabled: action.disabled, onSelect: action.onSelect }, action.label)))
	.map((piece) => resolve(cascader, piece));

const actionList = (items) => withCascader((cascader) => {
	const runs = items.reduce((all, item) => {
		const last = all[all.length - 1];

		if(last && last.group === item.group) {
			last.items.push(item);
		} else {
			all.push({ group: item.group, items: [item] });
		}

		return all;
	}, []);
	const renderAction = (item) => CascaderAction({
		icon: item.icon,
		disabled: item.disabled,
		onSelect: () => {
			if(item.onSelect) {
				item.onSelect();
			}

			if(cascader.submenu) {
				cascader.submenu.close();
			}
		}
	}, item.label);

	return runs.map((run) => (run.group
		? CascaderGroup({ class: "gap-0.5" }, CascaderLabel(run.group), run.items.map(renderAction))
		: run.items.map(renderAction)));
});

const actionIcon = (icon) => (icon ? el("span", { "data-slot": "cascader-action-icon", class: "text-muted-foreground flex shrink-0 items-center justify-center" }, iconNode(icon)) : null);

/** A command row: `icon`, `onSelect`, `disabled`. Inside a submenu it is a menuitem. */
export const CascaderAction = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "icon", "onSelect", "onClick", "onclick", "onKeyDown", "onkeydown", "disabled"]);

	return deferred((cascader) => {
		const disabled = () => Boolean(read(own.disabled));
		const inMenu = Boolean(cascader.submenu);
		const button = el("button", Object.assign({
			type: "button",
			"data-slot": "cascader-action",
			"aria-disabled": () => (disabled() ? "true" : null),
			"data-disabled": () => (disabled() ? "" : null)
		}, inMenu ? { role: "menuitem", tabindex: "-1" } : {}, rest, {
			class: cn(CASCADER_ACTION_CLASS, own.class)
		}), actionIcon(own.icon), el("span", { class: "min-w-0 flex-1 truncate text-start" }, resolve(cascader, children)));

		button.addEventListener("click", (event) => {
			if(disabled()) {
				event.preventDefault();
				return;
			}

			const userClick = own.onClick || own.onclick;

			if(userClick) {
				userClick(event);
			}

			if(!event.defaultPrevented && own.onSelect) {
				own.onSelect();
			}
		});
		button.addEventListener("keydown", (event) => {
			if(disabled()) {
				if(event.key === "Enter" || event.key === " ") {
					event.preventDefault();
				}

				return;
			}

			const userHandler = own.onKeyDown || own.onkeydown;

			if(userHandler) {
				userHandler(event);
			}
		});

		return button;
	});
};

/**
 * A footer row that opens a flyout menu: `CascaderSubmenu(CascaderSubmenuTrigger(…), CascaderSubmenuContent(…))`.
 * `open` / `defaultOpen` / `onOpenChange`.
 */
export const CascaderSubmenu = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["open", "defaultOpen", "onOpenChange", "key"]);

	return deferred((cascader) => {
		const open = controllable(own.open, Boolean(own.defaultOpen), own.onOpenChange);
		const submenu = {
			open,
			triggerId: uid("cascader-submenu-trigger"),
			row: null,
			keyboard: false,
			close: () => open.set(false),
			setOpen: (next) => open.set(next)
		};
		const scoped = Object.assign(Object.create(cascader), { submenu, submenuTrigger: true });

		onChange(() => Boolean(open.get()), (isOpen) => cascader.setFlyoutOpen(isOpen));
		onDispose(() => {
			if(open.get()) {
				cascader.setFlyoutOpen(false);
			}
		});

		return resolve(scoped, children);
	});
};

/** The submenu's own controls inside `CascaderSubmenuContent`: `{ open, close, setOpen }`. */
export const useCascaderSubmenu = (cascader) => {
	if(!cascader || !cascader.submenu) {
		throw new Error("useCascaderSubmenu must be used within a CascaderSubmenu");
	}

	return cascader.submenu;
};

/** The row that opens the submenu (Right Arrow, Enter, a click). */
export const CascaderSubmenuTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "icon", "disabled", "onClick", "onclick", "onKeyDown", "onkeydown"]);

	return deferred((cascader) => {
		const submenu = useCascaderSubmenu(cascader);
		const disabled = () => Boolean(read(own.disabled));
		const button = el("button", Object.assign({
			type: "button",
			id: submenu.triggerId,
			"data-slot": "cascader-submenu-trigger",
			"aria-haspopup": "menu",
			"aria-expanded": () => String(Boolean(submenu.open.get())),
			"aria-controls": () => (submenu.open.get() && submenu.contentId ? submenu.contentId : null),
			"aria-disabled": () => (disabled() ? "true" : null),
			"data-disabled": () => (disabled() ? "" : null),
			"data-popup-open": () => (submenu.open.get() ? "" : null)
		}, rest, {
			class: cn(CASCADER_ACTION_CLASS, "aria-expanded:bg-accent aria-expanded:text-accent-foreground", own.class)
		}),
		actionIcon(own.icon),
		el("span", { class: "min-w-0 flex-1 truncate text-start" }, resolve(cascader, children)),
		el("span", { class: "sr-only" }, ", ", cascader.labels.submenuAffordance),
		ChevronRightIcon({ "aria-hidden": "true", class: "text-muted-foreground -me-0.5 size-4 shrink-0 rtl:-scale-x-100" }));

		submenu.row = button;
		button.addEventListener("click", (event) => {
			if(disabled()) {
				event.preventDefault();
				return;
			}

			const userClick = own.onClick || own.onclick;

			if(userClick) {
				userClick(event);
			}

			if(!event.defaultPrevented) {
				submenu.setOpen(!submenu.open.get());
			}
		});
		button.addEventListener("keydown", (event) => {
			if(disabled()) {
				if(event.key === "Enter" || event.key === " ") {
					event.preventDefault();
				}

				return;
			}

			const userHandler = own.onKeyDown || own.onkeydown;

			if(userHandler) {
				userHandler(event);
			}

			if(event.defaultPrevented) {
				return;
			}

			if(event.key === "Enter" || event.key === " ") {
				submenu.keyboard = true;
				return;
			}

			if(event.key !== (isRtl(button) ? "ArrowLeft" : "ArrowRight")) {
				return;
			}

			event.preventDefault();
			submenu.keyboard = true;
			submenu.setOpen(true);
		});

		return button;
	});
};

const menuItems = (popup) => Array.from(popup.querySelectorAll("[role=\"menuitem\"]:not([disabled])"));

/** The flyout: `side` ("inline-end"), `align` ("end"), `sideOffset` (8). Arrows, Home/End and typeahead move between items. */
export const CascaderSubmenuContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "side", "align", "sideOffset", "alignOffset", "onKeyDown", "onkeydown"]);

	return deferred((cascader) => {
		const submenu = useCascaderSubmenu(cascader);
		const typeahead = { buffer: "", at: 0 };
		const popup = el("div", Object.assign({
			"data-slot": "cascader-submenu-content",
			id: uid("cascader-submenu"),
			role: "menu",
			"aria-orientation": "vertical",
			"aria-labelledby": submenu.triggerId,
			tabindex: "-1",
			"data-menu-target": "",
			"data-open": () => (submenu.open.get() ? "" : null),
			"data-closed": () => (submenu.open.get() ? null : "")
		}, rest, {
			class: cn(FLYOUT_SURFACE_CLASS, "flex max-w-(--available-width) min-w-48 flex-col gap-0.5 outline-hidden", CASCADER_LIST_PAD_CLASS, "p-(--cascader-list-pad,4px)", own.class)
		}), resolve(cascader, children));
		const closeAndReturn = () => {
			submenu.close();

			if(submenu.row) {
				submenu.row.focus();
			}
		};

		submenu.contentId = popup.id;
		popup.addEventListener("keydown", (event) => {
			const userHandler = own.onKeyDown || own.onkeydown;

			if(userHandler) {
				userHandler(event);
			}

			event.stopPropagation();

			if(event.defaultPrevented) {
				return;
			}

			const items = menuItems(popup);

			if(items.length === 0) {
				return;
			}

			const at = items.indexOf(document.activeElement);
			const move = (next) => {
				event.preventDefault();
				items[(next + items.length) % items.length].focus();
			};
			const closeKey = isRtl(popup) ? "ArrowRight" : "ArrowLeft";

			if(event.key === "ArrowDown") {
				move(at + 1);
				return;
			}

			if(event.key === "ArrowUp") {
				move(at === -1 ? items.length - 1 : at - 1);
				return;
			}

			if(event.key === "Home") {
				move(0);
				return;
			}

			if(event.key === "End") {
				move(items.length - 1);
				return;
			}

			if(event.key === closeKey) {
				event.preventDefault();
				closeAndReturn();
				return;
			}

			if(event.key === "Tab") {
				closeAndReturn();
				return;
			}

			if(event.key === "Escape") {
				event.preventDefault();
				closeAndReturn();
				return;
			}

			if(event.key.length !== 1 || event.metaKey || event.ctrlKey || event.altKey) {
				return;
			}

			typeahead.buffer = event.timeStamp - typeahead.at > 500 ? event.key : typeahead.buffer + event.key;
			typeahead.at = event.timeStamp;

			const prefix = typeahead.buffer.toLowerCase();
			const from = at === -1 ? 0 : at;
			const split = typeahead.buffer.length > 1 ? from : from + 1;
			const hit = items.slice(split).concat(items.slice(0, split)).find((item) => (item.textContent || "").trim().toLowerCase().startsWith(prefix));

			if(hit) {
				event.preventDefault();
				hit.focus();
			}
		});

		const open = { get: () => Boolean(submenu.open.get()), set: (next) => submenu.setOpen(next) };

		floatPopup({
			popup,
			open,
			side: own.side || "inline-end",
			align: own.align || "end",
			sideOffset: own.sideOffset === undefined ? 8 : own.sideOffset,
			alignOffset: own.alignOffset,
			inside: () => [submenu.row].filter(Boolean),
			reference: () => submenu.row,
			onDismiss: () => submenu.close(),
			onOpen: () => {
				const byKeyboard = submenu.keyboard;

				submenu.keyboard = false;

				const first = byKeyboard ? menuItems(popup)[0] : null;

				(first || popup).focus({ preventScroll: true });
			}
		});

		// A command that closes the menu (`close()` from useCascaderSubmenu)
		// leaves focus on a row that is going away: Base UI returns it to the
		// submenu's trigger row.
		onChange(open.get, (isOpen) => {
			const active = document.activeElement;

			if(!isOpen && submenu.row && submenu.row.isConnected && (!active || active === document.body || popup.contains(active))) {
				submenu.row.focus({ preventScroll: true });
			}
		});

		return null;
	});
};

/** True when the root was given `actions`. */
export const useCascaderHasActions = (cascader) => Boolean((cascader.own.actions || []).length);

// --- chips ----------------------------------------------------------------------------

/** One selected value as a chip, with a remove button. */
export const CascaderChip = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "node", "showPath", "maxSegments", "showRemove", "onRemove"]);

	return deferred((cascader) => chip(cascader, own, rest, children));
};

const chip = (cascader, own, rest, children) => {
	const node = read(own.node);
	const chain = own.showPath ? getCascaderPath(cascader.index(), node.value) : [];
	const segments = collapseCascaderPath(chain, { maxSegments: own.maxSegments === undefined ? 2 : own.maxSegments, collapse: "start" });
	const label = segments.length
		? segments.map((segment) => (segment.type === "node" ? segment.node.label : "…")).join(` ${cascader.labels.pathSeparator} `)
		: node.label;
	const remove = () => {
		if(own.onRemove) {
			own.onRemove();
			return;
		}

		cascader.setSelection(cascader.selectedValues().filter((entry) => entry !== node.value));
	};
	const removeButton = own.showRemove === false ? null : el("button", {
		type: "button",
		tabindex: "-1",
		"data-slot": "cascader-chip-remove",
		"aria-label": cascader.labels.removeChip(label),
		class: CHIP_REMOVE_CLASS
	}, XIcon({ class: "pointer-events-none" }));
	const node2 = el("div", Object.assign({ "data-slot": "cascader-chip" }, rest, {
		class: cn(CHIP_CLASS, "has-disabled:pointer-events-none has-disabled:cursor-not-allowed has-disabled:opacity-50", own.class)
	}), children.length ? resolve(cascader, children) : el("span", { class: "truncate" }, label), removeButton);

	if(removeButton) {
		removeButton.addEventListener("click", (event) => {
			event.stopPropagation();
			remove();
		});
	}

	node2.addEventListener("keydown", (event) => {
		if(event.key === "Backspace" || event.key === "Delete") {
			event.preventDefault();
			remove();
		}
	});

	return node2;
};

/**
 * The selection as chips (multiple). `strategy`: "all", "parent" (topmost
 * selected only) or "child" (deepest only); `placeholder` when empty.
 */
export const CascaderChips = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "placeholder", "strategy"]);
	const render = children.find((child) => typeof child === "function" && !child[PART]) || null;
	const strategy = own.strategy || "all";

	return deferred((cascader) => {
		const nodes = () => {
			const selected = cascader.selectedValues();
			const shown = strategy === "all" ? selected : getCascaderCheckedValues(cascader.index(), selected, strategy);

			return shown.map(cascader.resolveNode);
		};
		const removeClosure = (node) => cascader.setSelection(applyCascadeSelection(cascader.index(), cascader.selectedValues(), node.value, false, cascader.isSelectable), "deselect");

		return el("div", Object.assign({
			"data-slot": "cascader-chips",
			"aria-label": cascader.labels.chipsLabel,
			"aria-invalid": () => (cascader.invalid() ? "true" : null)
		}, rest, {
			class: cn(CHIPS_CLASS, own.class)
		}), () => {
			const shown = nodes();

			if(render) {
				return resolve(cascader, render(shown));
			}

			if(children.length) {
				return resolve(cascader, children);
			}

			if(shown.length === 0) {
				return el("span", { "data-slot": "cascader-chips-placeholder", class: "text-muted-foreground truncate" }, own.placeholder ?? null);
			}

			const ambiguous = ambiguousLabels(shown);

			return shown.map((node) => chip(cascader, Object.assign({ node, showPath: ambiguous.has(node.value) }, strategy !== "all" ? { onRemove: () => removeClosure(node) } : {}), {}, []));
		});
	});
};

/** A ref-like holder for `CascaderContent({ anchor })`. */
export const useCascaderAnchor = () => ({ current: null });
