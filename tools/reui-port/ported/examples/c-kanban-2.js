// Ported from ReUI's c-kanban-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardContent, CardHeader } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanColumnHandle, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";
import { GripVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const COLUMN_TITLES = {
	backlog: "Backlog",
	inProgress: "In Progress",
	done: "Done"
};
function TaskCard({
	task,
	asHandle,
	isOverlay,
	...props
}) {
	const cardContent = Card(CardContent({
		class: "flex flex-col gap-2.5"
	}, el("div", {
		class: "flex items-center justify-between gap-2"
	}, el("span", {
		class: "line-clamp-1 text-sm font-medium"
	}, task.title), Badge({
		variant: task.priority === "high" ? "destructive-outline" : task.priority === "medium" ? "primary-outline" : "warning-outline",
		class: "pointer-events-none h-5 shrink-0 rounded-sm px-1.5 text-[11px] capitalize"
	}, task.priority)), el("div", {
		class: "text-muted-foreground flex items-center justify-between text-xs"
	}, task.assignee && el("div", {
		class: "flex items-center gap-1"
	}, Avatar({
		class: "size-4"
	}, AvatarImage({
		src: task.assigneeAvatar
	}), AvatarFallback(task.assignee.charAt(0))), el("span", {
		class: "line-clamp-1"
	}, task.assignee)), task.dueDate && el("time", {
		class: "text-[10px] whitespace-nowrap tabular-nums"
	}, task.dueDate))));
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
		class: "flex flex-col gap-2.5 p-0.5"
	}, list(() => readTasks(tasks), task => task.id, task => TaskCard({
		task: task,
		asHandle: !isOverlay
	}))))));
}
export default function Pattern() {
	const s = state({
		columns: {
			backlog: [{
				id: "1",
				title: "Add authentication",
				priority: "high",
				assignee: "Alex Johnson",
				assigneeAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
				dueDate: "Jan 10, 2025"
			}, {
				id: "2",
				title: "Create API endpoints",
				priority: "medium",
				assignee: "Sarah Chen",
				assigneeAvatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
				dueDate: "Jan 15, 2025"
			}, {
				id: "3",
				title: "Write documentation",
				priority: "low",
				assignee: "Michael Rodriguez",
				assigneeAvatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
				dueDate: "Jan 20, 2025"
			}],
			inProgress: [{
				id: "4",
				title: "Design system updates",
				priority: "high",
				assignee: "Emma Wilson",
				assigneeAvatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
				dueDate: "Aug 25, 2025"
			}, {
				id: "5",
				title: "Implement dark mode",
				priority: "medium",
				assignee: "David Kim",
				assigneeAvatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
				dueDate: "Aug 25, 2025"
			}],
			done: [{
				id: "7",
				title: "Setup project",
				priority: "high",
				assignee: "Aron Thompson",
				assigneeAvatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
				dueDate: "Sep 25, 2025"
			}, {
				id: "8",
				title: "Initial commit",
				priority: "low",
				assignee: "James Brown",
				assigneeAvatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80",
				dueDate: "Sep 20, 2025"
			}]
		}
	});
	return Kanban({
		value: () => s.columns,
		onValueChange: value => {
			s.columns = value;
		},
		getItemValue: item => item.id
	}, KanbanBoard({
		class: "grid auto-rows-fr grid-cols-3"
	}, list(() => Object.keys(s.columns), columnValue => columnValue, columnValue => TaskColumn({
		value: columnValue,
		tasks: () => s.columns[columnValue]
	}))), KanbanOverlay(({
		value,
		variant
	}) => {
		if (variant === "column") {
			const tasks = s.columns[value] ?? [];
			return TaskColumn({
				value: String(value),
				tasks: tasks,
				isOverlay: true
			});
		}
		const task = Object.values(s.columns).flat().find(task => task.id === value);
		if (!task) return null;
		return TaskCard({
			task: task,
			isOverlay: true
		});
	}));
}
