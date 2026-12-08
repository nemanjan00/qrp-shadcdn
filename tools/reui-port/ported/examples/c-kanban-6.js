// Ported from ReUI's c-kanban-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { toast } from "@nemanjan00/qrp-shadcdn";
import { Button, Card, CardContent, CardHeader } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanColumnHandle, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";
import { GripVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const COLUMN_TITLES = {
	todo: "To Do",
	inProgress: "In Progress",
	done: "Done"
};

// Simulated backend. In a real app this would be a tRPC mutation or a fetch
// to your API. It rejects roughly one in four calls so the optimistic
// rollback path is easy to see.
function persistBoard() {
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
function TaskCard({
	task,
	asHandle,
	isOverlay,
	...props
}) {
	const cardContent = Card(CardContent({
		class: "flex items-center justify-between gap-2"
	}, el("span", {
		class: "line-clamp-1 text-sm font-medium"
	}, task.title), Badge({
		variant: task.priority === "high" ? "destructive-light" : task.priority === "medium" ? "primary-light" : "warning-light",
		class: "pointer-events-none h-5 shrink-0 rounded-sm px-1.5 text-xs capitalize"
	}, task.priority)));
	return KanbanItem({
		value: task.id,
		...props
	}, asHandle && !isOverlay ? KanbanItemHandle(cardContent) : cardContent);
}
// `tasks` is the column's items, or a thunk of them.
const readTasks = tasks => typeof tasks === "function" ? tasks() : tasks;
function TaskColumn({
	value,
	tasks,
	isOverlay,
	...props
}) {
	return KanbanColumn({
		value: value,
		...props
	}, Card({
		class: "mb-2.5"
	}, CardHeader({
		class: "flex items-center justify-between"
	}, el("div", {
		class: "flex items-center gap-2.5"
	}, el("span", {
		class: "text-sm font-semibold"
	}, COLUMN_TITLES[value]), Badge({
		variant: "outline"
	}, () => readTasks(tasks).length)), KanbanColumnHandle({
		render: props => Button({
			...props,
			size: "icon-xs",
			variant: "ghost"
		}, lucideIcon("grip-vertical", GripVertical, {}))
	})), CardContent(KanbanColumnContent({
		value: value,
		class: "flex flex-col gap-2.5"
	}, list(() => readTasks(tasks), task => task.id, task => TaskCard({
		task: task,
		asHandle: !isOverlay,
		isOverlay: isOverlay
	}))))));
}
export default function Pattern() {
	const s = state({
		columns: {
			todo: [{
				id: "1",
				title: "Add authentication",
				priority: "high"
			}, {
				id: "2",
				title: "Create API endpoints",
				priority: "medium"
			}, {
				id: "3",
				title: "Write documentation",
				priority: "low"
			}],
			inProgress: [{
				id: "4",
				title: "Design system updates",
				priority: "high"
			}, {
				id: "5",
				title: "Implement dark mode",
				priority: "medium"
			}],
			done: [{
				id: "6",
				title: "Setup project",
				priority: "low"
			}]
		}
	});

	// Fires once per completed drag, never during the hover preview. The first
	// argument is the final board (already shown, because onValueChange applied
	// it live), so we only need meta.previousValue to roll back on failure.
	const handleValueCommit = (_next, meta) => {
		const previous = meta.previousValue;
		const label = meta.kind === "column" ? `Reordered "${COLUMN_TITLES[meta.activeContainer] ?? meta.activeContainer}"` : `Moved to "${COLUMN_TITLES[meta.overContainer] ?? meta.overContainer}"`;
		toast.promise(persistBoard(), {
			loading: "Saving board...",
			success: () => label,
			error: () => {
				// Roll back to the pre-drag arrangement. In production prefer a
				// refetch here so a newer drag is not clobbered by this snapshot.
				s.columns = previous;
				return "Could not save. Board restored.";
			}
		});
	};
	return Kanban({
		value: () => s.columns,
		onValueChange: value => {
			s.columns = value;
		},
		getItemValue: item => item.id,
		onValueCommit: handleValueCommit
	}, KanbanBoard({
		class: "grid auto-rows-fr grid-cols-3"
	}, list(() => Object.keys(s.columns), columnValue => columnValue, columnValue => TaskColumn({
		value: columnValue,
		tasks: () => s.columns[columnValue]
	}))), KanbanOverlay({
		class: "bg-muted/10 rounded-md border-2 border-dashed"
	}));
}
