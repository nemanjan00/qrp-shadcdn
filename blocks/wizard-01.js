/**
 * @block wizard-01
 * @title Project setup wizard
 * @description A vertical-stepper wizard (name, template, visibility) with per-step validation, step descriptions and a final summary.
 * @categories wizard, onboarding, form
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Field, FieldLabel, Input, Label, RadioGroup, RadioGroupItem } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";

const STEPS = [
	{ title: "Name", description: "What should we call it?" },
	{ title: "Template", description: "Start blank or from a layout." },
	{ title: "Visibility", description: "Who can see it." },
	{ title: "Review", description: "Check and create." }
];
const TEMPLATES = [["blank", "Blank"], ["sales", "Sales overview"], ["product", "Product analytics"]];
const VISIBILITY = [["private", "Only me"], ["team", "My team"], ["public", "Anyone with the link"]];

export default function Wizard01() {
	const s = state({ step: 1, name: "", template: "blank", visibility: "team", created: false });
	const valid = () => s.step !== 1 || s.name.trim().length >= 3;
	const radios = (key, options) => RadioGroup({ value: [s, key] }, options.map(([value, label]) => el("div", { class: "flex items-center gap-2" },
		RadioGroupItem({ value, id: `wizard-01-${key}-${value}` }), Label({ for: `wizard-01-${key}-${value}`, class: "font-normal" }, label))));
	const panels = {
		1: () => Field(FieldLabel({ for: "wizard-01-name" }, "Project name"), Input({ id: "wizard-01-name", placeholder: "At least 3 characters", bind: [s, "name"] })),
		2: () => radios("template", TEMPLATES),
		3: () => radios("visibility", VISIBILITY),
		4: () => el("dl", { class: "grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm" },
			el("dt", { class: "text-muted-foreground" }, "Name"), el("dd", {}, s.name),
			el("dt", { class: "text-muted-foreground" }, "Template"), el("dd", {}, TEMPLATES.find(([value]) => value === s.template)[1]),
			el("dt", { class: "text-muted-foreground" }, "Visibility"), el("dd", {}, VISIBILITY.find(([value]) => value === s.visibility)[1]))
	};
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-3xl" }, CardContent({ class: "grid gap-8 md:grid-cols-[220px_1fr]" },
			Stepper({ value: [s, "step"], orientation: "vertical" },
				StepperNav(STEPS.map((step, index) => StepperItem({ step: index + 1, class: "relative items-start not-last:flex-1" },
					StepperTrigger({ class: "items-start gap-3 pb-6 last:pb-0" },
						StepperIndicator(String(index + 1)),
						el("div", { class: "flex flex-col gap-0.5 text-left" }, StepperTitle(step.title), StepperDescription({ class: "hidden md:block" }, step.description))),
					index < STEPS.length - 1 ? StepperSeparator({ class: "absolute inset-y-0 top-7 left-3 -order-1 m-0 -translate-x-1/2 group-data-[orientation=vertical]/stepper-nav:h-[calc(100%-2rem)]" }) : null)))),
			el("div", { class: "flex flex-col gap-6" },
				when(() => (s.created ? 0 : s.step), (step) => panels[step](), () => el("p", { class: "text-sm" }, () => `“${s.name}” is ready.`)),
				el("div", { class: "mt-auto flex justify-between" },
					Button({ variant: "outline", disabled: () => s.step === 1 || s.created, onclick: () => {
						s.step -= 1;
					} }, "Back"),
					Button({ disabled: () => !valid() || s.created, onclick: () => {
						if (s.step === STEPS.length) {
							s.created = true;
						} else {
							s.step += 1;
						}
					} }, () => (s.step === STEPS.length ? "Create project" : "Continue")))))));
}
