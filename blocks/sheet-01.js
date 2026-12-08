/**
 * @block sheet-01
 * @title Record detail sheet
 * @description A table row opens a right-side sheet with the record's details, an editable status and notes, and save/close actions.
 * @categories sheet, crm, list
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Badge, Button, Field, FieldGroup, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Textarea } from "@nemanjan00/qrp-shadcdn";

const LEADS = [
	{ id: "l1", company: "Brightwave", contact: "Omar Haddad", value: "$24,000", status: "qualified" },
	{ id: "l2", company: "Kestrel Labs", contact: "Jia Wen", value: "$8,500", status: "new" },
	{ id: "l3", company: "Morrow & Pike", contact: "Elise Brandt", value: "$61,000", status: "proposal" }
];

export default function Sheet01() {
	const s = state({ open: false, current: null, statuses: Object.fromEntries(LEADS.map((lead) => [lead.id, lead.status])), notes: {} });
	const openLead = (lead) => {
		s.current = lead.id;
		s.open = true;
	};
	const lead = () => LEADS.find((entry) => entry.id === s.current);
	return el("section", { class: "mx-auto w-full max-w-4xl px-4 py-8" },
		el("div", { class: "overflow-x-auto rounded-lg border" }, Table(
			TableHeader(TableRow(TableHead("Company"), TableHead("Contact"), TableHead("Value"), TableHead("Status"))),
			TableBody(LEADS.map((entry) => TableRow({ class: "cursor-pointer", tabindex: "0", onclick: () => openLead(entry), onkeydown: (event) => {
				if (event.key === "Enter") {
					openLead(entry);
				}
			} },
			TableCell({ class: "font-medium" }, entry.company),
			TableCell(entry.contact),
			TableCell({ class: "tabular-nums" }, entry.value),
			TableCell(Badge({ variant: "secondary", class: "capitalize" }, () => s.statuses[entry.id]))))))),
		Sheet({ open: [s, "open"] },
			SheetContent({ side: "right", class: "w-full sm:max-w-md" },
				when(() => s.current, () => [
					SheetHeader(SheetTitle(lead().company), SheetDescription(`${lead().contact} · ${lead().value}`)),
					el("div", { class: "px-4" }, FieldGroup(
						Field(FieldLabel({ for: "sheet-01-status" }, "Status"), Select({ value: [s.statuses, s.current] },
							SelectTrigger({ id: "sheet-01-status", class: "w-full" }, SelectValue()),
							SelectContent(["new", "qualified", "proposal", "won", "lost"].map((value) => SelectItem({ value, class: "capitalize" }, value))))),
						Field(FieldLabel({ for: "sheet-01-notes" }, "Notes"), Textarea({ id: "sheet-01-notes", rows: 5, bind: [s.notes, s.current] })))),
					SheetFooter(SheetClose(Button("Done")))
				]))));
}
