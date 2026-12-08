// Ported from ReUI's c-kanban-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Progress } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";
function TaskCard({
	task,
	asHandle,
	...props
}) {
	const content = Frame({
		variant: "ghost",
		spacing: "xs",
		class: "p-0"
	}, FramePanel({
		class: "space-y-3 p-3"
	}, el("p", {
		class: "text-sm font-medium"
	}, task.title), Progress({
		value: task.progress,
		class: "h-1"
	}), el("div", {
		class: "flex items-center justify-between"
	}, el("div", {
		class: "flex items-center gap-1.5"
	}, Avatar({
		class: "size-5"
	}, AvatarImage({
		src: task.assigneeAvatar,
		alt: task.assignee
	}), AvatarFallback({
		class: "text-[9px]"
	}, task.assignee.charAt(0))), el("span", {
		class: "text-muted-foreground text-xs"
	}, task.assignee)), el("span", {
		class: "text-muted-foreground text-xs"
	}, task.progress, "%"))));
	return KanbanItem({
		value: task.id,
		...props
	}, asHandle ? KanbanItemHandle(content) : content);
}
export default function Pattern() {
	const s = state({
		columns: {
			planning: [{
				id: "1",
				title: "Research competitors",
				assignee: "Alex J.",
				assigneeAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
				progress: 20
			}],
			active: [{
				id: "2",
				title: "Build dashboard",
				assignee: "Sarah C.",
				assigneeAvatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
				progress: 65
			}, {
				id: "3",
				title: "API integration",
				assignee: "David K.",
				assigneeAvatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
				progress: 40
			}],
			completed: [{
				id: "4",
				title: "Setup repository",
				assignee: "Emma W.",
				assigneeAvatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
				progress: 100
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
	}, list(() => Object.keys(s.columns), columnId => columnId, columnId => KanbanColumn({
		value: columnId
	}, Frame({
		stacked: true,
		spacing: "sm",
		class: "h-full"
	}, FrameHeader(el("div", {
		class: "flex items-center justify-between"
	}, FrameTitle({
		class: "capitalize"
	}, columnId), Badge({
		variant: "outline",
		size: "sm"
	}, () => s.columns[columnId].length)), FrameDescription(columnId === "planning" && "Tasks being scoped", columnId === "active" && "Currently in development", columnId === "completed" && "Finished and deployed")), KanbanColumnContent({
		value: columnId,
		class: "flex flex-col gap-2 p-0.5"
	}, list(() => s.columns[columnId], task => task.id, task => TaskCard({
		task: task,
		asHandle: true
	}))))))), KanbanOverlay({
		class: "bg-muted/10 rounded-md border-2 border-dashed"
	}));
}
