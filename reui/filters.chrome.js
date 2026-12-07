/**
 * reui/filters.chrome.js — the Filters machinery behind the public
 * reui/filters.js: the shared context (schema index, labels, operators, the
 * query and its one mutation boundary, the draft, the stores), the editors,
 * the chip row and the parts the advanced builder (reui/filters.advanced.js)
 * reuses. Every edit goes through `createFiltersContext`, so `disabled`,
 * `readOnly` and `onBeforeQueryChange` gate them all.
 *
 * Ported from ReUI (https://reui.io/docs/components/filters, MIT, Keenthemes).
 */

import { el, state, effect, untracked, batch, list, when, scoped, onDispose } from "@nemanjan00/qrp";
import { parseArgs, cn, read, uid, controllable, variants } from "../utils/index.js";
import { openLayer } from "../utils/layer.js";
import { Button } from "../components/button.js";
import { ButtonGroup, ButtonGroupText } from "../components/button-group.js";
import { PopoverContent } from "../components/popover.js";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "../components/dropdown-menu.js";
import { Input } from "../components/input.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import {
	CheckIcon, XIcon, ChevronRightIcon, ListFilterPlusIcon, EllipsisVerticalIcon, CopyIcon, ArrowLeftRightIcon,
	LayersIcon, SlidersHorizontalIcon, Trash2Icon, CornerDownRightIcon
} from "../icons/index.js";
import {
	isFilterRule, isFilterGroup, createFilterRule, createFilterGroup, createFilterQuery, flattenFilterRules,
	countFilterRules, findFilterNode, findFilterRule, updateFilterRule, removeFilterNode, insertFilterNode,
	duplicateFilterNode, setFilterCombinator, toggleFilterCombinator, moveFilterNode, moveFilterNodeTo,
	copyFilterNodeTo, wrapFilterNodeInGroup, unwrapFilterGroup, clearFilterQuery, buildFilterIndex,
	computeFilterSchemaSignature, getFilterField, getFilterFieldChain, formatFilterPath, collapseFilterPath,
	createFilterIdFactory, createFilterOperators, DEFAULT_FILTER_OPERATORS, DEFAULT_FILTER_OPERATOR_LABELS,
	resolveFilterOperators, visibleFilterOperators, getFilterOperator, getFilterArity, operatorTakesValue,
	negateFilterOperator, coerceFilterValue, getDefaultFilterOperator, resolveFilterLabels, filterDraftReducer,
	isFilterDraftCommittable, isFilterLocked, filterReadOnlyProps, filterControlSizes, joinFilterPath,
	splitFilterPath, getFilterFieldCount, applyFilterExclusiveSelection, normalizeFilterQuery,
	filterFilterOptions, warnFilterOnce, findFilterSchemaIssues, FILTER_FIELD_PICKER_CLASS, FILTER_MENU_CLASS,
	FILTER_MENU_LABEL_CLASS
} from "./filters.core.js";
import { filterListbox } from "./filters.menu.js";
import { FiltersAdvanced } from "./filters.advanced.js";

/* -------------------------------------------------------------------------- */
/*                                  Classes                                   */
/* -------------------------------------------------------------------------- */

export const filtersBarVariants = variants("flex flex-wrap items-center", {
	variants: {
		size: {
			sm: "gap-1.5",
			default: "gap-2"
		}
	},
	defaultVariants: { size: "default" }
});

// The base-vega ButtonGroup a chip IS: the chip owns its slot, so these are
// ReUI's classes, compared verbatim.
const CHIP_CLASS = "flex w-fit items-stretch *:focus-visible:z-10 *:focus-visible:relative [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-md has-[>[data-slot=button-group]]:gap-2 [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0 *:data-slot:rounded-r-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-md!";

const SEGMENT_CLASS = "bg-background dark:bg-input/30 cursor-default gap-1.5 px-2.5";
const TRIGGER_SEGMENT_CLASS = "hover:bg-accent bg-background dark:bg-input/30 cursor-default gap-2 px-2.5";
const POPOVER_EXTRA = "data-closed:animate-out data-open:animate-in";

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

/** A schema icon may be a node shared by many fields: draw a copy each time. */
export const renderFilterIcon = (icon) => {
	if(!icon) {
		return null;
	}

	if(typeof icon === "function") {
		return icon();
	}

	if(typeof Node !== "undefined" && icon instanceof Node) {
		return icon.cloneNode(true);
	}

	return icon;
};

const valuesOf = (value) => {
	if(value === undefined || value === null) {
		return [];
	}

	return Array.isArray(value) ? value : [value];
};

/**
 * A popup hung off `trigger`, built fresh on each open: what Base UI's
 * Popover does. The trigger wears `aria-expanded`, `aria-haspopup`, and
 * `aria-controls` plus `data-state="open"` only while open. On close focus
 * returns to the trigger unless `restoreFocus()` says otherwise.
 *
 * @param {object} options
 * @param {HTMLElement} options.trigger
 * @param {Function} options.open () => boolean
 * @param {Function} options.setOpen (boolean) => void
 * @param {Function} options.build () => content element (built inside a scope)
 * @param {string} [options.align]
 * @param {string} [options.haspopup]
 * @param {Function} [options.onOpened] (content) => void, after it is shown
 * @param {Function} [options.restoreFocus] () => boolean, asked on close
 * @param {Function} [options.onClosed] () => void, once the content left the DOM
 * @param {boolean} [options.toggle] clicking the trigger toggles (default true)
 */
export const filterPopover = (options) => {
	const trigger = options.trigger;
	let layer = null;
	let scope = null;
	let content = null;

	if(!trigger.id) {
		trigger.id = uid("filters-trigger");
	}

	trigger.setAttribute("aria-haspopup", options.haspopup || "dialog");

	if(options.toggle !== false) {
		trigger.addEventListener("click", () => {
			if(trigger.hasAttribute("disabled")) {
				return;
			}

			options.setOpen(!untracked(options.open));
		});
	}

	const close = () => {
		if(!layer) {
			return;
		}

		const closing = layer;
		const closingScope = scope;
		const closingContent = content;
		const refocus = options.restoreFocus ? options.restoreFocus() : true;
		const focusInside = closingContent.contains(document.activeElement) || document.activeElement === document.body || document.activeElement === null;

		layer = null;
		scope = null;
		content = null;
		trigger.removeAttribute("aria-controls");
		trigger.removeAttribute("data-state");
		trigger.setAttribute("aria-expanded", "false");

		closing.close().then(() => {
			closingScope.dispose();

			if(options.onClosed) {
				options.onClosed();
			}
		});

		if(refocus && focusInside && trigger.isConnected) {
			trigger.focus({ preventScroll: true });
		}
	};

	const show = () => {
		if(layer) {
			return;
		}

		scope = untracked(() => scoped(options.build));
		content = scope.value;
		content.id = content.id || uid("filters-popup");
		trigger.setAttribute("aria-controls", content.id);
		trigger.setAttribute("aria-expanded", "true");
		trigger.setAttribute("data-state", "open");
		layer = untracked(() => openLayer({
			content,
			inside: [trigger],
			focus: false,
			anchor: { reference: trigger, side: "bottom", align: fitAlign(trigger, content, options.align || "start"), sideOffset: 4 },
			onDismiss: () => options.setOpen(false)
		}));

		if(options.onOpened) {
			options.onOpened(content);
		}
	};

	trigger.setAttribute("aria-expanded", "false");

	effect(() => {
		if(options.open()) {
			untracked(show);
		} else {
			untracked(close);
		}
	});

	onDispose(() => {
		if(layer) {
			const closing = layer;
			const closingScope = scope;

			layer = null;
			closing.close().then(() => closingScope.dispose());
		}
	});

	return trigger;
};

/**
 * Floating UI flips the ALIGNMENT when the popup would cross the viewport
 * edge (Base UI does, qrp's `anchored` only shifts), so a start-aligned panel
 * off a trigger near the right edge hangs from the trigger's end instead.
 */
const fitAlign = (trigger, content, align) => {
	if(typeof window === "undefined" || !trigger.getBoundingClientRect) {
		return align;
	}

	const probe = content.style.cssText;

	content.style.cssText = `${probe};position:fixed;visibility:hidden;left:0;top:0`;
	document.body.append(content);

	const width = content.getBoundingClientRect().width;

	content.remove();
	content.style.cssText = probe;

	const rect = trigger.getBoundingClientRect();
	const room = window.innerWidth;

	if(align === "start" && rect.left + width > room && rect.right - width >= 0) {
		return "end";
	}

	if(align === "end" && rect.right - width < 0 && rect.left + width <= room) {
		return "start";
	}

	return align;
};

/** Moves focus to the content's `[data-autofocus]`, else its first input. */
const FOCUSABLE = "input:not([aria-hidden]):not([type=hidden]), textarea, button:not([disabled]):not([tabindex='-1']), [tabindex='0']";

export const focusInto = (content) => {
	const marked = content.querySelector("[data-autofocus]");
	const target = (marked && (marked.matches(FOCUSABLE) ? marked : marked.querySelector(FOCUSABLE))) || content.querySelector(FOCUSABLE) || content;

	target.focus({ preventScroll: true });
};

/** A dropdown menu whose trigger reads like Base UI's: no `aria-controls` or `data-state` while closed. */
export const filterDropdown = (ctx, options) => {
	const open = options.open;
	const trigger = options.trigger;
	// `dynamic`: the items are rebuilt on each OPEN (Base UI mounts the popup
	// only while open), for menus whose items depend on the tree (Move to…).
	// Kept through the close, or the focused item would leave the DOM before
	// the layer hands focus back to the trigger.
	const opens = state({ seq: 0 });
	const items = options.dynamic ? [when(() => opens.seq || null, () => untracked(options.items))] : options.items();

	if(options.dynamic) {
		effect(() => {
			if(open.get()) {
				untracked(() => {
					opens.seq += 1;
				});
			}
		});
	}

	const content = DropdownMenuContent({ align: "end", class: cn(FILTER_MENU_CLASS, ctx.menuClassName()) }, ...items);

	trigger.id = trigger.id || uid("filters-menu-trigger");

	const node = DropdownMenu({
		open: () => open.get(),
		onOpenChange: (next) => {
			if(next && isFilterLocked(ctx.flags())) {
				return;
			}

			open.set(next);
		}
	}, DropdownMenuTrigger(trigger), content);

	content.setAttribute("aria-labelledby", trigger.id);
	content.removeAttribute("aria-orientation");
	// Base UI's menu is a roving tabindex: the focused item is the tab stop.
	content.addEventListener("focusin", (event) => {
		content.querySelectorAll("[role=menuitem]").forEach((item) => item.setAttribute("tabindex", item === event.target ? "0" : "-1"));
	});
	content.querySelectorAll("[data-slot=dropdown-menu-item]").forEach((item) => {
		item.id = item.id || uid("filters-menu-item");
	});

	effect(() => {
		const isOpen = open.get();

		untracked(() => {
			if(!isOpen) {
				trigger.removeAttribute("aria-controls");
				trigger.removeAttribute("data-state");
			} else {
				trigger.setAttribute("aria-controls", content.id);

				if(typeof requestAnimationFrame === "function") {
					requestAnimationFrame(() => {
						content.querySelectorAll("[data-slot=dropdown-menu-item]").forEach((item) => {
							item.id = item.id || uid("filters-menu-item");
						});

						if(open.get() && !content.contains(document.activeElement)) {
							content.setAttribute("tabindex", "-1");
							content.focus({ preventScroll: true });
						}
					});
				}
			}
		});
	});

	return node;
};

/* -------------------------------------------------------------------------- */
/*                                   Stores                                   */
/* -------------------------------------------------------------------------- */

/** Which chip or row owns the single tab stop, and whether to auto-open a segment. */
const createFocusStore = () => {
	const s = state({ id: null, segment: null, autoOpen: false });

	return {
		get: () => ({ id: s.id, segment: s.segment, autoOpen: s.autoOpen }),
		id: () => s.id,
		segment: () => s.segment,
		autoOpen: () => s.autoOpen,
		set: (next) => {
			if(next.id === s.id && next.segment === s.segment && next.autoOpen === s.autoOpen) {
				return;
			}

			batch(() => {
				s.id = next.id;
				s.segment = next.segment;
				s.autoOpen = next.autoOpen;
			});
		}
	};
};

/** Which rules had a value committed (errors may show) and which still wait for an attribute. */
const createRowStateStore = () => {
	const touched = new Set();
	const pending = new Set();
	const s = state({ version: 0 });
	const bump = () => {
		s.version += 1;
	};

	return {
		version: () => s.version,
		has: (id) => {
			s.version;

			return touched.has(id);
		},
		mark: (id) => {
			if(!touched.has(id)) {
				touched.add(id);
				bump();
			}
		},
		unmark: (id) => {
			if(touched.delete(id)) {
				bump();
			}
		},
		isPending: (id) => {
			s.version;

			return pending.has(id);
		},
		markPending: (id) => {
			if(!pending.has(id)) {
				pending.add(id);
				bump();
			}
		},
		resolvePending: (id) => {
			if(pending.delete(id)) {
				bump();
			}
		},
		reset: () => {
			if(touched.size || pending.size) {
				touched.clear();
				pending.clear();
				bump();
			}
		}
	};
};

/** The value-to-label store every option service under one root shares. */
const createResolutionStore = () => {
	const resolved = new Map();
	const claimed = new Map();
	const s = state({ version: 0 });
	const bucket = (key) => {
		if(!resolved.has(key)) {
			resolved.set(key, new Map());
		}

		return resolved.get(key);
	};

	return {
		version: () => s.version,
		get: (key, value) => {
			s.version;

			return resolved.has(key) ? resolved.get(key).get(value) : undefined;
		},
		set: (key, options) => {
			const map = bucket(key);
			const landed = options.filter((option) => !map.has(option.value)).length > 0;

			options.forEach((option) => map.set(option.value, option));

			if(landed) {
				s.version += 1;
			}
		},
		claim: (key, values) => {
			if(!claimed.has(key)) {
				claimed.set(key, new Set());
			}

			const set = claimed.get(key);
			const map = resolved.get(key);
			const fresh = values.filter((value) => !set.has(value) && !(map && map.has(value)));

			fresh.forEach((value) => set.add(value));

			return fresh;
		},
		release: (key, values) => {
			const set = claimed.get(key);

			if(set) {
				values.forEach((value) => set.delete(value));
			}
		}
	};
};

/* -------------------------------------------------------------------------- */
/*                               Option service                               */
/* -------------------------------------------------------------------------- */

const fieldKey = (ctx, field) => {
	if(!field) {
		return null;
	}

	const entry = ctx.index().all.find((candidate) => candidate.field === field);

	return entry ? joinFilterPath(entry.path) : `#${field.id}`;
};

/**
 * The option state an option-backed editor receives: static options filtered
 * locally, or `loadOptions` paged, debounced and aborted.
 *
 * @returns {object} reactive `{ items, loading, error, hasMore, query, setQuery, loadMore, retry, resolve }`
 */
export const createFilterOptions = (ctx, field, enabled, debounceMs = 250) => {
	const s = state({ query: "", items: [], loading: false, error: false, hasMore: false, cursor: undefined });
	const key = fieldKey(ctx, field);
	let requestId = 0;
	let controller = null;

	if(field && field.options && ctx.resolution && key) {
		ctx.resolution.set(key, field.options);
	}

	const run = (text, cursor, append) => {
		if(!field || !field.loadOptions) {
			return;
		}

		if(controller) {
			controller.abort();
		}

		controller = typeof AbortController === "undefined" ? null : new AbortController();
		requestId += 1;

		const id = requestId;

		batch(() => {
			s.loading = true;
			s.error = false;

			if(!append) {
				s.items = [];
			}
		});

		Promise.resolve(field.loadOptions(text, { signal: controller ? controller.signal : undefined, cursor })).then((result) => {
			if(id !== requestId) {
				return;
			}

			const normalized = Array.isArray(result) ? { items: result } : result;

			batch(() => {
				s.items = append ? s.items.concat(normalized.items) : normalized.items;
				s.loading = false;
				s.error = false;
				s.hasMore = normalized.hasMore === undefined ? Boolean(normalized.nextCursor) : normalized.hasMore;
				s.cursor = normalized.nextCursor;
			});

			if(ctx.resolution && key && normalized.items.length) {
				ctx.resolution.set(key, normalized.items);
			}
		}, (error) => {
			if(id !== requestId || (error && error.name === "AbortError")) {
				return;
			}

			batch(() => {
				s.loading = false;
				s.error = true;
				s.hasMore = false;
			});
		});
	};

	if(enabled && field && field.loadOptions) {
		let timer = null;

		effect(() => {
			const text = s.query;

			clearTimeout(timer);
			timer = setTimeout(() => untracked(() => run(text, undefined, false)), debounceMs);
		});

		onDispose(() => {
			clearTimeout(timer);

			if(controller) {
				controller.abort();
			}
		});
	}

	const resolve = (value) => {
		const declared = field && field.options ? field.options.find((option) => option.value === value) : undefined;

		if(declared) {
			return declared;
		}

		const shared = ctx.resolution && key ? ctx.resolution.get(key, value) : undefined;

		return shared || s.items.find((option) => option.value === value);
	};

	return {
		get items() {
			if(field && field.loadOptions) {
				return s.items;
			}

			return filterFilterOptions(field && field.options ? field.options : [], normalizeFilterQuery(s.query));
		},
		get loading() {
			return s.loading;
		},
		get error() {
			return s.error;
		},
		get hasMore() {
			return s.hasMore;
		},
		get query() {
			return s.query;
		},
		setQuery: (text) => {
			s.query = text;
		},
		loadMore: () => {
			if(s.hasMore && !s.loading) {
				run(s.query, s.cursor, true);
			}
		},
		retry: () => run(s.query, undefined, false),
		resolve
	};
};

/** Resolves stored values the loader never returned, through `field.resolveValues`. */
export const resolveStoredValues = (ctx, field, values) => {
	if(!field || !field.resolveValues || !ctx.resolution) {
		return;
	}

	const key = fieldKey(ctx, field);
	const missing = values.map(String).filter((value) => !(field.options && field.options.some((option) => option.value === value)) && untracked(() => ctx.resolution.get(key, value)) === undefined);
	const wanted = ctx.resolution.claim(key, missing);

	if(wanted.length) {
		Promise.resolve(field.resolveValues(wanted)).then((options) => ctx.resolution.set(key, options), () => ctx.resolution.release(key, wanted));
	}
};

/* -------------------------------------------------------------------------- */
/*                                  The menu                                  */
/* -------------------------------------------------------------------------- */

const menuRow = (labels) => (node, itemState) => [
	node.data && node.data.divider ? el("span", {
		"data-slot": "filter-menu-divider",
		"aria-hidden": "true",
		class: "bg-border absolute inset-x-[calc(var(--cascader-list-pad,4px)*-1)] -top-1 h-px"
	}) : null,
	node.icon ? el("span", { "data-slot": "filter-menu-icon", class: "text-muted-foreground flex shrink-0 items-center justify-center" }, renderFilterIcon(node.icon)) : null,
	el("span", { class: "flex min-w-0 flex-1 flex-col items-start gap-0.5" },
		el("span", { class: "w-full truncate text-start" }, node.label),
		node.description ? el("span", { class: "text-muted-foreground w-full truncate text-start text-xs" }, node.description) : null),
	node.data && node.data.exclusive && labels.exclusiveHint ? el("span", { "data-slot": "filter-menu-exclusive-hint", class: "sr-only" }, `, ${labels.exclusiveHint}`) : null,
	itemState.selected ? el("span", {
		"data-slot": "filter-menu-check",
		class: "size-4 pointer-events-none absolute end-[var(--cascader-row-inset,8px)]! flex items-center justify-center rtl:right-auto!"
	}, CheckIcon({ class: "text-foreground! **:text-foreground!" })) : null
];

/**
 * The accessible list shared by the condition menu and every option editor:
 * the cascader configured flat. Pinning (`pinSelected`), `sortSelected` and
 * exclusive "None" rows are applied here.
 *
 * @param {object} options
 * @param {Function} options.items () => `{ value, label, icon?, description?, keywords?, disabled?, exclusive? }[]`
 * @param {Function} options.selected () => committed values
 * @param {boolean} [options.multiple]
 * @param {Function} options.onSelectionChange (values) => void
 * @param {object} options.labels FilterLabels
 * @param {string} options.ariaLabel
 * @param {string} [options.searchPlaceholder]
 * @param {boolean} [options.searchable] show the search field (default true)
 * @param {number} [options.maxHeight]
 * @param {boolean} [options.pinSelected]
 * @param {string} [options.sortSelected] "none" | "label" | "snapshot"
 * @param {boolean} [options.preFiltered]
 * @param {Function} [options.query] () => text, with `onQueryChange`
 * @param {Function} [options.onQueryChange]
 * @param {object} [options.state] `{ loading, error, hasMore, loadMore, retry }`
 * @returns {{ panel: HTMLElement, hidden: HTMLElement, focus: Function }}
 */
export const FilterMenu = (options) => {
	const labels = options.labels;
	const local = state({ query: "" });
	const query = options.query || (() => local.query);
	const setQuery = options.onQueryChange || ((text) => {
		local.query = text;
	});
	const snapshot = untracked(() => options.selected().slice());

	const nodes = () => {
		const items = options.items();
		const pinnedValues = !options.pinSelected ? [] : (options.sortSelected === "snapshot" ? snapshot : options.selected());
		const pinned = new Set(pinnedValues);
		const exclusive = items.filter((item) => item.exclusive);
		const values = items.filter((item) => !item.exclusive);
		const chosen = pinned.size ? values.filter((item) => pinned.has(item.value)) : [];
		const rest = pinned.size ? values.filter((item) => !pinned.has(item.value)) : values;
		const byLabel = (a, b) => a.label.localeCompare(b.label);
		const ordered = options.sortSelected === "label"
			? [chosen.slice().sort(byLabel), rest.slice().sort(byLabel), exclusive.slice().sort(byLabel)]
			: [chosen, rest, exclusive];
		const rows = ordered[0].concat(ordered[1], ordered[2]);
		const dividerAt = chosen.length && !query().trim() ? chosen.length : -1;
		const exclusiveAt = exclusive.length ? rows.length - exclusive.length : -1;
		const marks = [dividerAt, exclusiveAt].filter((at) => at > 0 && at < rows.length);

		return rows.map((item, at) => {
			const data = Object.assign({}, item.exclusive ? { exclusive: true } : null, marks.includes(at) ? { divider: true } : null);

			return {
				value: item.value,
				label: item.label,
				icon: item.icon,
				description: item.description,
				keywords: item.keywords,
				disabled: item.disabled,
				data: Object.keys(data).length ? data : undefined
			};
		});
	};

	const actions = () => {
		const service = options.state;

		if(!service) {
			return [];
		}

		if(service.error) {
			return [{ value: "retry", label: labels.retry, onSelect: service.retry }];
		}

		if(service.hasMore) {
			return [{ value: "load-more", label: service.loading ? labels.loadingMore : labels.loadMore, disabled: service.loading, onSelect: service.loadMore }];
		}

		return [];
	};

	return filterListbox({
		levelItems: () => nodes(),
		query,
		onQueryChange: setQuery,
		selected: options.selected,
		multiple: options.multiple,
		onSelect: (_row, values) => options.onSelectionChange(values),
		renderItem: menuRow(labels),
		preFiltered: options.preFiltered,
		labels: {
			empty: labels.empty,
			rootLevel: options.ariaLabel,
			itemCount: labels.itemCount,
			branchAffordance: labels.branchAffordance,
			resultsAnnouncement: labels.resultsAnnouncement,
			actionsLabel: labels.actionsLabel,
			back: labels.back
		},
		ariaLabel: options.ariaLabel,
		placeholder: options.searchPlaceholder || labels.searchOptions,
		searchable: options.searchable !== false,
		navClass: cn("border-border", options.searchable === false && "sr-only"),
		listClass: "[&>[data-slot=cascader-item]:has([data-slot=filter-menu-divider])]:mt-2",
		maxHeight: options.maxHeight,
		empty: () => {
			const service = options.state;

			if(service && service.error) {
				return labels.error;
			}

			return service && service.loading ? labels.loading : labels.empty;
		},
		actions
	});
};

/* -------------------------------------------------------------------------- */
/*                                  Editors                                   */
/* -------------------------------------------------------------------------- */

const editorPanel = (classes, ...children) => el("div", {
	"data-slot": "filter-editor",
	// The list cap is a variable; a field's own `[--cascader-max-height:…]`
	// replaces the default (tailwind-merge would drop the earlier one).
	class: cn("flex w-full flex-col gap-2 p-2", String(classes || "").includes("[--cascader-max-height:") ? null : "[--cascader-max-height:16rem]", classes)
}, ...children);

const commitKeys = (commit, cancel) => (event) => {
	if(event.key === "Enter" && !event.isComposing) {
		event.preventDefault();
		commit();
		return;
	}

	if(event.key === "Escape") {
		event.preventDefault();
		event.stopPropagation();
		cancel();
	}
};

const commitButtons = (labels, onCommit, onCancel) => [
	Button({ type: "button", variant: "outline", size: "icon", "aria-label": labels.apply, onclick: onCommit }, CheckIcon()),
	Button({ type: "button", variant: "outline", size: "icon", "aria-label": labels.discard, onclick: onCancel }, XIcon())
];

const inputGroup = (...children) => ButtonGroup({ class: "w-full" }, ...children);

/** Free text, in a fused input + Apply/Discard pair. */
export const FilterTextEditor = (props) => {
	const field = props.field;

	return editorPanel(cn("w-72 max-w-[calc(100vw-2rem)] min-w-0", field.className), inputGroup(
		Input(Object.assign({}, props.autoFocusProps, {
			value: props.value === undefined || props.value === null ? "" : String(props.value),
			placeholder: field.placeholder === undefined ? props.labels.valuePlaceholder : field.placeholder,
			"aria-label": field.label,
			oninput: (event) => props.onValueChange(event.target.value),
			onkeydown: commitKeys(() => props.commit(), props.cancel)
		})),
		props.host === "create" ? null : commitButtons(props.labels, () => props.commit(), props.cancel)
	));
};

/** A number; empty clears. */
export const FilterNumberEditor = (props) => {
	const field = props.field;

	return editorPanel(cn("w-56 min-w-0", field.className), inputGroup(
		Input(Object.assign({}, props.autoFocusProps, {
			type: "number",
			value: props.value === undefined || props.value === null ? "" : String(props.value),
			placeholder: field.placeholder,
			"aria-label": field.label,
			oninput: (event) => props.onValueChange(event.target.value === "" ? undefined : Number(event.target.value)),
			onkeydown: commitKeys(() => props.commit(), props.cancel)
		})),
		props.host === "create" ? null : commitButtons(props.labels, () => props.commit(), props.cancel)
	));
};

/** Two numbers, from and to. */
export const FilterRangeEditor = (props) => {
	const field = props.field;
	const labels = props.labels;
	const tuple = Array.isArray(props.value) ? props.value.slice() : [];
	const update = (at, raw) => {
		tuple[at] = raw === "" ? undefined : Number(raw);
		props.onValueChange([tuple[0], tuple[1]]);
	};
	const keys = commitKeys(() => props.commit(), props.cancel);
	const size = filterControlSizes({ size: props.size || "default" });

	return editorPanel(null,
		el("div", { class: "flex items-center gap-1.5" },
			Input(Object.assign({}, props.autoFocusProps, {
				type: "number",
				value: tuple[0] === undefined ? "" : String(tuple[0]),
				"aria-label": labels.rangeFrom(field.label),
				oninput: (event) => update(0, event.target.value),
				onkeydown: keys
			})),
			el("span", { class: "text-muted-foreground text-xs" }, labels.rangeSeparator),
			Input({
				type: "number",
				value: tuple[1] === undefined ? "" : String(tuple[1]),
				"aria-label": labels.rangeTo(field.label),
				oninput: (event) => update(1, event.target.value),
				onkeydown: keys
			})),
		props.host === "create" ? null : el("div", { class: "flex items-center justify-end gap-1.5 pt-1" },
			Button({ variant: "ghost", size: size.button, onclick: props.cancel }, labels.discard),
			Button({ size: size.button, onclick: () => props.commit() }, labels.apply)));
};

const optionEditor = (multiple) => (props) => {
	const field = props.field;
	const labels = props.labels;
	const options = props.options;
	const draft = state({ value: props.value });
	const selected = () => valuesOf(draft.value).map(String);

	const menu = FilterMenu({
		items: () => options.items,
		selected,
		multiple,
		onSelectionChange: (raw) => {
			const current = selected();
			const values = applyFilterExclusiveSelection(raw, current, (value) => Boolean(options.resolve(value) && options.resolve(value).exclusive));

			if(values !== raw && props.announce) {
				const arrived = values.find((entry) => !current.includes(entry));
				const cleared = raw.length - values.length;

				if(arrived !== undefined && cleared > 0) {
					const option = options.resolve(arrived);

					props.announce(labels.exclusiveAnnouncement(option ? option.label : arrived, cleared));
				}
			} else if(values === raw && raw.length > 1) {
				const hasNoneRow = options.items.some((item) => item.exclusive) || Boolean(field.options && field.options.some((option) => option.exclusive));
				const unresolved = hasNoneRow ? raw.find((entry) => options.resolve(entry) === undefined) : undefined;

				if(unresolved !== undefined) {
					warnFilterOnce(`exclusive-unresolved:${field.id}`, `field "${field.id}" has an exclusive option, but the value "${unresolved}" resolves to no option.`);
				}
			}

			if(!multiple) {
				const next = values[0];

				if(next === undefined) {
					props.cancel();
					return;
				}

				draft.value = next;
				props.onValueChange(next);
				props.commit(next);
				return;
			}

			draft.value = values;
			props.onValueChange(values);
			props.commit(values, { close: false });
		},
		labels,
		ariaLabel: field.label,
		searchable: field.searchable === undefined ? true : field.searchable,
		searchPlaceholder: field.placeholder,
		pinSelected: Boolean(field.pinSelected),
		sortSelected: field.sortSelected,
		preFiltered: true,
		query: () => options.query,
		onQueryChange: options.setQuery,
		state: options
	});

	menu.input.setAttribute("data-autofocus", "");

	return editorPanel(cn("w-48 min-w-0 gap-0 p-0", field.className), menu.panel, menu.hidden);
};

/** One option. */
export const FilterSelectEditor = optionEditor(false);

/** Several options; every toggle commits with the popover open. */
export const FilterMultiSelectEditor = optionEditor(true);

const BOOLEAN_ITEMS = [{ value: "true", label: "True" }, { value: "false", label: "False" }];

/** True or False. */
export const FilterBooleanEditor = (props) => {
	const field = props.field;
	const draft = state({ value: props.value });
	const menu = FilterMenu({
		items: () => BOOLEAN_ITEMS,
		selected: () => {
			if(draft.value === true) {
				return ["true"];
			}

			return draft.value === false ? ["false"] : [];
		},
		onSelectionChange: (values) => {
			if(values.length === 0) {
				return;
			}

			const next = values[0] === "true";

			draft.value = next;
			props.onValueChange(next);
			props.commit(next);
		},
		labels: props.labels,
		ariaLabel: field.label,
		searchable: false
	});

	menu.input.setAttribute("data-autofocus", "");

	return editorPanel(cn("w-40 min-w-0 gap-0 p-0", field.className), menu.panel, menu.hidden);
};

export const DEFAULT_FILTER_EDITORS = {
	text: FilterTextEditor,
	number: FilterNumberEditor,
	range: FilterRangeEditor,
	select: FilterSelectEditor,
	multiselect: FilterMultiSelectEditor,
	boolean: FilterBooleanEditor
};

/** The field's own `editor`, then the operator's arity, then the field's `type`. */
export const resolveFilterEditor = (field, operator, editors) => {
	if(typeof field.editor === "function") {
		return field.editor;
	}

	if(typeof field.editor === "string" && editors[field.editor]) {
		return editors[field.editor];
	}

	const arity = getFilterArity(operator);

	if(arity === "none") {
		return undefined;
	}

	if(arity === "range") {
		return editors.range;
	}

	if(arity === "many" && (field.options || field.loadOptions)) {
		return editors.multiselect;
	}

	return editors[field.type || "text"] || editors.text;
};

/* -------------------------------------------------------------------------- */
/*                                  Display                                   */
/* -------------------------------------------------------------------------- */

const defaultValueDisplay = (value, operator, resolveOption, labels, fieldPlaceholder, optionBacked) => {
	let emptyLabel = labels.valuePlaceholder;

	if(optionBacked) {
		emptyLabel = labels.selectPlaceholder;
	} else if(fieldPlaceholder !== undefined) {
		emptyLabel = fieldPlaceholder;
	}

	if(value === undefined || value === null || value === "") {
		return emptyLabel;
	}

	if(getFilterArity(operator) === "range" && Array.isArray(value)) {
		return labels.valueRange(String(value[0] === undefined || value[0] === null ? "" : value[0]), String(value[1] === undefined || value[1] === null ? "" : value[1]));
	}

	if(Array.isArray(value)) {
		if(value.length === 0) {
			return emptyLabel;
		}

		if(value.length === 1) {
			const option = resolveOption(String(value[0]));

			return option ? option.label : String(value[0]);
		}

		return labels.valueCount(value.length);
	}

	if(typeof value === "boolean") {
		return value ? "True" : "False";
	}

	const option = resolveOption(String(value));

	return option ? option.label : String(value);
};

const valueWithIcon = (value, text, resolveOption) => {
	let single = null;

	if(Array.isArray(value)) {
		single = value.length === 1 ? String(value[0]) : null;
	} else if(value !== undefined && value !== null) {
		single = String(value);
	}

	const option = single === null ? null : resolveOption(single);
	const icon = option ? option.icon : null;

	if(!icon) {
		return text;
	}

	return el("span", { class: "flex items-center gap-1.5" }, renderFilterIcon(icon), text);
};

const pathSegments = (ctx, chain, pathText) => collapseFilterPath(chain, {
	maxSegments: ctx.maxPathSegments(),
	collapse: ctx.pathCollapse()
}).flatMap((segment, at) => {
	const separator = at > 0 ? [ChevronRightIcon({
		"aria-hidden": "true",
		"data-slot": "filter-path-separator",
		class: "text-muted-foreground mx-[3px] inline-block size-3 shrink-0 self-center align-[calc(0.3635em_-_0.375rem)]"
	})] : [];

	if(segment.type === "field") {
		return separator.concat([el("span", {}, segment.field.label)]);
	}

	const dots = el("span", { "aria-hidden": "true", "data-slot": "filter-path-ellipsis", class: "text-muted-foreground shrink-0 self-center" }, "...");

	// Tooltip hands back a DocumentFragment; spread it, since a thunk child
	// that re-renders removes what it inserted node by node.
	// TODO(qrp): a thunk child returning a DocumentFragment should be spread
	// by qrp's render helper (it keeps [fragment] and later calls fragment.remove()).
	const tooltip = Tooltip(TooltipTrigger(dots), TooltipContent(pathText));

	return separator.concat(tooltip instanceof DocumentFragment ? [...tooltip.childNodes] : [tooltip]);
});

/**
 * How one rule reads, shared by the chip and the builder row: path, operator,
 * value (node and plain text). Every member is computed from the live rule.
 */
export const filterRuleDisplay = (ctx, rule, field, operator) => {
	const labels = ctx.labels();
	const values = valuesOf(rule.value);
	const pathText = formatFilterPath(ctx.index(), rule.path, labels.pathSeparator);
	const chain = getFilterFieldChain(ctx.index(), rule.path);
	const segments = collapseFilterPath(chain, { maxSegments: ctx.maxPathSegments(), collapse: ctx.pathCollapse() });
	const pathCollapsed = segments.some((segment) => segment.type === "ellipsis");
	let operatorLabel = rule.operator || labels.selectCondition;

	if(operator) {
		operatorLabel = rule.negated ? labels.negated(operator.label) : operator.label;
	}

	const valueEmpty = rule.value === undefined || rule.value === null || rule.value === "" || values.length === 0;
	const base = {
		pathText,
		pathLabel: () => (chain.length ? pathSegments(ctx, chain, pathText) : pathText),
		pathCollapsed,
		operatorLabel,
		valueEmpty
	};

	if(!field) {
		return Object.assign(base, { valueLabel: () => "", valueText: "", valueFullText: "" });
	}

	const key = fieldKey(ctx, field);
	const resolveOption = (value) => {
		const declared = field.options ? field.options.find((option) => option.value === value) : undefined;

		return declared || (ctx.resolution && key ? ctx.resolution.get(key, value) : undefined);
	};
	const valueContext = {
		value: rule.value,
		values,
		field,
		operator: operator || { value: rule.operator, label: rule.operator },
		options: values.map((entry) => resolveOption(String(entry))).filter(Boolean),
		labels
	};
	const optionBacked = field.type === "select" || field.type === "multiselect" || Boolean(field.options && field.options.length) || Boolean(field.loadOptions);
	const valueText = field.valueText
		? field.valueText(valueContext)
		: defaultValueDisplay(rule.value, operator, resolveOption, labels, field.placeholder, optionBacked);
	const render = ctx.renderValue();
	const valueLabel = () => {
		if(render) {
			return render(valueContext);
		}

		if(field.renderValue) {
			return field.renderValue(valueContext);
		}

		return valueWithIcon(rule.value, valueText, resolveOption);
	};
	const valueFullText = field.valueText || !Array.isArray(rule.value) || getFilterArity(operator) === "range" || values.length < 2
		? valueText
		: labels.valueDetail(valueText, values.map((entry) => {
			const option = resolveOption(String(entry));

			return option ? option.label : String(entry);
		}));

	return Object.assign(base, { valueLabel, valueText, valueFullText });
};

/* -------------------------------------------------------------------------- */
/*                                 Popovers                                   */
/* -------------------------------------------------------------------------- */

export const popoverContent = (classes, ...children) => {
	const content = PopoverContent({ class: cn(POPOVER_EXTRA, classes) }, ...children);

	content.setAttribute("role", "dialog");
	content.setAttribute("tabindex", "-1");

	return content;
};

/**
 * The value editor in a popover anchored to `trigger`. Opens from a click or
 * from the focus store's hand-off (`segment: "value", autoOpen`).
 *
 * @param {object} ctx
 * @param {object} options `{ id, rule: () => rule, field: () => field, operator: () => op, trigger }`
 */
export const FilterValuePopover = (ctx, options) => {
	const id = options.id;
	const s = state({ open: false });
	const trigger = options.trigger;
	const locked = () => isFilterLocked(ctx.flags());

	effect(() => {
		const auto = ctx.focus.autoOpen() && ctx.focus.id() === id && ctx.focus.segment() === "value";

		if(!auto) {
			return;
		}

		untracked(() => {
			if(!s.open && !locked()) {
				s.open = true;
			}

			ctx.focus.set({ id, segment: "value", autoOpen: false });
		});
	});

	const close = () => {
		s.open = false;
		ctx.focus.set({ id, segment: "value", autoOpen: false });
	};

	const build = () => {
		const rule = untracked(options.rule);
		const field = untracked(options.field);
		const operator = untracked(options.operator);
		const editor = ctx.resolveEditor(field, operator);
		const draft = state({ value: rule ? rule.value : undefined });
		const optionState = createFilterOptions(ctx, field, true);
		const props = {
			field,
			operator,
			get value() {
				return draft.value;
			},
			onValueChange: (next) => {
				draft.value = next;
			},
			host: "amend",
			autoFocusProps: { "data-autofocus": "" },
			commit: (next, commitOptions) => {
				ctx.updateRule(id, { value: next === undefined ? untracked(() => draft.value) : next });

				if(commitOptions && commitOptions.close === false) {
					return;
				}

				close();
			},
			cancel: close,
			back: close,
			options: optionState,
			labels: ctx.labels(),
			size: ctx.size(),
			announce: ctx.announce
		};

		return popoverContent(cn("w-auto p-0", options.className), editor ? editor(props) : null);
	};

	filterPopover({
		trigger,
		open: () => s.open,
		setOpen: (next) => {
			if(next && locked()) {
				return;
			}

			s.open = next;

			if(!next) {
				ctx.focus.set({ id, segment: "value", autoOpen: false });
			}
		},
		build,
		align: "start",
		onOpened: focusInto
	});

	return trigger;
};

/**
 * The condition menu. Picking a condition on a rule that has none HANDS OFF
 * to the value popover once this panel has left the DOM.
 *
 * @param {object} ctx
 * @param {object} options `{ id, rule: () => rule, field: () => field, trigger }`
 */
export const FilterOperatorPopover = (ctx, options) => {
	const id = options.id;
	const s = state({ open: false });
	const trigger = options.trigger;
	const locked = () => isFilterLocked(ctx.flags());
	let handoff = false;

	effect(() => {
		const auto = ctx.focus.autoOpen() && ctx.focus.id() === id && ctx.focus.segment() === "operator";

		if(!auto) {
			return;
		}

		untracked(() => {
			handoff = false;

			if(!s.open && !locked()) {
				s.open = true;
			}

			ctx.focus.set({ id, segment: "operator", autoOpen: false });
		});
	});

	const close = () => {
		handoff = false;
		s.open = false;
		ctx.focus.set({ id, segment: "operator", autoOpen: false });
	};

	const build = () => {
		const rule = untracked(options.rule);
		const field = untracked(options.field);
		const operators = ctx.resolveOperators(field);
		const items = visibleFilterOperators(operators).map((entry) => ({ value: entry.value, label: entry.label }));
		const menu = FilterMenu({
			items: () => items,
			selected: () => {
				const current = options.rule();

				return current && current.operator ? [current.operator] : [];
			},
			onSelectionChange: (values) => {
				const value = values[0];
				const current = untracked(options.rule);

				if(value === undefined || !current) {
					close();
					return;
				}

				const chosen = getFilterOperator(operators, value);
				const building = !current.operator;

				ctx.updateRule(id, {
					operator: value,
					value: coerceFilterValue(current.value, getFilterOperator(operators, current.operator), chosen)
				});

				if(building && operatorTakesValue(chosen)) {
					handoff = true;
					s.open = false;
					return;
				}

				close();
			},
			labels: ctx.labels(),
			ariaLabel: field.label,
			searchPlaceholder: ctx.labels().searchOperators,
			searchable: false,
			maxHeight: 320
		});

		menu.input.setAttribute("data-autofocus", "");

		return popoverContent(cn("w-auto min-w-40 p-0", options.className), menu.panel, menu.hidden, rule ? null : null);
	};

	filterPopover({
		trigger,
		open: () => s.open,
		setOpen: (next) => {
			if(next && locked()) {
				return;
			}

			if(next) {
				handoff = false;
			}

			s.open = next;
		},
		build,
		align: "start",
		onOpened: focusInto,
		restoreFocus: () => !handoff,
		onClosed: () => {
			if(handoff) {
				handoff = false;
				ctx.focus.set({ id, segment: "value", autoOpen: true });
			}
		}
	});

	return trigger;
};

/* -------------------------------------------------------------------------- */
/*                                Menu items                                  */
/* -------------------------------------------------------------------------- */

export const menuItem = (options, icon, text) => DropdownMenuItem(Object.assign({
	variant: options.variant,
	disabled: options.disabled,
	onSelect: options.onSelect
}), icon, el("span", { class: FILTER_MENU_LABEL_CLASS }, text));

/** Move to top / Move to group N: the keyboard path to a cross-group move. */
export const filterMoveToMenuItems = (ctx, nodeId) => {
	const query = ctx.getQuery();
	const found = findFilterNode(query, nodeId);

	if(!found || !found.parent || !ctx.reorderable()) {
		return [];
	}

	const destinations = found.parent.id === query.id ? [] : [{ id: query.id, label: ctx.labels().moveToTopLevel, size: query.rules.length }];
	let position = 0;
	const visit = (group, inside) => group.rules.filter(isFilterGroup).forEach((child) => {
		position += 1;

		const within = inside || child.id === nodeId;

		if(!within && child.id !== found.parent.id) {
			destinations.push({ id: child.id, label: ctx.labels().moveToGroup(position), size: child.rules.length });
		}

		visit(child, within);
	});

	visit(query, false);

	return destinations.map((destination) => menuItem({
		disabled: isFilterLocked(ctx.flags()),
		onSelect: () => ctx.moveNodeTo(nodeId, destination.id, destination.size)
	}, CornerDownRightIcon(), destination.label));
};

/** Duplicate, Negate, (Wrap in group, Move to…), (Convert), Remove. */
export const FilterRuleMenuItems = (ctx, ruleId, allowGrouping = false) => {
	const labels = ctx.labels();
	const locked = isFilterLocked(ctx.flags());
	const convert = ctx.convertToAdvanced();

	return [
		menuItem({ disabled: locked, onSelect: () => ctx.duplicateNode(ruleId) }, CopyIcon(), labels.duplicate),
		menuItem({ disabled: locked, onSelect: () => ctx.negateRule(ruleId) }, ArrowLeftRightIcon(), labels.negate),
		allowGrouping ? menuItem({ disabled: locked, onSelect: () => ctx.wrapNodeInGroup(ruleId) }, LayersIcon(), labels.wrapInGroup) : null,
		allowGrouping ? filterMoveToMenuItems(ctx, ruleId) : null,
		convert && ctx.variant() !== "advanced" ? menuItem({ onSelect: () => convert() }, SlidersHorizontalIcon(), labels.convertToAdvanced) : null,
		menuItem({ variant: "destructive", disabled: locked, onSelect: () => ctx.removeNode(ruleId) }, Trash2Icon(), labels.remove)
	].flat().filter(Boolean);
};

/* -------------------------------------------------------------------------- */
/*                                    Chip                                    */
/* -------------------------------------------------------------------------- */

const unknownChip = (ctx, rule, index) => {
	const labels = ctx.labels();
	const sizes = filterControlSizes({ size: ctx.size() });
	const text = rule.path.join(labels.pathSeparator);

	return el("div", {
		"data-slot": "filter-chip",
		"data-unknown": "",
		role: "group",
		"aria-label": labels.filterLabel(text),
		"data-rule-id": rule.id,
		"data-index": () => String(index()),
		tabindex: () => (ctx.focus.id() === rule.id || (ctx.focus.id() === null && index() === 0) ? "0" : "-1"),
		class: CHIP_CLASS,
		onfocusin: () => ctx.focus.set({ id: rule.id, segment: null, autoOpen: false })
	},
	ButtonGroupText({ class: "bg-background dark:bg-input/30 text-muted-foreground px-2.5" }, text),
	Button(Object.assign({
		variant: "outline",
		size: sizes.icon,
		class: "bg-background dark:bg-input/30",
		"aria-label": labels.remove,
		disabled: ctx.disabled() || null,
		onclick: () => ctx.removeNode(rule.id)
	}, filterReadOnlyProps(ctx.flags())), XIcon()));
};

/**
 * One rule as a chip: attribute (display only), condition, value, kebab.
 *
 * @param {object} ctx
 * @param {string} id the rule id
 * @param {Function} index () => position in the row
 */
export const FilterChip = (ctx, id, index) => {
	let last = null;
	const rule = () => {
		const found = findFilterRule(ctx.query(), id);

		if(found) {
			last = found;
		}

		return last;
	};
	const field = () => {
		const current = rule();

		return current ? getFilterField(ctx.index(), current.path) : undefined;
	};

	return when(() => (field() ? "known" : "unknown"), (kind) => {
		if(kind === "unknown") {
			return unknownChip(ctx, untracked(rule), index);
		}

		return knownChip(ctx, id, rule, field, index);
	});
};

const knownChip = (ctx, id, rule, field, index) => {
	const render = ctx.renderChip();

	if(render) {
		return () => render(rule());
	}

	const operator = () => {
		const current = rule();
		const ownField = field();

		return ownField && current ? getFilterOperator(ctx.resolveOperators(ownField), current.operator) : undefined;
	};
	const display = () => filterRuleDisplay(ctx, rule(), field(), operator());
	const incomplete = () => !rule().operator;
	const hasValue = () => Boolean(rule().operator) && operatorTakesValue(operator());
	const focused = () => ctx.focus.id() === id;
	const isTabStop = () => focused() || (ctx.focus.id() === null && index() === 0);
	const sizes = () => filterControlSizes({ size: ctx.size() });
	const focusSegment = (segment) => () => ctx.focus.set({ id, segment, autoOpen: false });
	const readOnlyAttrs = () => filterReadOnlyProps(ctx.flags()) || {};

	effect(() => {
		const current = rule();

		if(current) {
			untracked(() => resolveStoredValues(ctx, field(), valuesOf(current.value)));
		}
	});

	const label = () => {
		const labels = ctx.labels();
		const view = display();
		const ownField = field();
		const valueName = view.valueEmpty && !ownField.valueText ? labels.noValue : view.valueText;
		const text = `${view.pathText} ${view.operatorLabel}${hasValue() ? ` ${valueName}` : ""}`.trim();

		return labels.filterLabel(text + (incomplete() ? `, ${labels.incomplete}` : ""));
	};

	const attribute = ButtonGroupText({
		title: () => (display().pathCollapsed ? null : display().pathText),
		class: SEGMENT_CLASS
	}, () => renderFilterIcon(field().icon), el("span", { class: "flex items-center" }, () => display().pathLabel()));

	const operatorTrigger = ButtonGroupText({
		as: "button",
		type: "button",
		"data-slot": "popover-trigger",
		disabled: () => ctx.disabled() || null,
		"data-disabled": () => (ctx.disabled() ? "" : null),
		"aria-disabled": () => readOnlyAttrs()["aria-disabled"] || null,
		"data-readonly": () => (readOnlyAttrs()["data-readonly"] === undefined ? null : ""),
		class: () => cn(TRIGGER_SEGMENT_CLASS, incomplete() ? "text-foreground" : "text-muted-foreground"),
		onpointerdown: focusSegment("operator")
	}, () => display().operatorLabel);

	FilterOperatorPopover(ctx, { id, rule, field, trigger: operatorTrigger });

	const valueSegment = () => {
		const trigger = ButtonGroupText({
			as: "button",
			type: "button",
			"data-slot": "popover-trigger",
			disabled: () => ctx.disabled() || null,
			"data-disabled": () => (ctx.disabled() ? "" : null),
			"aria-disabled": () => readOnlyAttrs()["aria-disabled"] || null,
			"data-readonly": () => (readOnlyAttrs()["data-readonly"] === undefined ? null : ""),
			"aria-label": () => (isFilterLocked(ctx.flags()) ? display().valueFullText : display().valueText),
			title: () => (display().valueFullText === display().valueText ? null : display().valueFullText),
			class: () => cn(TRIGGER_SEGMENT_CLASS, display().valueEmpty && "text-muted-foreground"),
			onpointerdown: focusSegment("value")
		}, () => display().valueLabel());

		if(!ctx.resolveEditor(untracked(field), untracked(operator))) {
			trigger.removeAttribute("data-slot");
			trigger.setAttribute("data-slot", "button-group-text");

			return trigger;
		}

		return FilterValuePopover(ctx, { id, rule, field, operator, trigger });
	};

	const kebabTrigger = Button({
		variant: "outline",
		size: () => sizes().icon,
		class: "bg-background dark:bg-input/30",
		"aria-label": () => ctx.labels().chipMenu(field().label),
		disabled: () => ctx.disabled() || null,
		"data-disabled": () => (ctx.disabled() ? "" : null),
		"aria-disabled": () => readOnlyAttrs()["aria-disabled"] || null,
		"data-readonly": () => (readOnlyAttrs()["data-readonly"] === undefined ? null : ""),
		onpointerdown: focusSegment("menu")
	}, EllipsisVerticalIcon());

	kebabTrigger.setAttribute("data-slot", "dropdown-menu-trigger");

	const menuState = state({ open: false });
	const kebab = filterDropdown(ctx, {
		open: { get: () => menuState.open, set: (next) => {
			menuState.open = next;
		} },
		trigger: kebabTrigger,
		items: () => FilterRuleMenuItems(ctx, id)
	});

	return el("div", {
		"data-slot": "filter-chip",
		role: "group",
		"aria-label": label,
		"data-focused": () => (focused() ? "true" : null),
		"data-incomplete": () => (incomplete() ? "true" : null),
		"data-rule-id": id,
		tabindex: () => (isTabStop() ? "0" : "-1"),
		class: CHIP_CLASS,
		onfocusin: () => {
			if(!untracked(focused)) {
				ctx.focus.set({ id, segment: null, autoOpen: false });
			}
		},
		"data-index": () => String(index())
	},
	attribute,
	operatorTrigger,
	when(() => (hasValue() ? `${rule().operator}` : null), valueSegment),
	kebab);
};

/* -------------------------------------------------------------------------- */
/*                                Field picker                                */
/* -------------------------------------------------------------------------- */

const toPickerNodes = (fields, parentPath = []) => fields.map((field) => {
	const path = parentPath.concat([field.id]);
	const node = {
		value: joinFilterPath(path),
		label: field.label,
		icon: renderFilterIcon(field.icon),
		description: field.description,
		keywords: field.keywords,
		disabled: field.disabled,
		data: field
	};

	if(field.fields && field.fields.length) {
		node.children = toPickerNodes(field.fields, path);
		node.count = getFilterFieldCount(field);
	}

	return node;
});

/**
 * The attribute picker, fully controlled: `{ path, onPathChange, query,
 * onQueryChange, onSelect(path, defaultOperator), maxHeight }`.
 *
 * @returns {{ panel: HTMLElement, hidden: HTMLElement, focus: Function }}
 */
export const FilterFieldPicker = (ctx, options) => {
	const labels = ctx.labels();
	const tree = toPickerNodes(ctx.index().roots);
	const flatten = (nodes, trail, ancestors) => nodes.flatMap((node) => [{ node, trail, ancestors }]
		.concat(node.children ? flatten(node.children, trail.concat([node.label]), ancestors.concat([node.value])) : []));
	const all = flatten(tree, [], []);
	const levelItems = (path) => path.reduce((level, value) => {
		const node = level.find((candidate) => candidate.value === value);

		return node && node.children ? node.children : [];
	}, tree);

	const picker = filterListbox({
		drill: true,
		levelItems,
		allItems: () => all,
		path: () => options.path().map((_segment, at, full) => joinFilterPath(full.slice(0, at + 1))),
		onPathChange: (next) => options.onPathChange(next.length ? splitFilterPath(next[next.length - 1]) : []),
		query: options.query,
		onQueryChange: options.onQueryChange,
		selected: () => [],
		indicator: false,
		onSelect: (row) => {
			const nextPath = splitFilterPath(row.node.value);
			const field = getFilterField(ctx.index(), nextPath);

			if(field) {
				options.onSelect(nextPath, getDefaultFilterOperator(field, ctx.resolveOperators(field)));
			}
		},
		labels: {
			empty: labels.empty,
			rootLevel: labels.fieldsLabel,
			itemCount: labels.itemCount,
			branchAffordance: labels.branchAffordance,
			resultsAnnouncement: labels.resultsAnnouncement,
			actionsLabel: labels.actionsLabel,
			back: labels.back,
			pathSeparator: labels.pathSeparator.trim() || "/"
		},
		virtualize: true,
		placeholder: labels.searchFields,
		maxHeight: options.maxHeight === undefined ? 260 : options.maxHeight
	});

	picker.input.setAttribute("data-autofocus", "");

	return picker;
};

/* -------------------------------------------------------------------------- */
/*                                  Builder                                   */
/* -------------------------------------------------------------------------- */

/** The Add filter popover: picking an attribute commits the rule and opens its condition menu. */
export const FiltersBuilder = (ctx, options = {}) => {
	const sizes = () => filterControlSizes({ size: ctx.size() });
	const compact = () => ctx.ruleCount() > 0;
	const open = () => {
		const draft = ctx.draft();

		return draft !== null && draft.ruleId === null;
	};
	const readOnlyAttrs = () => filterReadOnlyProps(ctx.flags()) || {};
	const trigger = options.trigger ? renderFilterIcon(options.trigger) : Button({
		variant: "outline",
		size: () => (compact() ? sizes().icon : sizes().button),
		"aria-label": () => (compact() ? ctx.labels().addFilter : null),
		class: "transition-[color,background-color,border-color,box-shadow]"
	}, ListFilterPlusIcon(), () => (compact() ? null : ctx.labels().addFilter));

	trigger.setAttribute("data-slot", "popover-trigger");
	applyLockAttrs(ctx, trigger, readOnlyAttrs);

	return filterPopover({
		trigger,
		open,
		setOpen: (next) => (next ? ctx.openCreate() : ctx.closeDraft()),
		build: () => {
			const picker = FilterFieldPicker(ctx, {
				path: () => (ctx.draft() ? ctx.draft().cascaderPath : []),
				onPathChange: (next) => ctx.dispatchDraft({ type: "setCascaderPath", path: next }),
				query: () => (ctx.draft() ? ctx.draft().query : ""),
				onQueryChange: (text) => ctx.dispatchDraft({ type: "setQuery", query: text }),
				onSelect: (path, defaultOperator) => ctx.dispatchDraft({ type: "selectField", path, defaultOperator })
			});

			return popoverContent(cn(FILTER_FIELD_PICKER_CLASS, ctx.fieldPickerClassName(), options.className), picker.panel, picker.hidden);
		},
		align: "start",
		onOpened: focusInto,
		restoreFocus: () => !ctx.committing()
	});
};

export const applyLockAttrs = (ctx, node, readOnlyAttrs) => {
	effect(() => {
		const disabled = ctx.disabled();
		const attrs = readOnlyAttrs();

		untracked(() => {
			node.toggleAttribute("disabled", Boolean(disabled));
			node.toggleAttribute("data-disabled", Boolean(disabled));

			if(attrs["aria-disabled"]) {
				node.setAttribute("aria-disabled", "true");
				node.setAttribute("data-readonly", "");
			} else {
				node.removeAttribute("aria-disabled");
				node.removeAttribute("data-readonly");
			}
		});
	});
};

/* -------------------------------------------------------------------------- */
/*                                    Row                                     */
/* -------------------------------------------------------------------------- */

/** The chip row: a toolbar with one roving tab stop, Add filter, Clear and the live region. */
export const FiltersRow = (ctx, options = {}) => {
	const rules = () => flattenFilterRules(ctx.query());
	const sizes = () => filterControlSizes({ size: ctx.size() });
	let toolbar = null;

	const chips = () => Array.from(toolbar.querySelectorAll("[data-slot=\"filter-chip\"]"));

	const onKeyDown = (event) => {
		const target = event.target.closest ? event.target.closest("[data-slot=\"filter-chip\"]") : null;

		if(!target || event.target !== target) {
			return;
		}

		const all = chips();
		const current = all.indexOf(target);
		const locked = isFilterLocked(ctx.flags());
		const rtl = getComputedStyle(target).direction === "rtl";
		const forward = rtl ? "ArrowLeft" : "ArrowRight";
		const backward = rtl ? "ArrowRight" : "ArrowLeft";
		const ruleId = target.getAttribute("data-rule-id");
		const focusAt = (at) => {
			const next = all[Math.max(0, Math.min(at, all.length - 1))];

			if(next) {
				event.preventDefault();
				next.focus();
			}
		};

		if(current === -1 || !ruleId) {
			return;
		}

		if(event.altKey && (event.key === forward || event.key === backward)) {
			if(!locked) {
				event.preventDefault();
				ctx.moveNode(ruleId, event.key === forward ? 1 : -1);
			}

			return;
		}

		const jumps = { [forward]: current + 1, [backward]: current - 1, Home: 0, End: all.length - 1 };

		if(jumps[event.key] !== undefined) {
			focusAt(jumps[event.key]);
			return;
		}

		if(event.key === "Backspace" || event.key === "Delete") {
			if(locked) {
				return;
			}

			event.preventDefault();
			ctx.removeNode(ruleId);
			requestAnimationFrame(() => {
				const remaining = chips();
				const next = remaining[Math.min(current, remaining.length - 1)];

				if(next) {
					next.focus();
				}
			});
			return;
		}

		if(event.key === "Enter" || event.key === " ") {
			if(locked) {
				return;
			}

			event.preventDefault();

			const rule = findFilterRule(ctx.getQuery(), ruleId);
			const field = rule ? getFilterField(ctx.index(), rule.path) : null;

			if(!field) {
				return;
			}

			const operator = getFilterOperator(ctx.resolveOperators(field), rule.operator);

			ctx.focus.set({ id: ruleId, segment: rule.operator && operatorTakesValue(operator) ? "value" : "operator", autoOpen: true });
		}
	};

	toolbar = el("div", {
		role: "toolbar",
		"aria-label": () => ctx.labels().filtersLabel,
		"aria-orientation": "horizontal",
		"aria-description": () => (ctx.readOnly() ? ctx.labels().readOnly : null),
		class: () => filtersBarVariants({ size: sizes().button }),
		onkeydown: onKeyDown
	// Keyed by id over plain strings: list() rebinds a surviving row by copying
	// the new item into the old one, and the old one is the consumer's rule.
	}, list(() => rules().map((rule) => rule.id), (id) => id, (id) => FilterChip(ctx, id, () => rules().findIndex((entry) => entry.id === id))));

	const clear = () => {
		const button = Button({
			variant: "outline",
			size: () => sizes().button,
			class: "ms-auto",
			onclick: () => ctx.clearQuery()
		}, () => ctx.labels().clear);

		applyLockAttrs(ctx, button, () => filterReadOnlyProps(ctx.flags()) || {});

		return button;
	};

	return el("div", {
		"data-slot": "filters",
		"data-empty": () => (rules().length === 0 ? "true" : null),
		"data-readonly": () => (ctx.readOnly() ? "true" : null),
		class: () => cn(filtersBarVariants({ size: sizes().button }), rules().length === 0 && "gap-0", read(options.className))
	},
	toolbar,
	FiltersBuilder(ctx, { trigger: options.trigger }),
	when(() => options.showClear && ctx.ruleCount() > 0, clear),
	liveRegion(ctx));
};

/** The bar's polite live region; a repeat is re-keyed so it is heard again. */
export const liveRegion = (ctx) => el("div", { "aria-live": "polite", role: "status", class: "sr-only" },
	when(() => ctx.announcementSeq() + 1, () => el("span", {}, untracked(() => ctx.announcement()))));

/* -------------------------------------------------------------------------- */
/*                                    Root                                    */
/* -------------------------------------------------------------------------- */

let instances = 0;

/**
 * The id seed of each new bar, shaped like React's `useId` (`_r_0_`, `_r_1_`…)
 * so a query minted here reads like ReUI's. Rule ids only need to be unique
 * within one bar; pass `idPrefix` to pin them (server rendering, tests).
 */
const nextIdPrefix = () => {
	const prefix = `_r_${instances.toString(32)}_`;

	instances += 1;

	return prefix;
};

/**
 * Builds the shared context every chrome reads: schema index, labels,
 * operators, editors, the query and its mutators, the draft, the stores.
 *
 * @param {object} props Filters props
 * @returns {object} ctx
 */
export const createFiltersContext = (props) => {
	const prop = (name, fallback) => () => {
		const value = read(props[name]);

		return value === undefined ? fallback : value;
	};
	const fields = prop("fields", []);
	const queryCtl = controllable(props.query, props.defaultQuery || createFilterQuery(), null);
	const s = state({ draft: null, announcement: "", seq: 0 });
	const nextId = createFilterIdFactory(`${props.idPrefix === undefined ? nextIdPrefix() : props.idPrefix}f`);
	const focus = createFocusStore();
	const rowState = createRowStateStore();
	const resolution = createResolutionStore();
	let indexCache = null;
	let labelsCache = { source: null, value: resolveFilterLabels(undefined) };
	let catalogCache = { source: null, value: DEFAULT_FILTER_OPERATORS };

	const ctx = {
		props,
		query: () => queryCtl.get(),
		getQuery: () => untracked(() => queryCtl.get()),
		index: () => {
			const list = fields();
			const signature = computeFilterSchemaSignature(list);

			indexCache = buildFilterIndex(list, indexCache, signature);

			return indexCache;
		},
		labels: () => {
			const source = read(props.labels);

			if(source !== labelsCache.source) {
				labelsCache = { source, value: resolveFilterLabels(source) };
			}

			return labelsCache.value;
		},
		operatorCatalog: () => {
			const source = read(props.operatorLabels);

			if(source !== catalogCache.source) {
				catalogCache = { source, value: source ? createFilterOperators(Object.assign({}, DEFAULT_FILTER_OPERATOR_LABELS, source)) : DEFAULT_FILTER_OPERATORS };
			}

			return catalogCache.value;
		},
		editors: () => Object.assign({}, DEFAULT_FILTER_EDITORS, read(props.editors)),
		size: prop("size", "default"),
		disabled: prop("disabled", false),
		readOnly: prop("readOnly", false),
		flags: () => ({ disabled: Boolean(ctx.disabled()), readOnly: Boolean(ctx.readOnly()), size: ctx.size() }),
		variant: prop("variant", "basic"),
		reorderable: prop("reorderable", false),
		menuClassName: prop("menuClassName", undefined),
		fieldPickerClassName: prop("fieldPickerClassName", undefined),
		convertToAdvanced: () => props.onConvertToAdvanced,
		pathCollapse: prop("pathCollapse", "none"),
		maxPathSegments: prop("maxPathSegments", 3),
		renderValue: () => props.renderValue,
		renderChip: () => props.renderChip,
		renderEmpty: () => props.renderEmpty,
		resolveOperators: (field) => resolveFilterOperators(field, ctx.operatorCatalog()),
		resolveEditor: (field, operator) => resolveFilterEditor(field, operator, ctx.editors()),
		resolution,
		focus,
		rowState,
		nextId,
		draft: () => s.draft,
		getDraft: () => untracked(() => s.draft),
		committing: () => {
			const draft = untracked(() => s.draft);

			return Boolean(draft && draft.ruleId === null && draft.status === "ready");
		},
		ruleCount: () => countFilterRules(queryCtl.get()),
		announcement: () => s.announcement,
		announcementSeq: () => s.seq
	};

	const locked = () => untracked(() => isFilterLocked(ctx.flags()));

	const setAnnouncement = (text) => {
		batch(() => {
			s.announcement = text;
			s.seq += 1;
		});
	};

	const setQuery = (next, details) => {
		const current = ctx.getQuery();

		if(next === current) {
			return;
		}

		queryCtl.set(next);

		if(props.onQueryChange) {
			props.onQueryChange(next, details);
		}
	};

	const emit = (next, reason, rule) => {
		if(locked()) {
			return false;
		}

		const field = rule ? getFilterField(untracked(ctx.index), rule.path) || null : null;
		const details = { reason, rule, field };

		if(props.onBeforeQueryChange && props.onBeforeQueryChange(next, details) === false) {
			return false;
		}

		setQuery(next, details);

		return true;
	};

	const labels = () => untracked(ctx.labels);

	const announceReorder = (next, id, fromParentId) => {
		const found = findFilterNode(next, id);

		if(!found || !found.parent) {
			return;
		}

		let label = found.node.combinator === "and" ? labels().groupAll : labels().groupAny;

		if(isFilterRule(found.node)) {
			label = formatFilterPath(untracked(ctx.index), found.node.path, labels().pathSeparator);
		}

		const position = found.index + 1;
		const total = found.parent.rules.length;

		if(fromParentId && fromParentId !== found.parent.id) {
			let destination = found.parent.combinator === "and" ? labels().groupAll : labels().groupAny;

			if(found.parent.id === next.id) {
				destination = labels().filtersLabel;
			}

			setAnnouncement(labels().moveAnnouncement(label, destination, position, total));
			return;
		}

		setAnnouncement(labels().reorderAnnouncement(label, position, total));
	};

	const announceCombinator = (combinator) => setAnnouncement(combinator === "and" ? labels().groupAll : labels().groupAny);

	Object.assign(ctx, {
		addRule: (rule, parentId) => {
			if(locked()) {
				return;
			}

			const next = insertFilterNode(ctx.getQuery(), rule, parentId);

			if(emit(next, "add", rule)) {
				setAnnouncement(labels().countAnnouncement(countFilterRules(next)));
			}
		},
		addGroup: (parentId, combinator = "or") => {
			if(locked()) {
				return "";
			}

			const id = nextId();
			const next = insertFilterNode(ctx.getQuery(), createFilterGroup({ id, combinator }), parentId);

			if(!emit(next, "add", null)) {
				return "";
			}

			setAnnouncement(labels().groupAnnouncement(true));

			return id;
		},
		updateRule: (id, updates) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = updateFilterRule(current, id, updates);

			if(next === current) {
				return;
			}

			if("path" in updates) {
				rowState.unmark(id);
			} else if("value" in updates) {
				rowState.mark(id);
			}

			emit(next, "update", findFilterRule(next, id));
		},
		removeNode: (id) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const removed = findFilterRule(current, id);
			const next = removeFilterNode(current, id);

			if(next === current || !emit(next, "remove", removed)) {
				return;
			}

			setAnnouncement(removed ? labels().countAnnouncement(countFilterRules(next)) : labels().groupAnnouncement(false));
		},
		duplicateNode: (id) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = duplicateFilterNode(current, id, nextId);

			if(next !== current && emit(next, "duplicate", findFilterRule(current, id))) {
				setAnnouncement(labels().countAnnouncement(countFilterRules(next)));
			}
		},
		negateRule: (id) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const rule = findFilterRule(current, id);
			const field = rule ? getFilterField(untracked(ctx.index), rule.path) : null;

			if(!field) {
				return;
			}

			const operators = ctx.resolveOperators(field);
			const flipped = negateFilterOperator(getFilterOperator(operators, rule.operator), operators, rule.negated);
			const next = updateFilterRule(current, id, {
				operator: flipped.operator === null ? rule.operator : flipped.operator,
				negated: flipped.negated || undefined
			});

			emit(next, "negate", findFilterRule(next, id));
		},
		moveNode: (id, delta) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = moveFilterNode(current, id, delta);

			if(next !== current && emit(next, "reorder", findFilterRule(next, id))) {
				announceReorder(next, id, null);
			}
		},
		moveNodeTo: (id, parentId, at) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const from = findFilterNode(current, id);
			const fromParentId = from && from.parent ? from.parent.id : null;
			const next = moveFilterNodeTo(current, id, parentId, at);

			if(next !== current && emit(next, "reorder", findFilterRule(next, id))) {
				announceReorder(next, id, fromParentId);
			}
		},
		copyNodeTo: (id, parentId, at) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = copyFilterNodeTo(current, id, parentId, at, nextId);

			if(next !== current && emit(next, "duplicate", findFilterRule(current, id))) {
				setAnnouncement(labels().countAnnouncement(countFilterRules(next)));
			}
		},
		wrapNodeInGroup: (id, combinator = "or") => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = wrapFilterNodeInGroup(current, id, nextId(), combinator);

			if(next !== current && emit(next, "add", findFilterRule(next, id))) {
				setAnnouncement(labels().groupAnnouncement(true));
			}
		},
		unwrapGroup: (groupId) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = unwrapFilterGroup(current, groupId);

			if(next !== current && emit(next, "remove", null)) {
				setAnnouncement(labels().groupAnnouncement(false));
			}
		},
		setCombinator: (groupId, combinator) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = setFilterCombinator(current, groupId, combinator);

			if(next !== current && emit(next, "combinator", null)) {
				announceCombinator(combinator);
			}
		},
		toggleCombinator: (groupId) => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = toggleFilterCombinator(current, groupId);

			if(next !== current && emit(next, "combinator", null)) {
				const group = findFilterNode(next, groupId);

				if(group && !isFilterRule(group.node)) {
					announceCombinator(group.node.combinator);
				}
			}
		},
		clearQuery: () => {
			if(locked()) {
				return;
			}

			const current = ctx.getQuery();
			const next = clearFilterQuery(current);

			if(next !== current && emit(next, "clear", null)) {
				setAnnouncement(labels().countAnnouncement(0));
			}
		},
		announce: (message) => {
			if(message) {
				setAnnouncement(message);
			}
		},
		dispatchDraft: (action) => {
			if(action.type !== "close" && locked()) {
				return;
			}

			s.draft = filterDraftReducer(untracked(() => s.draft), action);
		},
		openCreate: () => {
			if(!locked()) {
				s.draft = filterDraftReducer(null, { type: "openCreate" });
			}
		},
		openAmend: (id, step) => {
			if(locked()) {
				return;
			}

			const rule = findFilterRule(ctx.getQuery(), id);

			if(rule) {
				s.draft = filterDraftReducer(null, { type: "openAmend", ruleId: id, step, path: rule.path, operator: rule.operator, value: rule.value });
			}
		},
		closeDraft: () => {
			s.draft = null;
		}
	});

	// The draft becomes a rule exactly once, when the reducer says it is ready.
	effect(() => {
		const draft = s.draft;

		if(!draft || draft.status !== "ready" || !isFilterDraftCommittable(draft)) {
			return;
		}

		untracked(() => {
			if(draft.ruleId) {
				ctx.updateRule(draft.ruleId, { path: draft.path, operator: draft.operator || "", value: draft.value });
			} else if(!locked()) {
				const id = nextId();

				ctx.addRule(createFilterRule({ id, path: draft.path, operator: "", value: undefined }));
				focus.set({ id, segment: "operator", autoOpen: true });
			}

			s.draft = null;
		});
	});

	// A focus store naming a node that no longer exists would strand the tab stop.
	effect(() => {
		const query = queryCtl.get();

		untracked(() => {
			const id = focus.id();

			if(id && !findFilterNode(query, id)) {
				focus.set({ id: null, segment: null, autoOpen: false });
			}
		});
	});

	// Development diagnostics, once per distinct problem.
	effect(() => {
		const list = fields();

		untracked(() => {
			const issues = findFilterSchemaIssues(list, (field) => resolveFilterOperators(field, ctx.operatorCatalog()));

			if(issues.duplicatePaths.length) {
				warnFilterOnce(`dup:${issues.duplicatePaths.join(",")}`, `duplicate sibling field ids are ignored after the first: ${issues.duplicatePaths.join(", ")}`);
			}

			if(issues.emptyIds.length) {
				warnFilterOnce("empty-id", "every field needs a non-empty id");
			}

			if(issues.unknownDefaultOperators.length) {
				warnFilterOnce(`op:${issues.unknownDefaultOperators.join(",")}`, `defaultOperator names an operator the field does not offer: ${issues.unknownDefaultOperators.join(", ")}`);
			}
		});
	});

	return ctx;
};

/**
 * The filter bar.
 *
 * @param {object} props
 * @param {Array|Function} props.fields the field schema (nested via `fields`)
 * @param {object|Function|Array} [props.query] controlled query: value, thunk or `[state, key]`
 * @param {object} [props.defaultQuery]
 * @param {Function} [props.onQueryChange] (query, { reason, rule, field }) => void
 * @param {object|Function} [props.labels] partial FilterLabels
 * @param {object|Function} [props.operatorLabels] operator wording by value
 * @param {object} [props.editors] extra editors by name
 * @param {("basic"|"advanced")} [props.variant]
 * @param {("popover"|"inline")} [props.advancedMode]
 * @param {("start"|"center"|"end")} [props.advancedAlign]
 * @param {boolean} [props.reorderable]
 * @param {("sm"|"default")|Function} [props.size]
 * @param {boolean|Function} [props.disabled]
 * @param {boolean|Function} [props.readOnly]
 * @param {Function} [props.onBeforeQueryChange] return false to veto
 * @param {Function} [props.onConvertToAdvanced]
 * @param {string} [props.menuClassName]
 * @param {string} [props.fieldPickerClassName]
 * @param {("none"|"start"|"middle")} [props.pathCollapse]
 * @param {number} [props.maxPathSegments]
 * @param {Node} [props.trigger] replaces Add filter / Advanced filter
 * @param {boolean} [props.showClear]
 * @param {Function} [props.renderValue] (context) => Renderable
 * @param {Function} [props.renderChip] (rule) => Renderable
 * @param {Function} [props.renderEmpty] (context) => Renderable
 * @param {string} [props.idPrefix] seed for minted rule and group ids
 */
export const Filters = (...args) => {
	const { props } = parseArgs(args);
	const ctx = createFiltersContext(props);
	const variant = untracked(ctx.variant);

	if(variant === "advanced") {
		return FiltersAdvanced(ctx, {
			mode: read(props.advancedMode) || "popover",
			align: read(props.advancedAlign) || "start",
			trigger: props.trigger,
			reorderable: Boolean(read(props.reorderable)),
			className: props.class
		});
	}

	return FiltersRow(ctx, { trigger: props.trigger, showClear: Boolean(read(props.showClear)), className: props.class });
};

