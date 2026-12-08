/**
 * @block solution-crm-01
 * @title Deal detail
 * @description A CRM deal page: deal header with value, stage stepper, contact card, next-step tasks with checkboxes and a notes timeline.
 * @categories solution-crm, crm, sales
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Label } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";

const STAGES = ["Qualified", "Demo", "Proposal", "Negotiation", "Won"];
const TASKS = [["t1", "Send security questionnaire"], ["t2", "Schedule pricing call"], ["t3", "Draft order form"]];
const NOTES = [["Jan 14", "Champion confirmed budget for Q1."], ["Jan 9", "Demo went well; legal wants SOC 2 report."]];

export default function SolutionCrm01() {
	const s = state({ stage: 3, done: ["t1"] });
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex flex-wrap items-center justify-between gap-3" },
			el("div", { class: "flex flex-col gap-1" },
				el("h1", { class: "text-2xl font-semibold" }, "Morrow & Pike — annual"),
				el("p", { class: "text-sm text-muted-foreground" }, "$61,000 · close date Feb 28")),
			el("div", { class: "flex gap-2" }, Button({ variant: "outline" }, "Mark lost"), Button("Log activity"))),
		Card(CardContent({ class: "overflow-x-auto" }, Stepper({ value: [s, "stage"], class: "min-w-[520px]" },
			StepperNav(STAGES.map((stage, index) => StepperItem({ step: index + 1, class: "relative flex-1" },
				StepperTrigger({ class: "flex flex-col items-center gap-2" }, StepperIndicator(String(index + 1)), StepperTitle(stage)),
				index < STAGES.length - 1 ? StepperSeparator({ class: "absolute top-3 left-[calc(50%+1rem)] right-[calc(-50%+1rem)] group-data-[state=completed]/step:bg-primary" }) : null)))))),
		el("div", { class: "grid gap-4 md:grid-cols-3" },
			Card(
				CardHeader(CardTitle({ class: "text-base" }, "Contact")),
				CardContent({ class: "flex items-center gap-3" },
					Avatar(AvatarFallback("EB")),
					el("div", { class: "flex flex-col text-sm" }, el("span", { class: "font-medium" }, "Elise Brandt"), el("span", { class: "text-muted-foreground" }, "Head of Operations")),
					Badge({ variant: "secondary", class: "ml-auto" }, "Champion"))),
			Card(
				CardHeader(CardTitle({ class: "text-base" }, "Next steps")),
				CardContent({ class: "flex flex-col gap-2" }, TASKS.map(([id, text]) => el("div", { class: "flex items-center gap-2" },
					Checkbox({ id: `crm-01-${id}`, checked: () => s.done.includes(id), onCheckedChange: (on) => {
						s.done = on === true ? s.done.concat([id]) : s.done.filter((value) => value !== id);
					} }),
					Label({ for: `crm-01-${id}`, class: () => `font-normal ${s.done.includes(id) ? "text-muted-foreground line-through" : ""}` }, text))))),
			Card(
				CardHeader(CardTitle({ class: "text-base" }, "Notes")),
				CardContent(el("ul", { class: "flex flex-col gap-3 text-sm" }, NOTES.map(([date, text]) => el("li", { class: "flex flex-col" },
					el("span", { class: "text-xs text-muted-foreground" }, date), text)))))));
}
