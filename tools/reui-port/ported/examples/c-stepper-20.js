// Ported from ReUI's c-stepper-20 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, list, when } from "@nemanjan00/qrp";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Separator, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge, Tree, TreeItem, TreeItemLabel, createTree, hotkeysCoreFeature, syncDataLoaderFeature } from "@nemanjan00/qrp-shadcdn/reui";
import { BookOpen, CalendarClock, Check, CircleDashed, EllipsisVertical, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-20-${++ids}`;
const badges = {
	Ready: "success-light",
	Review: "warning-light"
};
const passed = {
	status: "passed"
};
const pending = {
	status: "pending"
};
const failed = issues => ({
	status: "failed",
	issues
});

// 3WIM is the three-way invoice match, the checks an order passes or fails.
// More holds plain links to what follows approval: they are not steps, so
// they carry no status and Previous and Next skip them.
const match = ["Document validation", "3-way line match", "Approve payment"];
const links = [{
	name: "Schedule payment",
	icon: lucideIcon("calendar-clock", CalendarClock, {})
}, {
	name: "Post to ledger",
	icon: lucideIcon("book-open", BookOpen, {})
}];
const orders = [{
	id: "PO-2026-10021",
	checks: [failed(1), failed(2), pending]
}, {
	id: "PO-2026-10001",
	checks: [passed, passed, passed]
}, {
	id: "PO-2026-10024",
	checks: [passed, pending, pending]
}, {
	id: "PO-2026-10032",
	checks: [passed, passed, pending]
}, {
	id: "PO-2026-10011",
	checks: [pending, pending, pending]
}, {
	id: "PO-2026-10033",
	checks: [passed, failed(3), pending]
}];
const items = {
	root: {
		name: "Purchase orders",
		children: orders.map(({
			id
		}) => id)
	}
};

// Every check in tree order, across orders: the list Previous and Next walk.
const stepIds = [];
for (const {
	id,
	checks
} of orders) {
	// A failed check sends the order to review; a fully passed match makes
	// it ready to pay.
	items[id] = {
		name: id,
		badge: checks.some(check => check.status === "failed") ? "Review" : checks.every(check => check.status === "passed") ? "Ready" : undefined,
		children: [`${id}/3WIM`, `${id}/More`]
	};
	items[`${id}/3WIM`] = {
		name: "3WIM",
		children: match.map(step => `${id}/3WIM/${step}`)
	};
	match.forEach((step, index) => {
		stepIds.push(`${id}/3WIM/${step}`);
		items[`${id}/3WIM/${step}`] = {
			name: step,
			...checks[index],
			next: checks[index + 1]?.status
		};
	});
	items[`${id}/More`] = {
		name: "More",
		children: links.map(link => `${id}/More/${link.name}`)
	};
	for (const link of links) items[`${id}/More/${link.name}`] = link;
}
const issueCount = (count = 0) => `${count} ${count === 1 ? "issue" : "issues"}`;
function note({
	status,
	issues
}) {
	if (status === "failed") return `${issueCount(issues)} to resolve before payment.`;
	return status === "passed" ? "Passed with no issues." : "Waiting to run.";
}

// A tone is a text color, so the ring, the dot and the start of the
// connector below it all paint with currentColor.
const tones = {
	passed: {
		color: "text-success",
		to: "to-success",
		icon: lucideIcon("check", Check, {
			class: "size-3 text-white *:stroke-3",
			"aria-hidden": "true"
		})
	},
	failed: {
		color: "text-destructive",
		to: "to-destructive",
		icon: lucideIcon("x", X, {
			class: "size-3 text-white *:stroke-3",
			"aria-hidden": "true"
		})
	},
	pending: {
		color: "text-ring/80",
		to: "to-ring/80",
		icon: lucideIcon("circle-dashed", CircleDashed, {
			class: "size-3 text-white",
			"aria-hidden": "true"
		})
	}
};

// A hollow 20px ring around a 16px dot, pulled back under the group's
// chevron so the rail continues that column. In the 32px rows the connector
// is three 2px dots cut from a gradient by a centered mask (tiles in rem, like
// the box), with 1px clear of each ring. It overhangs the next row, so it ignores
// the pointer and a click there reaches that row.
function Indicator({
	status,
	next
} = {}) {
	return el("span", {
		"aria-hidden": "true",
		class: cn("relative -ms-4.25 flex size-5 shrink-0 items-center justify-center rounded-full border border-current", tones[status].color)
	}, el("span", {
		class: "flex size-4 items-center justify-center rounded-full bg-current"
	}, tones[status].icon.cloneNode(true)), next && el("span", {
		class: cn("pointer-events-none absolute inset-x-0 top-5.25 mx-auto h-2.5 w-0.5 bg-linear-to-b from-current mask-[radial-gradient(circle_closest-side,#000_90%,transparent)] mask-size-[0.125rem_0.25rem] mask-center", tones[next].to)
	}));
}
const indent = 20;

// The primitive paints rows bg-background, which reads as a box on any
// other surface (a card, a dark preview), so rows stay transparent.
const label = "text-muted-foreground gap-1.5 bg-transparent px-1.5 font-medium whitespace-nowrap";
export default function Pattern() {
	// The tree's container props set aria-label to "", so it is named by a
	// visually hidden label instead.
	const labelId = useId();
	const s = state({
		active: "PO-2026-10021/3WIM/Document validation",
		menuOpen: false
	});
	const tree = createTree({
		initialState: {
			expandedItems: ["PO-2026-10021", "PO-2026-10021/3WIM"],
			focusedItem: s.active
		},
		indent,
		rootItemId: "root",
		// Rows are named by aria-label, so it carries the badge and status too.
		getItemName: item => {
			const {
				name,
				badge,
				status,
				issues
			} = item.getItemData();
			const state = status === "failed" ? `failed, ${issueCount(issues)}` : status;
			return [name, badge, state].filter(Boolean).join(", ");
		},
		isItemFolder: item => Boolean(item.getItemData().children),
		onPrimaryAction: item => {
			// Only a check becomes the active step; a More link is plain navigation.
			if (item.getItemData().status) s.active = item.getId();
		},
		dataLoader: {
			getItem: itemId => items[itemId],
			getChildren: itemId => items[itemId].children ?? []
		},
		features: [syncDataLoaderFeature, hotkeysCoreFeature]
	});
	// selectedItems is pinned to the active step, so only a step's primary
	// action, Previous or Next moves it.
	// TODO(tree): reui/tree has no selectionFeature (isSelected() is always
	// false, rows carry no data-selected), so the pinned selection is drawn here.
	const isSelected = item => item.getId() === s.active;
	const selectable = (item, node) => {
		effect(() => {
			node.setAttribute("aria-selected", String(isSelected(item)));
			node.setAttribute("data-selected", String(isSelected(item)));
		});
		return node;
	};
	const prevRef = { current: null };
	const nextRef = { current: null };
	const position = () => stepIds.indexOf(s.active);
	function goTo(index) {
		const id = stepIds[index];
		s.active = id;
		// Open the order and group above the step and give it the tree's tab
		// stop, so Tab into the tree lands on the active step.
		const [orderId, groupName] = id.split("/");
		for (const folder of [orderId, `${orderId}/${groupName}`]) {
			const instance = tree.getItemInstance(folder);
			if (!instance.isExpanded()) instance.expand();
		}
		tree.getItemInstance(id).setFocused();
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (index === 0) nextRef.current?.focus();
		if (index === stepIds.length - 1) prevRef.current?.focus();
	}
	const order = () => s.active.split("/")[0];
	const steps = () => {
		const [orderId, group] = s.active.split("/");
		return items[`${orderId}/${group}`].children ?? [];
	};
	const step = () => items[s.active];
	const row = item => {
		const data = item.getItemData();
		// Rows sit flush instead of 2px apart, so the guide line under an
		// order's chevron and the step connectors run unbroken.
		const rowClass = cn("not-last:pb-0", item.getItemMeta().level > 0 && "relative before:absolute before:inset-y-0 before:start-3.25 before:w-px before:-translate-x-1/2 before:bg-border rtl:before:translate-x-1/2");

		// A More link keeps a plain row: its icon sits in the status column,
		// so the label lines up with the checks above it.
		if (data.icon) {
			return selectable(item, TreeItem({
				item: item,
				class: cn(rowClass, "flex items-center gap-1")
			}, el("span", {
				"aria-hidden": "true",
				class: "text-ring -ms-4.25 flex size-5 shrink-0 items-center justify-center [&_svg]:size-3.5"
			}, data.icon.cloneNode(true)), TreeItemLabel({
				class: cn(label, "me-1.5 h-8 min-w-0 flex-1 not-in-data-[folder=true]:ps-1.5")
			}, el("span", {
				class: "truncate"
			}, data.name))));
		}
		if (!data.status) {
			return selectable(item, TreeItem({
				item: item,
				class: rowClass
			}, TreeItemLabel({
				class: cn(label, "in-aria-expanded:text-foreground [&>svg]:text-ring h-8 [&>svg]:size-3.5 in-aria-expanded:[&>svg]:text-current")
			}, data.name, data.badge && Badge({
				variant: badges[data.badge],
				class: "ms-auto"
			}, data.badge))));
		}

		// A div row, so the active step can hold its actions button. That
		// button is pointer-only and the tree keeps one Tab stop: the row
		// itself opens the menu on Shift+F10 or the context menu key, and
		// Enter and Space still activate the step.
		const selected = () => isSelected(item);
		return selectable(item, TreeItem({
			item: item,
			as: "div",
			"aria-current": () => (selected() ? "step" : undefined),
			"aria-haspopup": () => (selected() ? "menu" : undefined),
			"aria-keyshortcuts": () => (selected() ? "Shift+F10" : undefined),
			oncontextmenu: event => {
				if (!selected()) return;
				event.preventDefault();
				s.menuOpen = true;
			},
			onkeydown: event => {
				// Keys from the portaled menu bubble here too.
				if (event.target !== event.currentTarget) return;
				if (selected() && event.shiftKey && event.key === "F10") {
					event.preventDefault();
					s.menuOpen = true;
				} else if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					item.primaryAction();
				}
			},
			class: cn(rowClass, "flex items-center gap-1")
		}, Indicator({
			status: data.status,
			next: data.next
		}), TreeItemLabel({
			class: cn(label, "me-1.5 h-8 min-w-0 flex-1 not-in-data-[folder=true]:ps-1.5")
		}, el("span", {
			class: "truncate"
		}, data.name), data.issues ? Badge({
			variant: "destructive-light"
		}, data.issues) : null,
		// TODO(qrp): a when() branch that returns a DocumentFragment (DropdownMenu)
		// throws on switch ("f.remove is not a function"); hand it the nodes.
		when(selected, () => [...DropdownMenu({
			open: () => s.menuOpen,
			onOpenChange: value => {
				s.menuOpen = value;
				// The source hands focus back to the row (finalFocus), not the
				// pointer-only trigger; our menu restores to the trigger first.
				// TODO(dropdown-menu): a finalFocus option on DropdownMenuContent.
				if (!value) setTimeout(() => item.getElement()?.focus());
			}
		}, DropdownMenuTrigger({
			tabindex: -1,
			"aria-hidden": "true"
		}, Button({
			// Base UI's render merges the trigger's slot over the Button's.
			"data-slot": "dropdown-menu-trigger",
			variant: "ghost",
			size: "icon-xs",
			"aria-label": `${data.name} actions`,
			class: "text-ring ms-auto -me-1.25"
		}, lucideIcon("ellipsis-vertical", EllipsisVertical, {
			class: "size-3.5",
			"aria-hidden": "true"
		}))), DropdownMenuContent({
			align: "end",
			class: "w-40"
		}, DropdownMenuItem("Re-run step"), DropdownMenuItem("Assign reviewer"), DropdownMenuItem("Add comment"))).childNodes]))));
	};

	// 288px, not the design's 240px: 14px step labels need room for their
	// badge and actions button. Folder labels keep their 6px padding as hover
	// bleed, and step labels end 6px early to line up with the badges. Below
	// 32rem the content stacks under the tree in the same 288px column.
	return el("div", {
		class: "@container mx-auto w-full max-w-xl"
	}, el("span", {
		id: labelId,
		class: "sr-only"
	}, "Purchase order checks"), el("div", {
		class: "mx-auto flex max-w-72 flex-col gap-6 @lg:max-w-none @lg:flex-row @lg:items-start"
	}, Tree({
		indent: indent,
		tree: tree,
		"aria-labelledby": labelId,
		class: "@lg:w-72 @lg:shrink-0"
	}, list(() => tree.getItems(), item => item.getId(), row)), Separator({
		"aria-hidden": "true",
		class: "@lg:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @lg:block"
	}), el("div", {
		class: "min-w-0 flex-1 px-1.5"
	}, el("div", {
		"aria-live": "polite",
		class: "flex flex-col gap-1"
	}, el("p", {
		class: "text-muted-foreground flex items-center gap-1.5 text-xs"
	}, order, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), "Step ", () => steps().indexOf(s.active) + 1, " of ", () => steps().length), el("p", {
		class: "text-sm font-medium"
	}, () => step().name), el("p", {
		class: "text-muted-foreground text-sm"
	}, () => note(step()))), el("div", {
		class: "mt-3 flex flex-wrap justify-start gap-2"
	}, prevRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => position() === 0,
		onclick: () => goTo(position() - 1)
	}, "Previous"), nextRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => position() === stepIds.length - 1,
		onclick: () => goTo(position() + 1)
	}, "Next")))));
}
