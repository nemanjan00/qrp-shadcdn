/**
 * @block data-grid-grouping-02
 * @title Group-by switcher
 * @description A ticket list that regroups on the fly by status, priority or assignee, with sticky group headers and per-group counts.
 * @categories data-grid-grouping, data-grid, support
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Badge, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";

const TICKETS = [
	{ id: "T-301", title: "Cannot reset password", status: "Open", priority: "High", assignee: "Nora" },
	{ id: "T-302", title: "Invoice shows wrong VAT", status: "Pending", priority: "Medium", assignee: "Sam" },
	{ id: "T-303", title: "Export times out", status: "Open", priority: "High", assignee: "Ivy" },
	{ id: "T-304", title: "Typo on pricing page", status: "Solved", priority: "Low", assignee: "Sam" },
	{ id: "T-305", title: "SSO metadata URL", status: "Pending", priority: "Medium", assignee: "Nora" }
];
const KEYS = [["status", "Status"], ["priority", "Priority"], ["assignee", "Assignee"]];

export default function DataGridGrouping02() {
	const s = state({ by: "status" });
	const groups = (key) => Array.from(new Set(TICKETS.map((ticket) => ticket[key]))).sort().map((value) => ({ value, rows: TICKETS.filter((ticket) => ticket[key] === value) }));
	return el("section", { class: "mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex items-center gap-3" },
			Label({ for: "grouping-02-by" }, "Group by"),
			Select({ value: [s, "by"] },
				SelectTrigger({ id: "grouping-02-by", class: "w-40" }, SelectValue()),
				SelectContent(KEYS.map(([value, label]) => SelectItem({ value }, label))))),
		el("div", { class: "max-h-96 overflow-y-auto rounded-lg border" }, when(() => s.by, (key) => groups(key).map((group) => el("section", {},
			el("h3", { class: "sticky top-0 z-10 flex items-center gap-2 border-b bg-muted px-3 py-1.5 text-sm font-medium" }, group.value, Badge({ variant: "secondary" }, String(group.rows.length))),
			el("ul", { class: "divide-y" }, group.rows.map((ticket) => el("li", { class: "flex items-center gap-3 px-3 py-2 text-sm" },
				el("span", { class: "font-mono text-xs text-muted-foreground" }, ticket.id),
				el("span", { class: "flex-1 truncate" }, ticket.title),
				el("span", { class: "text-xs text-muted-foreground" }, KEYS.filter(([other]) => other !== key).map(([other]) => ticket[other]).join(" · "))))))))));
}
