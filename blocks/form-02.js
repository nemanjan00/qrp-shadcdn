/**
 * @block form-02
 * @title Feedback survey
 * @description A short survey: 0–10 score as a segmented scale, multi-select reasons, free-text comment and a thank-you state.
 * @categories form, survey, feedback
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldLabel, FieldLegend, FieldSet, Textarea, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const REASONS = ["Speed", "Design", "Docs", "Support", "Price"];

export default function Form02() {
	const s = state({ score: "", reasons: [], comment: "", sent: false });
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-xl" },
			CardHeader(CardTitle("How likely are you to recommend us?"), CardDescription("Two questions, thirty seconds.")),
			when(() => s.sent,
				() => CardContent(el("p", { class: "text-sm" }, "Thank you — every answer is read by the product team.")),
				() => [
					CardContent({ class: "flex flex-col gap-6" },
						FieldSet(
							FieldLegend({ class: "sr-only" }, "Score from 0 to 10"),
							ToggleGroup({ type: "single", variant: "outline", value: [s, "score"], class: "grid w-full grid-cols-6 sm:grid-cols-11", "aria-label": "Score" },
								Array.from({ length: 11 }, (_, index) => ToggleGroupItem({ value: String(index), class: "tabular-nums" }, String(index)))),
							el("div", { class: "flex justify-between text-xs text-muted-foreground" }, el("span", {}, "Not likely"), el("span", {}, "Very likely"))),
						FieldSet(
							FieldLegend({ variant: "label" }, "What matters most to you?"),
							ToggleGroup({ type: "multiple", variant: "outline", size: "sm", value: [s, "reasons"], class: "flex-wrap justify-start" },
								REASONS.map((reason) => ToggleGroupItem({ value: reason }, reason)))),
						Field(FieldLabel({ for: "form-02-comment" }, "Anything else?"), Textarea({ id: "form-02-comment", rows: 3, bind: [s, "comment"] }))),
					CardFooter({ class: "justify-end" }, Button({ disabled: () => s.score === "", onclick: () => {
						s.sent = true;
					} }, "Send feedback"))
				])));
}
