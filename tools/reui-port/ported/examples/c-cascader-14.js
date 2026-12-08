// Ported from ReUI's c-cascader-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderGroup, CascaderInput, CascaderItem, CascaderLabel, CascaderList, CascaderNav, CascaderPanel, CascaderSeparator, CascaderStatus, CascaderTrigger, CascaderValue, useCascaderActions, useCascaderState, withCascader } from "@nemanjan00/qrp-shadcdn/reui/cascader";
import { Book, Folder } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const spaceIcon = lucideIcon("book", Book, {
	class: "size-4"
});
const folderIcon = lucideIcon("folder", Folder, {
	class: "size-4"
});
const spaces = [{
	value: "engineering",
	label: "Engineering",
	icon: spaceIcon,
	children: [{
		value: "engineering.rfcs",
		label: "RFCs",
		icon: folderIcon
	}, {
		value: "engineering.runbooks",
		label: "Runbooks",
		icon: folderIcon,
		keywords: ["oncall"]
	}, {
		value: "engineering.postmortems",
		label: "Postmortems",
		icon: folderIcon
	}, {
		value: "engineering.architecture",
		label: "Architecture",
		icon: folderIcon
	}]
}, {
	value: "design",
	label: "Design",
	icon: spaceIcon,
	children: [{
		value: "design.system",
		label: "Design system",
		icon: folderIcon
	}, {
		value: "design.research",
		label: "Research",
		icon: folderIcon
	}, {
		value: "design.brand",
		label: "Brand",
		icon: folderIcon
	}]
}, {
	value: "product",
	label: "Product",
	icon: spaceIcon,
	children: [{
		value: "product.roadmap",
		label: "Roadmap",
		icon: folderIcon
	}, {
		value: "product.specs",
		label: "Specs",
		icon: folderIcon
	}, {
		value: "product.launches",
		label: "Launch plans",
		icon: folderIcon
	}]
}, {
	value: "marketing",
	label: "Marketing",
	icon: spaceIcon,
	children: [{
		value: "marketing.campaigns",
		label: "Campaigns",
		icon: folderIcon
	}, {
		value: "marketing.calendar",
		label: "Content calendar",
		icon: folderIcon
	}, {
		value: "marketing.seo",
		label: "Search",
		icon: folderIcon
	}]
}, {
	value: "sales",
	label: "Sales",
	icon: spaceIcon,
	children: [{
		value: "sales.playbooks",
		label: "Playbooks",
		icon: folderIcon
	}, {
		value: "sales.pricing",
		label: "Pricing",
		icon: folderIcon
	}, {
		value: "sales.stories",
		label: "Customer stories",
		icon: folderIcon
	}]
}, {
	value: "support",
	label: "Support",
	icon: spaceIcon,
	children: [{
		value: "support.macros",
		label: "Macros",
		icon: folderIcon
	}, {
		value: "support.escalations",
		label: "Escalations",
		icon: folderIcon
	}, {
		value: "support.known-issues",
		label: "Known issues",
		icon: folderIcon
	}]
}, {
	value: "people",
	label: "People",
	icon: spaceIcon,
	children: [{
		value: "people.handbook",
		label: "Handbook",
		icon: folderIcon,
		keywords: ["policy"]
	}, {
		value: "people.onboarding",
		label: "Onboarding",
		icon: folderIcon
	}, {
		value: "people.reviews",
		label: "Reviews",
		icon: folderIcon
	}]
}, {
	value: "finance",
	label: "Finance",
	icon: spaceIcon,
	children: [{
		value: "finance.budgets",
		label: "Budgets",
		icon: folderIcon
	}, {
		value: "finance.forecasts",
		label: "Forecasts",
		icon: folderIcon
	}, {
		value: "finance.invoices",
		label: "Invoices",
		icon: folderIcon
	}]
}, {
	value: "legal",
	label: "Legal",
	icon: spaceIcon,
	children: [{
		value: "legal.contracts",
		label: "Contracts",
		icon: folderIcon
	}, {
		value: "legal.compliance",
		label: "Compliance",
		icon: folderIcon
	}, {
		value: "legal.trademarks",
		label: "Trademarks",
		icon: folderIcon
	}]
}, {
	value: "personal",
	label: "Personal",
	icon: spaceIcon,
	children: [{
		value: "personal.drafts",
		label: "Drafts",
		icon: folderIcon
	}, {
		value: "personal.scratch",
		label: "Scratchpad",
		icon: folderIcon
	}]
}];

/** How many entries the recent run holds before the oldest one falls out. */
const RECENT_LIMIT = 3;
const spaceByValue = new Map(spaces.map(space => [space.value, space]));

/**
 * Every destination, keyed by the value the cascader commits: the space it
 * belongs to, and the full name to report once it is picked.
 *
 * One flat map rather than a walk back up the tree. The example already owns
 * the data, so resolving "which space did that folder come from" is a lookup,
 * and nothing here has to reach into the primitive's own index to answer it.
 */
const folderIndex = new Map(spaces.flatMap(space => (space.children ?? []).map(folder => [folder.value, {
	space: space.value,
	name: `${space.label} / ${folder.label}`
}])));

/**
 * The root level, in two named runs.
 *
 * `CascaderItems` renders ONE flat run per level, so a level with headings has
 * to be composed by hand - and the rules it has to keep are all about the array
 * it is composed from. `Combobox.Root` is given `renderedItems`, and Base UI
 * sizes its `listRef` from that array and maps a highlight index straight back
 * into it. So the rows in the DOM must be exactly that array, in that order,
 * each node once: split it with `slice`, never rebuild it with `filter` or by
 * pulling a node in from somewhere else in the tree. A recent run is therefore
 * a REORDERING of the root level (see `items` below), not a second copy of
 * three rows that already appear further down.
 *
 * Two more rules that a hand-written run is on the hook for:
 *
 * - `aria-setsize` and `aria-posinset` count across the whole LEVEL, not the
 *   group. Numbering each run from one would have the second group announce
 *   "1 of 7" under a heading that is genuinely the fourth row of ten.
 * - No `index` prop. `CascaderItem` only forwards one while the list is
 *   windowed; passing it here would make each row self-register, truncate Base
 *   UI's `listRef` and leave `aria-activedescendant` pointing at nothing.
 *
 * The groups are a ROOT-level affordance and nothing else. Inside a space there
 * is no "recently used" run to show, and while a query is running the level is
 * a set of search hits whose order is the match order - a heading over either
 * would name a group that does not exist. Both cases fall back to the plain
 * flat run, which is also where deep-search results pick up their ancestor path.
 */
function DestinationItems({
	recentCount
}) {
	return withCascader((cascader) => () => destinationItems(cascader, typeof recentCount === "function" ? recentCount() : recentCount));
}

function destinationItems(cascader, recentCount) {
	const {
		isBranch,
		isSelectable,
		isSelected,
		isIndeterminate
	} = useCascaderActions(cascader);
	const {
		renderedItems,
		currentParent,
		query,
		deepResults
	} = useCascaderState(cascader);
	const row = (node, index) => CascaderItem({
		node: node,
		showPath: deepResults !== null,
		branch: isBranch(node),
		selectable: isSelectable(node),
		selected: isSelected(node),
		indeterminate: isIndeterminate(node),
		"aria-setsize": renderedItems.length,
		"aria-posinset": index + 1
	});
	if (currentParent !== null || query !== "") {
		return renderedItems.map(row);
	}
	return [CascaderGroup(CascaderLabel("Recently used"), renderedItems.slice(0, recentCount).map(row)), CascaderSeparator(), CascaderGroup(CascaderLabel("All spaces"), renderedItems.slice(recentCount).map((node, index) => row(node, index + recentCount)))];
}

/**
 * A grouped level: a short run of recent destinations above the full catalogue.
 *
 * Moving a page is a two-part question - which space, then which folder - and
 * drill-down answers it one part at a time, which is the right shape right up
 * until you notice that most moves go back to somewhere you were last week. A
 * flat list of ten spaces makes those three cost the same as the other seven.
 * Lifting them into their own named run is what earns the grouping: it turns
 * the common move into one press and a pick, and it costs the catalogue
 * nothing, because the recent run is the same ten root entries in a different
 * order rather than three extra rows.
 *
 * Recency is real here, not a decoration. Pick a folder and its space moves to
 * the head of the run, which is the whole reason `items` is derived from state
 * instead of being the static array below it. Order is the ONLY thing that
 * changes: the tree is the same tree, and a space appears exactly once in it.
 *
 * `revealSelected={false}` for the same reason. Reopening onto the level that
 * holds the current selection is right for a field being edited, but a move is
 * a fresh action every time - it should start at the root, where the recent run
 * is, not inside whichever space was used last.
 */
export default function Pattern() {
	const s = state({
		value: "",
		recent: ["product", "engineering", "design"],
		log: ""
	});
	// Recent first, then everything else in catalogue order. Built by
	// concatenation rather than by sorting, so the first `recent.length` entries
	// are the recent ones by construction - which is exactly the promise
	// `DestinationItems` slices the level on.
	const items = () => {
		const pinned = s.recent.map(entry => spaceByValue.get(entry)).filter(space => space != null);
		const rest = spaces.filter(space => !s.recent.includes(space.value));
		return [...pinned, ...rest];
	};
	const handleValueChange = next => {
		s.value = next;
		const destination = folderIndex.get(next);
		if (!destination) return;
		s.recent = (previous => [destination.space, ...previous.filter(entry => entry !== destination.space)].slice(0, RECENT_LIMIT))(s.recent);
		s.log = `Moved to ${destination.name}`;
	};
	return el("div", {
		class: "flex w-full flex-col items-center gap-3 p-4"
	}, Cascader({
		items: items,
		value: () => s.value,
		onValueChange: handleValueChange,
		revealSelected: false,
		searchScope: "deep"
	}, CascaderTrigger({
		"aria-label": "Destination",
		render: Button({
			variant: "outline",
			class: "w-72 justify-between gap-2 font-normal"
		})
	}, CascaderValue({
		placeholder: "Move page to",
		maxSegments: 2
	})), CascaderContent({
		class: "w-72"
	}, CascaderPanel(CascaderNav(CascaderInput({
		placeholder: "Search spaces and folders..."
	})), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(DestinationItems({
		recentCount: () => s.recent.length
	})), CascaderStatus()))), el("p", {
		class: "text-muted-foreground min-h-4 text-xs",
		role: "status"
	}, () => s.log));
}
