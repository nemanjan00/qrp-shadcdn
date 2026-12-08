/**
 * @block kanban-board-01
 * @title Sprint board
 * @description A drag-and-drop sprint board on ReUI's Kanban: three columns with counts, cards with labels, assignee initials and points, plus a quick-add per column.
 * @categories kanban-board, productivity, project-management
 */
import { el, list, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay } from "@nemanjan00/qrp-shadcdn/reui/kanban";
import { Plus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plus });
const TITLES = { todo: "To do", doing: "In progress", done: "Done" };

const TaskCard = (task) => KanbanItem({ value: task.id }, KanbanItemHandle(Card({ class: "gap-2 py-3" }, CardContent({ class: "flex flex-col gap-2 px-3" },
	el("span", { class: "text-sm font-medium" }, task.title),
	el("div", { class: "flex items-center justify-between" },
		Badge({ variant: "outline", class: "text-xs" }, task.label),
		el("div", { class: "flex items-center gap-2 text-xs text-muted-foreground" },
			el("span", { class: "tabular-nums" }, `${task.points} pt`),
			Avatar({ class: "size-5" }, AvatarFallback({ class: "text-[10px]" }, task.who))))))));

export default function KanbanBoard01() {
	const s = state({ columns: {
		todo: [{ id: "k1", title: "Billing export", label: "Backend", points: 3, who: "NL" }, { id: "k2", title: "Empty states copy", label: "Design", points: 1, who: "SO" }],
		doing: [{ id: "k3", title: "Keyboard nav in tables", label: "Frontend", points: 5, who: "IC" }],
		done: [{ id: "k4", title: "Upgrade charts", label: "Frontend", points: 2, who: "NL" }]
	}, next: 5 });
	const add = (column) => {
		const id = `k${s.next}`;
		s.next += 1;
		s.columns = { ...s.columns, [column]: s.columns[column].concat([{ id, title: "New task", label: "Triage", points: 1, who: "ME" }]) };
	};
	return el("div", { class: "w-full overflow-x-auto p-4" },
		Kanban({ value: () => s.columns, onValueChange: (value) => {
			s.columns = value;
		}, getItemValue: (item) => item.id },
		KanbanBoard({ class: "grid min-w-[720px] auto-rows-fr grid-cols-3 gap-4" },
			list(() => Object.keys(s.columns), (column) => column, (column) => KanbanColumn({ value: column, class: "flex flex-col gap-2 rounded-lg bg-muted/50 p-3" },
				el("div", { class: "flex items-center justify-between" },
					el("span", { class: "flex items-center gap-2 text-sm font-semibold" }, TITLES[column], Badge({ variant: "secondary" }, () => String(s.columns[column].length))),
					Button({ variant: "ghost", size: "icon-xs", "aria-label": `Add to ${TITLES[column]}`, onclick: () => add(column) }, I.Plus())),
				KanbanColumnContent({ value: column, class: "flex min-h-24 flex-col gap-2" },
					list(() => s.columns[column], (task) => task.id, TaskCard))))),
		KanbanOverlay({ class: "rounded-md border-2 border-dashed bg-muted/10" })));
}
