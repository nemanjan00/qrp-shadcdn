// Ported from ReUI's c-kanban-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";
import { Circle, CircleCheck, CircleDot } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const COLUMNS = {
	todo: {
		title: "To Do",
		icon: lucideIcon("circle", Circle, {
			class: "size-4"
		})
	},
	doing: {
		title: "In Progress",
		icon: lucideIcon("circle-dot", CircleDot, {
			class: "text-muted-foreground size-4"
		})
	},
	done: {
		title: "Done",
		icon: lucideIcon("circle-check", CircleCheck, {
			class: "size-4"
		})
	}
};
function TaskCard({
	task,
	asHandle,
	...props
}) {
	const content = Frame({
		variant: "ghost",
		spacing: "sm",
		class: "p-0"
	}, FramePanel({
		class: "p-3"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("span", {
		class: "text-sm font-medium"
	}, task.title), Badge({
		variant: task.labelVariant,
		size: "sm",
		class: "w-fit"
	}, task.label))));
	return KanbanItem({
		value: task.id,
		...props
	}, asHandle ? KanbanItemHandle(content) : content);
}
export default function Pattern() {
	const s = state({
		columns: {
			todo: [{
				id: "1",
				title: "Design landing page",
				label: "Design",
				labelVariant: "info-light"
			}, {
				id: "2",
				title: "Set up CI/CD pipeline",
				label: "DevOps",
				labelVariant: "warning-light"
			}, {
				id: "3",
				title: "Write unit tests",
				label: "Testing",
				labelVariant: "success-light"
			}],
			doing: [{
				id: "4",
				title: "Implement auth flow",
				label: "Backend",
				labelVariant: "primary-light"
			}, {
				id: "5",
				title: "Create component library",
				label: "Frontend",
				labelVariant: "destructive-light"
			}],
			done: [{
				id: "6",
				title: "Project kickoff",
				label: "Planning",
				labelVariant: "info-light"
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
	}, list(() => Object.keys(s.columns), columnId => columnId, columnId => {
		const tasks = () => s.columns[columnId];
		const col = COLUMNS[columnId] ?? {
			title: columnId,
			icon: null
		};
		return KanbanColumn({
			value: columnId
		}, Frame({
			spacing: "sm",
			class: "h-full"
		}, FrameHeader({
			class: "flex flex-row items-center gap-2"
		}, col.icon, FrameTitle(col.title), Badge({
			variant: "outline",
			size: "sm",
			class: "ml-auto"
		}, () => tasks().length)), KanbanColumnContent({
			value: columnId,
			class: "flex flex-col gap-2 p-0.5"
		}, list(tasks, task => task.id, task => TaskCard({
			task: task,
			asHandle: true
		})))));
	})), KanbanOverlay({
		class: "bg-muted/10 rounded-md border-2 border-dashed"
	}));
}
