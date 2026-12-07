// Ported from ReUI's c-stepper-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, list, when } from "@nemanjan00/qrp";
import { Button, Separator, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge, Tree, TreeItem, TreeItemLabel, createTree, hotkeysCoreFeature, syncDataLoaderFeature } from "@nemanjan00/qrp-shadcdn/reui";
import { Braces, Check, DatabaseZap, KeyRound, MonitorSmartphone } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-21-${++ids}`;
const severities = {
	High: "destructive-light",
	Mild: "success-light"
};
const statusLabels = {
	complete: "complete",
	current: "in progress",
	upcoming: "pending"
};
// Areas hold numbered steps and steps hold checks. The checks are what the
// stepper moves through, in this order.
const areas = [{
	name: "Endpoint Security",
	icon: lucideIcon("monitor-smartphone", MonitorSmartphone, {
		class: "size-4",
		"aria-hidden": "true"
	}),
	items: [{
		name: "Inventory",
		count: 248,
		items: ["Device Discovery", "Agent Coverage", "Installed Software"]
	}, {
		name: "Threat Detection",
		count: 12,
		items: ["Overview", "Suspicious Activity", "Malware Events", "Network Anomalies"]
	}, {
		name: "Vulnerabilities",
		count: 37,
		severity: "High",
		items: ["Critical CVEs", "Missing Patches", "Exposed Services"]
	}, {
		name: "Policies",
		count: 8,
		items: ["Disk Encryption", "Firewall Rules", "Screen Lock"]
	}, {
		name: "Quarantine",
		count: 5,
		items: ["Isolated Devices", "Held Files"]
	}, {
		name: "Response",
		count: 7,
		severity: "Mild",
		items: ["Open Incidents", "Remediation"]
	}]
}, {
	name: "Identity & Access",
	icon: lucideIcon("key-round", KeyRound, {
		class: "size-4",
		"aria-hidden": "true"
	}),
	items: [{
		name: "Accounts",
		count: 64,
		items: ["Privileged Users", "Stale Accounts"]
	}, {
		name: "Authentication",
		count: 9,
		severity: "High",
		items: ["MFA Coverage", "Password Policy"]
	}]
}, {
	name: "Application Security",
	icon: lucideIcon("braces", Braces, {
		class: "size-4",
		"aria-hidden": "true"
	}),
	items: [{
		name: "Dependencies",
		count: 112,
		severity: "High",
		items: ["Known CVEs", "License Risks"]
	}, {
		name: "Code Scanning",
		count: 23,
		items: ["Hardcoded Secrets", "Injection Flaws"]
	}]
}, {
	name: "Data Protection",
	icon: lucideIcon("database-zap", DatabaseZap, {
		class: "size-4",
		"aria-hidden": "true"
	}),
	items: [{
		name: "Encryption",
		count: 4,
		items: ["Data at Rest", "Data in Transit"]
	}, {
		name: "Backups",
		count: 3,
		severity: "Mild",
		items: ["Retention", "Restore Tests"]
	}]
}];
const nodes = {};
const checks = [];

// first and last are the positions of the first and last check under a node,
// so comparing them with the active check gives any row its status.
function add(id, entry, parent) {
	const {
		items,
		...rest
	} = typeof entry === "string" ? {
		name: entry
	} : entry;
	const first = checks.length;
	const children = items?.map((item, index) => add(`${id}.${index}`, item, id));
	if (!children) checks.push(id);
	nodes[id] = {
		...rest,
		parent,
		children,
		first,
		last: checks.length - 1
	};
	return id;
}
nodes.root = {
	name: "Security review",
	parent: "",
	children: areas.map((area, index) => add(`${index}`, area, "root")),
	first: 0,
	last: checks.length - 1
};
function foldersAbove(id) {
	const parent = nodes[id].parent;
	return parent === "root" ? [] : [parent, ...foldersAbove(parent)];
}

// Rows sit flush (no pb-0.5) and each draws the guide of every indent level
// it sits under, so a guide runs unbroken down a branch and stops at its end.
// The gradient only runs left to right, so RTL mirrors the strip instead.
const guides = "relative not-last:pb-0 before:absolute before:inset-y-0 before:-start-1 before:w-(--tree-padding) before:bg-[repeating-linear-gradient(to_right,transparent_0,transparent_calc(var(--tree-indent)-1px),var(--border)_calc(var(--tree-indent)-1px),var(--border)_calc(var(--tree-indent)))] rtl:before:-scale-x-100";

// r=7 gives a circumference of 44: the track is eleven 3+1 dashes and the
// in-progress arc is 17 long (139 degrees), offset to start at 11 o'clock as
// in the design. Only the arc spins, so the dashed track holds still.
function StatusIcon({
	status
} = {}) {
	return el("span", {
		class: "flex size-4.5 shrink-0 items-center justify-center"
	}, status === "complete" ? el("span", {
		class: "border-success bg-success/10 text-success flex size-4 items-center justify-center rounded-full border"
	}, lucideIcon("check", Check, {
		class: "size-3",
		"aria-hidden": "true"
	})) : el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"stroke-width": "1.6",
		"aria-hidden": "true",
		class: "size-4"
	}, el("circle", {
		cx: "8",
		cy: "8",
		r: "7",
		"stroke-dasharray": "3 1",
		class: "stroke-ring/50"
	}), status === "current" && el("circle", {
		cx: "8",
		cy: "8",
		r: "7",
		"stroke-dasharray": "17 27",
		"stroke-dashoffset": "14.4",
		class: "stroke-success origin-center motion-safe:animate-spin"
	})));
}
export default function Pattern() {
	const labelId = useId();
	// Ids are index paths, so 0.1.1 is Endpoint Security, Threat Detection,
	// Suspicious Activity.
	const s = state({
		active: "0.1.1",
		allDone: false
	});
	// Next on the last check finishes the review: every row then reads
	// complete, and Previous returns to that check.

	const activeIndex = () => checks.indexOf(s.active);
	const progress = () => (s.allDone ? checks.length : activeIndex());
	const prevRef = { current: null };
	const nextRef = { current: null };
	const step = () => nodes[nodes[s.active].parent];
	const statusOf = node => node.last < progress() ? "complete" : node.first > progress() ? "upcoming" : "current";
	const tree = createTree({
		// Focusing the active check up front makes Tab land on it.
		initialState: {
			expandedItems: foldersAbove(s.active),
			focusedItem: s.active
		},
		rootItemId: "root",
		// TreeItem announces this name in place of the row's content, so it
		// carries the count, severity and status the row shows.
		getItemName: item => {
			const node = item.getItemData();
			return [node.name, node.count !== undefined && `${node.count} findings`, node.severity && `${node.severity} severity`, statusLabels[statusOf(node)]].filter(Boolean).join(", ");
		},
		isItemFolder: item => Boolean(item.getItemData().children),
		onPrimaryAction: item => {
			if (item.isFolder()) return;
			s.active = item.getId();
			s.allDone = false;
		},
		dataLoader: {
			getItem: itemId => nodes[itemId],
			getChildren: itemId => nodes[itemId].children ?? []
		},
		features: [syncDataLoaderFeature, hotkeysCoreFeature]
	});
	// Selection is pinned to the active check, so a click on a folder or a
	// multi-select gesture snaps back and only a check's primary action moves it.
	// TODO(tree): reui/tree has no selectionFeature (isSelected() is always
	// false, rows carry no data-selected), so the pinned selection is drawn here.
	const isSelected = item => !s.allDone && item.getId() === s.active;
	const selectable = (item, node) => {
		effect(() => {
			node.setAttribute("aria-selected", String(isSelected(item)));
			node.setAttribute("data-selected", String(isSelected(item)));
		});
		return node;
	};

	// Previous and Next fold the branch being left and open the new check's, so
	// the open branch follows the active check as on first render, and move the
	// tree's focus along so Tab lands on the new check.
	function goTo(index) {
		const check = checks[index];
		const path = foldersAbove(check);
		for (const id of foldersAbove(s.active)) {
			if (!path.includes(id)) tree.getItemInstance(id).collapse();
		}
		for (const id of path) {
			const folder = tree.getItemInstance(id);
			if (!folder.isExpanded()) folder.expand();
		}
		tree.getItemInstance(check).setFocused();
		s.active = check;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (index === 0) nextRef.current?.focus();
	}
	function finish() {
		s.allDone = true;
		prevRef.current?.focus();
	}
	const row = item => {
		const node = item.getItemData();
		const status = () => statusOf(node);
		const current = () => status() === "current";
		return selectable(item, TreeItem({
			item: item,
			"aria-current": () => item.getId() === s.active ? "step" : undefined,
			class: guides
		}, TreeItemLabel({
			class: () => cn("h-8 gap-1.5 bg-transparent font-medium not-in-data-[folder=true]:ps-2 [&>svg:first-child]:size-3.5", current() ? "[&>svg]:text-foreground" : "[&>svg]:text-ring")
		}, node.icon ? node.icon.cloneNode(true) : (item.isFolder() ? () => Badge({
			variant: status() === "upcoming" ? "warning-light" : "success-light",
			radius: "full"
		}, item.getIndexInParent() + 1) : () => StatusIcon({
			status: status()
		})), el("span", {
			class: () => cn("truncate", !current() && "text-muted-foreground")
		}, node.name), node.count !== undefined && Badge({
			variant: "outline"
		}, node.count), node.severity && Badge({
			variant: severities[node.severity],
			class: "ms-auto"
		}, node.severity), node.icon && when(current, () => Badge({
			variant: "focus-light",
			class: "ms-auto border-blue-500/15 bg-blue-500/10 text-blue-900 dark:border-blue-500/25 dark:bg-blue-500/15 dark:text-blue-400"
		}, "Review")))));
	};

	// Side by side from 32rem, which leaves 12rem beside the 18rem tree for the
	// text and the Previous and Next row.
	return el("div", {
		class: "@container w-full"
	}, el("div", {
		class: "mx-auto flex max-w-72 flex-col gap-6 @lg:max-w-none @lg:flex-row @lg:items-start"
	}, el("span", {
		id: labelId,
		class: "sr-only"
	}, nodes.root.name), Tree({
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
		class: "min-w-0 flex-1 px-2 @lg:px-0"
	}, el("div", {
		role: "status",
		class: "flex flex-col gap-1"
	}, when(() => s.allDone, () => [el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", checks.length, " checks done"), el("p", {
		class: "text-sm font-medium"
	}, "Review complete"), el("p", {
		class: "text-muted-foreground text-sm"
	}, nodes.root.name, " finished across every area")], () => [el("p", {
		class: "text-muted-foreground text-xs"
	}, "Check ", () => activeIndex() - step().first + 1, " of", " ", () => step().last - step().first + 1), el("p", {
		class: "text-sm font-medium"
	}, () => nodes[s.active].name), el("p", {
		class: "text-muted-foreground text-sm"
	}, () => step().name, " in ", () => nodes[step().parent].name)])), el("div", {
		class: "mt-3 flex justify-start gap-2"
	}, prevRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => activeIndex() === 0 && !s.allDone,
		onclick: () => s.allDone ? s.allDone = false : goTo(activeIndex() - 1)
	}, "Previous"), nextRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => s.allDone,
		onclick: () => activeIndex() === checks.length - 1 ? finish() : goTo(activeIndex() + 1)
	}, "Next")))));
}
