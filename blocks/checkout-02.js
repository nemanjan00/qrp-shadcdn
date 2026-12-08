/**
 * @block checkout-02
 * @title Stepped checkout
 * @description A three-step checkout (details, shipping, review) driven by a stepper, with back/continue navigation and a review summary of the entered data.
 * @categories checkout, ecommerce, wizard
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardFooter, Field, FieldGroup, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";

const STEPS = ["Details", "Shipping", "Review"];

export default function Checkout02() {
	const s = state({ step: 1, name: "", email: "", address: "", city: "" });
	const input = (id, label, key, type = "text") => Field(FieldLabel({ for: id }, label), Input({ id, type, bind: [s, key] }));
	const panels = {
		1: () => FieldGroup(input("checkout-02-name", "Full name", "name"), input("checkout-02-email", "Email", "email", "email")),
		2: () => FieldGroup(input("checkout-02-address", "Street address", "address"), input("checkout-02-city", "City", "city")),
		3: () => el("dl", { class: "grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm" },
			[["Name", "name"], ["Email", "email"], ["Address", "address"], ["City", "city"]].flatMap(([label, key]) => [
				el("dt", { class: "text-muted-foreground" }, label),
				el("dd", { class: "font-medium" }, s[key] || "—")
			]))
	};
	return el("section", { class: "mx-auto w-full max-w-xl px-4 py-12" },
		Card(
			CardContent({ class: "flex flex-col gap-8" },
				Stepper({ value: [s, "step"], class: "w-full" },
					StepperNav(STEPS.map((title, index) => StepperItem({ step: index + 1, class: "relative flex-1" },
						StepperTrigger({ class: "flex flex-col items-center gap-2" }, StepperIndicator(String(index + 1)), StepperTitle(title)),
						index < STEPS.length - 1 ? StepperSeparator({ class: "absolute top-3 left-[calc(50%+1rem)] right-[calc(-50%+1rem)] group-data-[state=completed]/step:bg-primary" }) : null)))),
				when(() => s.step, (step) => panels[step]())),
			CardFooter({ class: "justify-between" },
				Button({ variant: "outline", disabled: () => s.step === 1, onclick: () => {
					s.step -= 1;
				} }, "Back"),
				Button({ onclick: () => {
					s.step = Math.min(STEPS.length, s.step + 1);
				} }, () => (s.step === STEPS.length ? "Place order" : "Continue")))));
}
