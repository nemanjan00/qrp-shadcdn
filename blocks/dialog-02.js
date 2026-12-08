/**
 * @block dialog-02
 * @title Type-to-confirm delete
 * @description A destructive confirmation that lists what will be removed and only enables the delete button once the project name is typed.
 * @categories dialog, settings, danger-zone
 */
import { el, state } from "@nemanjan00/qrp";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger, Button, Input, Label } from "@nemanjan00/qrp-shadcdn";
import { TriangleAlert } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ TriangleAlert });
const PROJECT = "billing-console";

export default function Dialog02() {
	const s = state({ open: false, typed: "", deleted: false });
	return el("div", { class: "flex items-center gap-3 px-4 py-8" },
		AlertDialog({ open: [s, "open"], onOpenChange: (open) => {
			if (!open) {
				s.typed = "";
			}
		} },
		AlertDialogTrigger(Button({ variant: "destructive", disabled: () => s.deleted }, "Delete project")),
		AlertDialogContent(
			AlertDialogHeader(
				el("div", { class: "flex items-center gap-2 text-destructive" }, I.TriangleAlert({ class: "size-5" }), AlertDialogTitle("Delete this project?")),
				AlertDialogDescription("This permanently removes 14 dashboards, 3 API keys and 9 months of history.")),
			el("div", { class: "flex flex-col gap-2" },
				Label({ for: "dialog-02-confirm", class: "font-normal" }, "Type ", el("code", { class: "font-mono font-semibold" }, PROJECT), " to confirm"),
				Input({ id: "dialog-02-confirm", autocomplete: "off", bind: [s, "typed"] })),
			AlertDialogFooter(
				AlertDialogCancel("Cancel"),
				Button({ variant: "destructive", disabled: () => s.typed !== PROJECT, onclick: () => {
					s.deleted = true;
					s.open = false;
				} }, "Delete forever")))),
		el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (s.deleted ? `${PROJECT} was deleted.` : "")));
}
