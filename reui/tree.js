/**
 * reui/tree.js — Tree, TreeItem, TreeItemLabel, TreeDragLine, plus
 * `createTree`, a small headless tree controller in the shape of
 * @headless-tree/core (the engine ReUI's Tree is rendered from):
 *
 *   const tree = createTree({
 *     rootItemId: "root",
 *     initialState: { expandedItems: ["src"] },
 *     getItemName: (item) => item.getItemData().name,
 *     isItemFolder: (item) => Boolean(item.getItemData().children),
 *     dataLoader: { getItem: (id) => items[id], getChildren: (id) => items[id].children || [] },
 *     features: [syncDataLoaderFeature, hotkeysCoreFeature]
 *   });
 *   Tree({ tree, indent: 20 },
 *     list(() => tree.getItems(), (item) => item.getId(), (item) => TreeItem({ item }, TreeItemLabel())));
 *
 * The controller covers the tree, sync-data-loader and hotkeys-core features:
 * flattening by expanded state, focus (one tab stop), click to expand, and
 * ArrowUp/Down/Left/Right/Home/End. Its state is a qrp `state`, so thunks
 * reading `item.isExpanded()` and friends update.
 * Ported from ReUI (https://reui.io/docs/components/tree, MIT, Keenthemes).
 */

import { el, state } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, applyProps } from "../utils/index.js";
import { ChevronDownIcon, MinusIcon, PlusIcon } from "../icons/index.js";

const DEFAULT_INDENT = 20;

/** Feature markers, so ports keep headless-tree's `features: [...]` list. */
export const syncDataLoaderFeature = Object.freeze({ key: "sync-data-loader" });
export const hotkeysCoreFeature = Object.freeze({ key: "hotkeys-core" });

const ITEM_CLASS = "z-10 ps-(--tree-padding) outline-hidden select-none not-last:pb-0.5 focus:z-20 data-[disabled]:pointer-events-none data-[disabled]:opacity-50";
const LABEL_CLASS = "in-focus-visible:ring-ring/50 bg-background hover:bg-accent in-data-[selected=true]:bg-accent in-data-[selected=true]:text-accent-foreground in-data-[drag-target=true]:bg-accent flex items-center gap-1 transition-colors not-in-data-[folder=true]:ps-7 in-focus-visible:ring-[3px] in-data-[search-match=true]:bg-blue-50! [&_svg]:pointer-events-none [&_svg]:shrink-0";
const DRAG_LINE_CLASS = "bg-primary before:bg-background before:border-primary absolute z-30 -mt-px h-0.5 w-[unset] before:absolute before:-top-[3px] before:left-0 before:size-2 before:border-2";

const TreeContext = createContext(null);
const TreeItemContext = createContext(null);

/**
 * Flatten the visible items: the root's children, and the children of every
 * expanded item, depth first.
 */
const flatten = (config, expanded) => {
	const open = new Set(expanded);
	const childrenOf = (id) => config.dataLoader.getChildren(id) || [];
	const walk = (id, path, level, setSize, posInSet) => {
		if(path.includes(id)) {
			return [];
		}
		const meta = { itemId: id, level, parentId: path[path.length - 1], setSize, posInSet };
		const children = open.has(id) ? childrenOf(id) : [];

		return [meta].concat(children.flatMap((child, index) => walk(child, path.concat(id), level + 1, children.length, index)));
	};
	const top = childrenOf(config.rootItemId);

	return top.flatMap((id, index) => walk(id, [config.rootItemId], 0, top.length, index))
		.map((meta, index) => Object.assign(meta, { index }));
};

/**
 * Create a headless tree controller.
 *
 * @param {object} config
 * @param {string} config.rootItemId the (hidden) root whose children are the top level
 * @param {{ getItem: Function, getChildren: Function }} config.dataLoader synchronous loaders by id
 * @param {Function} config.getItemName (item) => string
 * @param {Function} config.isItemFolder (item) => boolean
 * @param {object} [config.initialState] `{ expandedItems, focusedItem }`
 * @param {number} [config.indent] kept for API parity; Tree's `indent` styles the rows
 * @param {Array} [config.features] `hotkeysCoreFeature` turns on the arrow keys
 * @param {Function} [config.onPrimaryAction] (item) => void, on click
 * @returns {object} the tree instance
 */
export const createTree = (config) => {
	const initial = config.initialState || {};
	const s = state({
		expandedItems: (initial.expandedItems || []).slice(),
		focusedItem: initial.focusedItem === undefined ? null : initial.focusedItem
	});
	const hotkeys = (config.features || []).some((feature) => feature && feature.key === "hotkeys-core");
	const instances = new Map();
	const elements = new Map();
	const cache = { expanded: null, metas: [], byId: new Map() };
	let container = null;

	const metas = () => {
		const expanded = s.expandedItems;

		if(cache.expanded !== expanded) {
			cache.expanded = expanded;
			cache.metas = flatten(config, expanded);
			cache.byId = new Map(cache.metas.map((meta) => [meta.itemId, meta]));
		}

		return cache.metas;
	};

	const tree = {
		getConfig: () => config,
		getState: () => ({ expandedItems: s.expandedItems, focusedItem: s.focusedItem }),
		getItems: () => metas().map((meta) => tree.getItemInstance(meta.itemId)),
		getItemInstance: (id) => {
			if(!instances.has(id)) {
				instances.set(id, makeItem(id));
			}

			return instances.get(id);
		},
		getRootItem: () => tree.getItemInstance(config.rootItemId),
		getFocusedItem: () => {
			const id = s.focusedItem;

			metas();

			return id !== null && cache.byId.has(id) ? tree.getItemInstance(id) : tree.getItems()[0];
		},
		focusNextItem: () => {
			const items = tree.getItems();
			const focused = tree.getFocusedItem();

			if(focused) {
				items[Math.min(focused.getItemMeta().index + 1, items.length - 1)].setFocused();
			}
		},
		focusPreviousItem: () => {
			const items = tree.getItems();
			const focused = tree.getFocusedItem();

			if(focused) {
				items[Math.max(focused.getItemMeta().index - 1, 0)].setFocused();
			}
		},
		updateDomFocus: () => {
			const focused = tree.getFocusedItem();
			const node = focused ? focused.getElement() : null;

			if(node) {
				node.focus();
			}
		},
		retrieveItemData: (id) => config.dataLoader.getItem(id),
		retrieveChildrenIds: (id) => config.dataLoader.getChildren(id) || [],
		registerElement: (node) => {
			container = node;
		},
		getElement: () => container,
		/** Props for the container: role, label, and the hotkeys. */
		getContainerProps: (label) => ({
			role: "tree",
			"aria-label": label === undefined ? "" : label,
			onkeydown: (event) => {
				if(hotkeys) {
					tree.handleKey(event);
				}
			}
		}),
		/** headless-tree's tree feature hotkeys. */
		handleKey: (event) => {
			const focused = tree.getFocusedItem();

			if(!focused || event.altKey || event.ctrlKey || event.metaKey) {
				return;
			}

			if(event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();

				if(event.key === "ArrowDown") {
					tree.focusNextItem();
				} else {
					tree.focusPreviousItem();
				}

				tree.updateDomFocus();
			} else if(event.key === "ArrowRight") {
				if(focused.isExpanded() || !focused.isFolder()) {
					tree.focusNextItem();
					tree.updateDomFocus();
				} else {
					focused.expand();
				}
			} else if(event.key === "ArrowLeft") {
				if((!focused.isExpanded() || !focused.isFolder()) && focused.getItemMeta().level !== 0) {
					const parent = focused.getParent();

					if(parent) {
						parent.setFocused();
					}

					tree.updateDomFocus();
				} else {
					focused.collapse();
				}
			} else if(event.key === "Home" || event.key === "End") {
				const items = tree.getItems();
				const target = event.key === "Home" ? items[0] : items[items.length - 1];

				if(target) {
					target.setFocused();
				}

				tree.updateDomFocus();
			}
		}
	};

	const makeItem = (id) => {
		const item = {
			getId: () => id,
			getKey: () => id,
			getTree: () => tree,
			getItemData: () => config.dataLoader.getItem(id),
			getItemName: () => config.getItemName(item),
			getItemMeta: () => {
				metas();

				return cache.byId.get(id) || { itemId: id, level: -1, index: -1, parentId: undefined, setSize: 1, posInSet: 0 };
			},
			isFolder: () => id === config.rootItemId || Boolean(config.isItemFolder(item)),
			isExpanded: () => s.expandedItems.includes(id),
			isFocused: () => s.focusedItem === id || (s.focusedItem === null && item.getItemMeta().index === 0),
			isSelected: () => false,
			isDragTarget: () => false,
			isMatchingSearch: () => false,
			expand: () => {
				if(item.isFolder() && !item.isExpanded()) {
					s.expandedItems = s.expandedItems.concat(id);
				}
			},
			collapse: () => {
				if(item.isFolder() && item.isExpanded()) {
					s.expandedItems = s.expandedItems.filter((other) => other !== id);
				}
			},
			setFocused: () => {
				s.focusedItem = id;
			},
			primaryAction: () => {
				if(config.onPrimaryAction) {
					config.onPrimaryAction(item);
				}
			},
			getParent: () => {
				const parentId = item.getItemMeta().parentId;

				return parentId === undefined || parentId === config.rootItemId ? undefined : tree.getItemInstance(parentId);
			},
			getChildren: () => tree.retrieveChildrenIds(id).map((child) => tree.getItemInstance(child)),
			getIndexInParent: () => item.getItemMeta().posInSet,
			getItemAbove: () => tree.getItems()[item.getItemMeta().index - 1],
			getItemBelow: () => tree.getItems()[item.getItemMeta().index + 1],
			isDescendentOf: (parentId) => {
				const parent = item.getParent();

				return Boolean(parent && (parent.getId() === parentId || parent.isDescendentOf(parentId)));
			},
			equals: (other) => Boolean(other) && other.getId() === id,
			registerElement: (node) => {
				elements.set(id, node);
			},
			getElement: () => {
				const node = elements.get(id);

				return node && node.isConnected ? node : null;
			},
			/** Props for the row element; values that change are thunks. */
			getProps: () => ({
				role: "treeitem",
				"aria-setsize": () => String(item.getItemMeta().setSize),
				"aria-posinset": () => String(item.getItemMeta().posInSet + 1),
				"aria-selected": "false",
				"aria-label": () => item.getItemName(),
				"aria-level": () => String(item.getItemMeta().level + 1),
				"aria-expanded": () => (item.isFolder() ? String(item.isExpanded()) : null),
				tabindex: () => (item.isFocused() ? "0" : "-1"),
				onclick: (event) => {
					item.setFocused();
					item.primaryAction();

					if(event.ctrlKey || event.shiftKey || event.metaKey || !item.isFolder()) {
						return;
					}

					if(item.isExpanded()) {
						item.collapse();
					} else {
						item.expand();
					}
				}
			})
		};

		return item;
	};

	return tree;
};

/**
 * Tree root: `role=tree`, sets `--tree-indent` and carries the tree's hotkeys.
 *
 * @param {object} [props]
 * @param {object} [props.tree] a `createTree()` instance
 * @param {number} [props.indent] px per level (default 20)
 * @param {("chevron"|"plus-minus")} [props.toggleIconType] folder toggle icon (default chevron)
 */
export const Tree = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "indent", "tree", "toggleIconType", "style"]);
	const indent = own.indent === undefined ? DEFAULT_INDENT : own.indent;
	const containerProps = own.tree && typeof own.tree.getContainerProps === "function" ? own.tree.getContainerProps() : {};
	const style = Object.assign({}, typeof own.style === "object" && own.style ? own.style : {}, { "--tree-indent": `${indent}px` });
	const node = el("div", Object.assign({ "data-slot": "tree" }, rest, containerProps, {
		style,
		class: cn("flex flex-col", own.class)
	}), ...children);

	if(own.tree && typeof own.tree.registerElement === "function") {
		own.tree.registerElement(node);
	}

	return TreeContext.provide(node, { indent, tree: own.tree, toggleIconType: own.toggleIconType || "chevron" });
};

/**
 * One row: a button wired to its item (aria, focus, click to expand).
 *
 * @param {object} props
 * @param {object} props.item an item of the tree (`tree.getItems()`)
 * @param {string} [props.as] tag (default button)
 */
export const TreeItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "item", "as", "asChild", "style"]);
	const item = own.item;
	const itemProps = typeof item.getProps === "function" ? item.getProps() : {};
	// asChild: a single element child becomes the row (Radix Slot), taking the
	// row's slot, state attributes, props and classes.
	const only = own.asChild && children.length === 1 && children[0] instanceof Element ? children[0] : null;
	const tag = only ? null : own.as || "button";
	const attrs = Object.assign(tag === "button" ? { type: "button" } : {}, {
		"data-slot": "tree-item",
		"data-focus": () => String(item.isFocused()),
		"data-folder": () => String(item.isFolder())
	}, rest, itemProps, own.style === undefined || only ? {} : { style: own.style }, {
		class: cn(ITEM_CLASS, own.class)
	});
	const node = only ? applyProps(only, attrs) : el(tag, attrs, ...children);

	if(only && own.style) {
		if(typeof own.style === "string") {
			node.style.cssText += own.style;
		} else {
			Object.assign(node.style, own.style);
		}
	}

	if(typeof item.registerElement === "function") {
		item.registerElement(node);
	}

	TreeContext.watch(node, (tree) => {
		const indent = tree ? tree.indent : DEFAULT_INDENT;

		node.style.setProperty("--tree-padding", `${item.getItemMeta().level * indent}px`);
	});

	return TreeItemContext.provide(node, item);
};

const toggleIcon = (item, type) => {
	if(!item.isFolder()) {
		return null;
	}

	if(type === "plus-minus") {
		const Icon = item.isExpanded() ? MinusIcon : PlusIcon;

		return Icon({ class: "text-muted-foreground size-3.5", stroke: "currentColor", "stroke-width": "1" });
	}

	return ChevronDownIcon({ class: "text-muted-foreground size-4 in-aria-[expanded=false]:-rotate-90" });
};

/**
 * The row's visible label: the folder toggle icon, then the children (the
 * item's name when there are none). `item` defaults to the enclosing TreeItem's.
 *
 * @param {object} [props]
 * @param {object} [props.item]
 */
export const TreeItemLabel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "item"]);
	const resolved = state({ item: own.item || null, type: null });
	const node = el("span", Object.assign({ "data-slot": "tree-item-label" }, rest, {
		class: cn(LABEL_CLASS, "rounded-sm", "py-1.5", "px-2", "text-sm", own.class)
	}),
	() => (resolved.item && resolved.type ? toggleIcon(resolved.item, resolved.type) : null),
	...(children.length ? children : [() => (resolved.item ? resolved.item.getItemName() : null)]));

	TreeItemContext.watch(node, (item) => {
		if(!own.item && item) {
			resolved.item = item;
		}
	});
	TreeContext.watch(node, (tree) => {
		resolved.type = tree ? tree.toggleIconType : "chevron";
	});

	return node;
};

/**
 * The drop indicator line for a drag-and-drop tree. It reads its position
 * from `tree.getDragLineStyle()`, which `createTree` doesn't provide (no
 * drag-and-drop feature), so it renders nothing then.
 */
export const TreeDragLine = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({}, rest, { class: cn(DRAG_LINE_CLASS, "before:rounded-full", own.class) }));

	TreeContext.watch(node, (tree) => {
		const style = tree && tree.tree && typeof tree.tree.getDragLineStyle === "function" ? tree.tree.getDragLineStyle() : null;

		node.hidden = !style;
		Object.assign(node.style, style || {});
	});

	return node;
};
