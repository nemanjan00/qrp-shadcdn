// Ported from ReUI's c-cascader-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderAction, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderFooter, CascaderInput, CascaderItems, CascaderList, CascaderNav, CascaderPanel, CascaderStatus, CascaderTrigger, CascaderValue, useCascaderSelection, withCascader } from "@nemanjan00/qrp-shadcdn/reui/cascader";
import { RotateCcw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const resetIcon = lucideIcon("rotate-ccw", RotateCcw, {
	class: "size-4"
});

/**
 * Rows as they come out of a database: no nesting, just a parent pointer.
 * Deliberately unsorted, to show the index does not depend on parents arriving
 * before their children.
 */

const rows = [{
	value: "3",
	label: "Marketing",
	parentId: "1"
}, {
	value: "1",
	label: "North America",
	parentId: null
}, {
	value: "5",
	label: "Sales",
	parentId: "2"
}, {
	value: "2",
	label: "Europe",
	parentId: null
}, {
	value: "4",
	label: "Engineering",
	parentId: "1"
}, {
	value: "7",
	label: "Platform",
	parentId: "4"
}, {
	value: "6",
	label: "Support",
	parentId: "2"
}, {
	value: "8",
	label: "Product",
	parentId: "4"
}, {
	value: "9",
	label: "Design",
	parentId: "2"
}, {
	value: "11",
	label: "Field Sales",
	parentId: "10"
}, {
	value: "10",
	label: "Latin America",
	parentId: null
}, {
	value: "13",
	label: "Partnerships",
	parentId: "12"
}, {
	value: "12",
	label: "Asia Pacific",
	parentId: null
}, {
	value: "15",
	label: "Operations",
	parentId: "14"
}, {
	value: "14",
	label: "Middle East",
	parentId: null
}, {
	value: "16",
	label: "Africa",
	parentId: null
}, {
	value: "17",
	label: "Distribution",
	parentId: "16"
}, {
	value: "18",
	label: "Oceania",
	parentId: null
}, {
	value: "19",
	label: "Retail",
	parentId: "18"
}, {
	value: "20",
	label: "Infrastructure",
	parentId: "7"
}, {
	value: "21",
	label: "Developer Tools",
	parentId: "7"
}, {
	value: "22",
	label: "Customer Success",
	parentId: "12"
}];

/**
 * The reset as a footer COMMAND, reading the selection out of context instead of
 * being handed it. Nothing in here is specific to this example - composed into
 * any panel it clears that cascader - and `isEmpty` is what stops it offering to
 * undo nothing.
 */
function ResetAction() {
	return withCascader((cascader) => {
		const selection = useCascaderSelection(cascader);
		return CascaderAction({
			icon: resetIcon,
			disabled: () => selection.isEmpty,
			onSelect: selection.clear
		}, "Reset selection");
	});
}

/**
 * Flat adjacency input. Pass the rows as-is plus `getParent`, and the tree is
 * indexed in one linear pass - no client-side re-nesting step, which is what
 * keeps a large normalized dataset cheap to render and cheap to update.
 *
 * The footer carries the same reset command this family uses everywhere else.
 * A drill-down picker has no other way back to "nothing selected" once a
 * department is committed: the trigger shows a value, and re-picking it in a
 * single-select list only reselects it. `CascaderFooter` draws the rule
 * itself, with a `border-t` that sits exactly on the boundary between the list
 * and the footer. An explicit `CascaderSeparator` in here looked equivalent and
 * was not: it stacks its own block margin on top of BOTH containers' padding,
 * which measured 12px above the rule against 6px below, where the panel's own
 * rhythm is 4px after the search field and 0 between rows. The border needs no
 * arithmetic to be symmetric, because it is the boundary rather than a child of
 * one side of it.
 */
export default function Pattern() {
	const s = state({
		value: ""
	});
	return el("div", {
		class: "flex w-full flex-col items-center gap-3 p-4"
	}, Cascader({
		items: rows,
		getParent: node => node.parentId,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		}
	}, CascaderTrigger({
		"aria-label": "Department",
		render: Button({
			variant: "outline",
			class: "w-72 justify-between gap-2 font-normal"
		})
	}, CascaderValue({
		placeholder: "Select a department"
	})), CascaderContent({
		class: "w-72"
	}, CascaderPanel(CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderFooter(ResetAction()), CascaderStatus()))));
}
