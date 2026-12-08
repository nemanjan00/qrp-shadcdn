/**
 * @block solution-agents-02
 * @title Agent configuration
 * @description Configure one agent: instructions textarea, tool permissions as checkboxes, an autonomy level slider with labels and a test-run panel.
 * @categories solution-agents, ai, settings
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Field, FieldDescription, FieldLabel, Label, Slider, Textarea } from "@nemanjan00/qrp-shadcdn";

const TOOLS = [["mail", "Read and draft email"], ["crm", "Update CRM records"], ["calendar", "Create calendar events"], ["payments", "Issue refunds"]];
const LEVELS = ["Suggest only", "Act with approval", "Act, then report", "Fully autonomous"];

export default function SolutionAgents02() {
	const s = state({ prompt: "You triage support email. Be brief and polite. Escalate anything about billing.", tools: ["mail", "crm"], level: 1, output: "" });
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[3fr_2fr]" },
		Card(
			CardHeader(CardTitle("Inbox triage"), CardDescription("What the agent does and what it may touch.")),
			CardContent({ class: "flex flex-col gap-6" },
				Field(FieldLabel({ for: "agents-02-prompt" }, "Instructions"), Textarea({ id: "agents-02-prompt", rows: 4, bind: [s, "prompt"] })),
				el("fieldset", { class: "flex flex-col gap-3" },
					el("legend", { class: "mb-2 text-sm font-medium" }, "Tools"),
					TOOLS.map(([id, label]) => el("div", { class: "flex items-center gap-2" },
						Checkbox({ id: `agents-02-${id}`, checked: () => s.tools.includes(id), onCheckedChange: (on) => {
							s.tools = on === true ? s.tools.concat([id]) : s.tools.filter((tool) => tool !== id);
						} }),
						Label({ for: `agents-02-${id}`, class: "font-normal" }, label)))),
				Field(
					FieldLabel("Autonomy"),
					Slider({ value: [s, "level"], min: 0, max: LEVELS.length - 1, step: 1, "aria-label": "Autonomy" }),
					FieldDescription(() => LEVELS[s.level]))),
			CardFooter({ class: "justify-end" }, Button("Save agent"))),
		Card({ class: "h-fit" },
			CardHeader(CardTitle({ class: "text-base" }, "Test run"), CardDescription("Try it on a sample email.")),
			CardContent({ class: "flex flex-col gap-3" },
				el("blockquote", { class: "border-l-2 pl-3 text-sm text-muted-foreground" }, "“Hi, I was charged twice this month. Can you help?”"),
				Button({ variant: "outline", onclick: () => {
					s.output = s.tools.includes("mail") ? `Label: Billing · Escalated · Draft reply prepared (${LEVELS[s.level].toLowerCase()}).` : "No email permission: the agent can only suggest a label.";
				} }, "Run test"),
				el("pre", { class: "min-h-12 whitespace-pre-wrap rounded-md bg-muted p-3 text-xs", "aria-live": "polite" }, () => s.output || "Output appears here."))));
}
