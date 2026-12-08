// Ported from ReUI's c-sortable-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { toast } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { GripVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultItems = [{
	id: "1",
	title: "Draft the release notes"
}, {
	id: "2",
	title: "Review open pull requests"
}, {
	id: "3",
	title: "Update the changelog"
}, {
	id: "4",
	title: "Cut the release tag"
}, {
	id: "5",
	title: "Announce on the blog"
}];

// Simulated backend. Swap for a tRPC mutation or fetch in your app. Rejects
// roughly one in four calls so the optimistic rollback is easy to see.
function persistOrder(_meta) {
	return new Promise((resolve, reject) => {
		setTimeout(() => {
			if (Math.random() < 0.25) {
				reject(new Error("Network error"));
			} else {
				resolve();
			}
		}, 700);
	});
}
export default function Pattern() {
	const s = state({
		items: defaultItems
	});

	// Sortable commits once, on drop. `onValueChange` has already applied the
	// new order optimistically; meta.previousValue is the order before the drag.
	const handleValueCommit = (next, meta) => {
		const previous = meta.previousValue;
		const moved = next[meta.overIndex];
		toast.promise(persistOrder(meta), {
			loading: "Saving order...",
			success: () => `Saved "${moved.title}" at position ${meta.overIndex + 1}`,
			error: () => {
				// Roll back to the pre-drag order. In production prefer a refetch here
				// so a newer drag is not clobbered by this snapshot.
				s.items = previous;
				return "Could not save the new order. Restored.";
			}
		});
	};
	return el("div", {
		class: "mx-auto w-full max-w-xl p-6"
	}, Sortable({
		value: () => s.items,
		onValueChange: value => {
			s.items = value;
		},
		onValueCommit: handleValueCommit,
		getItemValue: item => item.id,
		strategy: "vertical",
		class: "space-y-2"
	}, list(() => s.items, item => item.id, item => SortableItem({
		value: item.id
	}, el("div", {
		class: "bg-background border-border flex items-center gap-3 rounded-md border p-3"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "h-4 w-4"
	})), Badge({
		variant: "outline",
		class: "tabular-nums"
	}, () => s.items.findIndex(other => other.id === item.id) + 1), el("span", {
		class: "min-w-0 flex-1 truncate text-sm font-medium"
	}, item.title))))));
}
