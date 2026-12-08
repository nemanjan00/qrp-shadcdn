/**
 * @block kanban-board-02
 * @title Hiring pipeline
 * @description A recruiting pipeline board: stage columns with candidate cards (role, source, days in stage) that drag between stages, with a stage total header.
 * @categories kanban-board, hr, crm
 */
import { el, list, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Card } from "@nemanjan00/qrp-shadcdn";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";

const STAGES = { applied: "Applied", screen: "Phone screen", onsite: "On-site", offer: "Offer" };
const initials = (name) => name.split(" ").map((part) => part[0]).join("");

export default function KanbanBoard02() {
	const s = state({ columns: {
		applied: [{ id: "c1", name: "Lina Park", role: "Designer", source: "Referral", days: 2 }, { id: "c2", name: "Tom Reyes", role: "Engineer", source: "Inbound", days: 5 }],
		screen: [{ id: "c3", name: "Ada Obi", role: "Engineer", source: "LinkedIn", days: 1 }],
		onsite: [{ id: "c4", name: "Max Weber", role: "PM", source: "Referral", days: 3 }],
		offer: []
	} });
	return el("div", { class: "w-full overflow-x-auto p-4" },
		Kanban({ value: () => s.columns, onValueChange: (value) => {
			s.columns = value;
		}, getItemValue: (item) => item.id },
		KanbanBoard({ class: "grid min-w-[880px] grid-cols-4 gap-3" },
			list(() => Object.keys(s.columns), (stage) => stage, (stage) => KanbanColumn({ value: stage, class: "flex flex-col gap-2 rounded-lg border p-2" },
				el("div", { class: "flex items-center justify-between px-1 py-1 text-sm font-medium" }, STAGES[stage], el("span", { class: "text-muted-foreground tabular-nums" }, () => String(s.columns[stage].length))),
				KanbanColumnContent({ value: stage, class: "flex min-h-32 flex-col gap-2" },
					list(() => s.columns[stage], (person) => person.id, (person) => KanbanItem({ value: person.id }, KanbanItemHandle(Card({ class: "flex-row items-center gap-3 p-3" },
						Avatar({ size: "sm" }, AvatarFallback(initials(person.name))),
						el("div", { class: "flex min-w-0 flex-1 flex-col" },
							el("span", { class: "truncate text-sm font-medium" }, person.name),
							el("span", { class: "text-xs text-muted-foreground" }, `${person.role} · ${person.source}`)),
						Badge({ variant: person.days > 3 ? "destructive" : "secondary", class: "tabular-nums" }, `${person.days}d`))))))))),
		KanbanOverlay({ class: "rounded-md border-2 border-dashed bg-muted/10" })));
}
