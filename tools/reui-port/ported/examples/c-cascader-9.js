// Ported from ReUI's c-cascader-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderInput, CascaderItems, CascaderList, CascaderNav, CascaderPanel, CascaderStatus, CascaderTrigger, CascaderValue } from "@nemanjan00/qrp-shadcdn/reui/cascader";
const menu = [{
	value: "food",
	label: "Food",
	children: [{
		value: "food.mains",
		label: "Mains",
		children: [{
			value: "food.mains.pasta",
			label: "Pasta"
		}, {
			value: "food.mains.curry",
			label: "Curry"
		}, {
			value: "food.mains.risotto",
			label: "Risotto"
		}]
	}, {
		value: "food.sides",
		label: "Sides"
	}, {
		value: "food.salads",
		label: "Salads"
	}]
}, {
	value: "drinks",
	label: "Drinks",
	children: [{
		value: "drinks.coffee",
		label: "Coffee"
	}, {
		value: "drinks.tea",
		label: "Tea"
	}, {
		value: "drinks.juice",
		label: "Juice"
	}]
}, {
	value: "breakfast",
	label: "Breakfast",
	children: [{
		value: "breakfast.pastry",
		label: "Pastries"
	}, {
		value: "breakfast.eggs",
		label: "Eggs"
	}]
}, {
	value: "desserts",
	label: "Desserts",
	children: [{
		value: "desserts.cake",
		label: "Cake"
	}, {
		value: "desserts.icecream",
		label: "Ice cream"
	}]
}, {
	value: "snacks",
	label: "Snacks",
	children: [{
		value: "snacks.crisps",
		label: "Crisps"
	}, {
		value: "snacks.nuts",
		label: "Nuts"
	}]
}, {
	value: "specials",
	label: "Specials",
	children: [{
		value: "specials.soup",
		label: "Soup of the day"
	}, {
		value: "specials.roast",
		label: "Sunday roast"
	}]
}, {
	value: "kids",
	label: "Kids menu",
	children: [{
		value: "kids.pasta",
		label: "Pasta"
	}, {
		value: "kids.fruit",
		label: "Fruit plate"
	}]
}, {
	value: "water",
	label: "Still water"
}];

/**
 * Value to label for every node, flattened once at module scope so the readout
 * can name a path without walking the tree on each render.
 */
const LABELS = new Map();
function indexLabels(nodes) {
	for (const node of nodes) {
		LABELS.set(node.value, node.label);
		if (node.children) indexLabels(node.children);
	}
}
indexLabels(menu);

/**
 * Every piece of state the cascader holds is driven from outside here: the
 * selection, the navigation path, the query and the open state. The buttons
 * write the path and the selection directly, and the readout below prints all
 * four, so the controlled contract is observable rather than merely claimed.
 *
 * Both path buttons also OPEN the popup, and that is the point rather than a
 * convenience. The path is only ever drawn inside the panel, so writing it
 * while the popup is shut changes state nothing renders; and a press on a
 * button outside the popup dismisses an open panel before the handler runs, so
 * a handler that only writes the path looks dead in both states. Reopening is
 * what makes an external navigation visible at all.
 *
 * `onValueChange` also hands over a details object, so the change line is built
 * straight from the committed node and its ancestor chain rather than looking
 * the raw value back up in `menu`.
 */
export default function Pattern() {
	const s = state({
		value: "",
		path: [],
		query: "",
		open: false,
		lastChange: "(none yet)"
	});
	// The query is cleared alongside the jump for the same reason the primitive's
	// own breadcrumb and back button clear it: a filter typed against one level
	// has no meaning against the level you just landed on.
	const goTo = next => {
		s.path = next;
		s.query = "";
		s.open = true;
	};
	const here = () => (s.path.length ? s.path.map(entry => LABELS.get(entry) ?? entry).join(" / ") : "root");
	return el("div", {
		class: "flex w-full flex-col items-center gap-3 p-4"
	}, Cascader({
		items: menu,
		value: () => s.value,
		onValueChange: (next, details) => {
			s.value = next;
			s.lastChange = `${details.reason}: ${details.path.map(node => node.label).join(" / ")}`;
		},
		path: () => s.path,
		onPathChange: value => {
			s.path = value;
		},
		inputValue: () => s.query,
		onInputValueChange: value => {
			s.query = value;
		},
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		},
		revealSelected: false
	}, CascaderTrigger({
		"aria-label": "Menu item",
		render: Button({
			variant: "outline",
			class: "w-72 justify-between gap-2 font-normal"
		})
	}, CascaderValue({
		placeholder: "Pick an item"
	})), CascaderContent({
		class: "w-72"
	}, CascaderPanel(CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderStatus()))), el("div", {
		class: "flex flex-wrap items-center justify-center gap-2"
	}, Button({
		size: "sm",
		variant: "outline",
		onclick: () => goTo(["food", "food.mains"])
	}, "Jump to Mains"), Button({
		size: "sm",
		variant: "outline",
		onclick: () => goTo([])
	}, "Reset to root"), Button({
		size: "sm",
		variant: "outline",
		disabled: () => !s.value,
		onclick: () => {
			s.value = "";
			// Written from outside, so `onValueChange` never fires and the
			// change line would otherwise still name the node just dropped.
			s.lastChange = "cleared from outside";
		}
	}, "Clear selection")), el("dl", {
		class: "text-muted-foreground grid w-72 grid-cols-[3.5rem_1fr] gap-x-3 gap-y-1 font-mono text-xs"
	}, el("dt", {}, "path"), el("dd", {
		class: "text-foreground truncate"
	}, here), el("dt", {}, "query"), el("dd", {
		class: "text-foreground truncate"
	}, () => s.query || "(empty)"), el("dt", {}, "open"), el("dd", {
		class: "text-foreground"
	}, () => s.open ? "true" : "false"), el("dt", {}, "change"), el("dd", {
		class: "text-foreground truncate"
	}, () => s.lastChange)));
}
