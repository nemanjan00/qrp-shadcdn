// Ported from ReUI's c-kanban-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Progress, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";
import { ArrowUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const COLUMNS = {
	planned: {
		title: "Planned",
		color: "bg-blue-500"
	},
	building: {
		title: "Building",
		color: "bg-yellow-500"
	},
	shipped: {
		title: "Shipped",
		color: "bg-green-500"
	}
};
function FeatureCard({
	feature,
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
		class: "flex flex-col gap-2.5"
	}, el("span", {
		class: "text-sm font-medium"
	}, feature.title), el("p", {
		class: "text-muted-foreground line-clamp-2 text-xs"
	}, feature.description), Progress({
		value: feature.progress,
		class: "h-1.5"
	}), el("div", {
		class: "flex items-center justify-between"
	}, el("span", {
		class: "text-muted-foreground text-[10px] tabular-nums"
	}, feature.progress, "% complete"), el("div", {
		class: "flex items-center gap-1"
	}, lucideIcon("arrow-up", ArrowUp, {
		class: "text-muted-foreground size-3"
	}), el("span", {
		class: "text-muted-foreground text-xs tabular-nums"
	}, feature.votes))))));
	return KanbanItem({
		value: feature.id,
		...props
	}, asHandle ? KanbanItemHandle(content) : content);
}
export default function Pattern() {
	const s = state({
		columns: {
			planned: [{
				id: "f1",
				title: "AI-powered search",
				description: "Natural language search across all content",
				progress: 0,
				votes: 142
			}, {
				id: "f2",
				title: "Custom webhooks",
				description: "User-configurable webhook endpoints",
				progress: 0,
				votes: 98
			}],
			building: [{
				id: "f3",
				title: "Real-time collaboration",
				description: "Multi-user editing with presence indicators",
				progress: 65,
				votes: 234
			}, {
				id: "f4",
				title: "API v2 migration",
				description: "RESTful API with OpenAPI 3.0 spec",
				progress: 40,
				votes: 176
			}],
			shipped: [{
				id: "f6",
				title: "Dark mode",
				description: "System-aware theme with manual override",
				progress: 100,
				votes: 456
			}, {
				id: "f7",
				title: "Export to CSV",
				description: "Bulk data export with custom fields",
				progress: 100,
				votes: 189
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
		class: "grid grid-cols-3"
	}, list(() => Object.keys(s.columns), colId => colId, colId => {
		const features = () => s.columns[colId];
		const col = COLUMNS[colId];
		return KanbanColumn({
			value: colId
		}, Frame({
			spacing: "sm",
			class: "h-full"
		}, FrameHeader({
			class: "flex flex-row items-center gap-2"
		}, el("div", {
			class: cn("size-2 rounded-full", col.color)
		}), FrameTitle({
			class: "capitalize"
		}, col.title), Badge({
			variant: "outline",
			size: "sm",
			class: "ml-auto"
		}, () => features().length)), KanbanColumnContent({
			value: colId,
			class: "flex flex-col gap-2 p-0.5"
		}, list(features, feature => feature.id, feature => FeatureCard({
			feature: feature,
			asHandle: true
		})))));
	})), KanbanOverlay({
		class: "bg-muted/10 rounded-md border-2 border-dashed"
	}));
}
