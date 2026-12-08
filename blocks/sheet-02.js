/**
 * @block sheet-02
 * @title Quick create sheet
 * @description A bottom sheet on mobile (side sheet on desktop) for creating a task with title, assignee, due date and priority toggle.
 * @categories sheet, form, productivity
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Field, FieldGroup, FieldLabel, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, ToggleGroup, ToggleGroupItem, useIsMobile } from "@nemanjan00/qrp-shadcdn";
import { Plus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plus });

export default function Sheet02() {
	const s = state({ open: false, title: "", assignee: "me", due: "", priority: "normal", created: 0 });
	const mobile = useIsMobile();
	const create = (event) => {
		event.preventDefault();
		if (s.title.trim()) {
			s.created += 1;
			s.title = "";
			s.open = false;
		}
	};
	return el("div", { class: "flex items-center justify-between gap-2 px-4 py-6" },
		el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => `${s.created} tasks created`),
		Sheet({ open: [s, "open"] },
			SheetTrigger(Button(I.Plus(), "New task")),
			SheetContent({ side: mobile() ? "bottom" : "right", class: "sm:max-w-md" },
				el("form", { class: "flex h-full flex-col", onsubmit: create },
					SheetHeader(SheetTitle("New task"), SheetDescription("Add it now, refine it later.")),
					el("div", { class: "flex-1 px-4" }, FieldGroup(
						Field(FieldLabel({ for: "sheet-02-title" }, "Title"), Input({ id: "sheet-02-title", required: true, bind: [s, "title"] })),
						Field(FieldLabel({ for: "sheet-02-assignee" }, "Assignee"), Select({ value: [s, "assignee"] },
							SelectTrigger({ id: "sheet-02-assignee", class: "w-full" }, SelectValue()),
							SelectContent(SelectItem({ value: "me" }, "Me"), SelectItem({ value: "nora" }, "Nora Lee"), SelectItem({ value: "sam" }, "Sam Ortiz")))),
						Field(FieldLabel({ for: "sheet-02-due" }, "Due"), Input({ id: "sheet-02-due", type: "date", bind: [s, "due"] })),
						Field(FieldLabel("Priority"), ToggleGroup({ type: "single", variant: "outline", value: [s, "priority"], "aria-label": "Priority" },
							ToggleGroupItem({ value: "low" }, "Low"), ToggleGroupItem({ value: "normal" }, "Normal"), ToggleGroupItem({ value: "high" }, "High"))))),
					SheetFooter(Button({ type: "submit" }, "Create task"))))));
}
