/**
 * @block how-it-works-02
 * @title Interactive walkthrough
 * @description A stepper on the left drives a preview panel on the right: each step shows its own explanation and a code snippet.
 * @categories how-it-works, marketing, onboarding
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";

const STEPS = [
	{ title: "Describe your data", text: "Rows are plain objects. Keep them in qrp state and every view stays in sync.", code: "const s = state({ rows: [] });" },
	{ title: "Render a block", text: "Blocks are functions. Call one, get a DOM node, put it anywhere.", code: "mount(root, () => Dashboard({ rows: () => s.rows }));" },
	{ title: "Update in place", text: "Assign new data and only the cells that changed are touched.", code: "s.rows = await fetchRows();" }
];

export default function HowItWorks02() {
	const s = state({ step: 0 });
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-8 px-4 py-16 md:grid-cols-2" },
		el("div", { class: "flex flex-col gap-4" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "How it fits together"),
			el("ol", { class: "flex flex-col gap-2" }, STEPS.map((step, index) => el("li", {},
				el("button", {
					type: "button",
					class: () => `flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors ${s.step === index ? "border-primary bg-muted/50" : "hover:bg-muted/30"}`,
					"aria-current": () => (s.step === index ? "step" : null),
					onclick: () => {
						s.step = index;
					}
				},
				el("span", { class: () => `flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${s.step === index ? "bg-primary text-primary-foreground" : "bg-muted"}` }, String(index + 1)),
				el("span", { class: "flex flex-col gap-1" },
					el("span", { class: "font-medium" }, step.title),
					el("span", { class: "text-sm text-muted-foreground" }, step.text))))))),
		Card({ class: "self-start" },
			CardContent({ class: "flex flex-col gap-4" },
				when(() => s.step + 1, (position) => el("div", { class: "flex flex-col gap-4" },
					el("p", { class: "text-sm text-muted-foreground" }, `Step ${position} of ${STEPS.length}`),
					el("pre", { class: "overflow-x-auto rounded-md bg-muted p-4 text-sm" }, el("code", {}, STEPS[position - 1].code)))),
				el("div", { class: "flex justify-between" },
					Button({ variant: "outline", size: "sm", disabled: () => s.step === 0, onclick: () => {
						s.step -= 1;
					} }, "Back"),
					Button({ size: "sm", disabled: () => s.step === STEPS.length - 1, onclick: () => {
						s.step += 1;
					} }, "Next")))));
}
