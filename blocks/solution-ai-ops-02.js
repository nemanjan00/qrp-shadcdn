/**
 * @block solution-ai-ops-02
 * @title Prompt evaluation runs
 * @description A table of evaluation runs comparing prompt versions: pass rate bars, regressions highlighted and a side-by-side diff of two versions.
 * @categories solution-ai-ops, ai, testing
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardHeader, CardTitle, Progress, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";

const RUNS = [
	{ id: "v7", date: "Jan 15", pass: 94, delta: 2, prompt: "Answer in two sentences. Cite the doc title." },
	{ id: "v6", date: "Jan 12", pass: 92, delta: -3, prompt: "Answer briefly. Cite sources." },
	{ id: "v5", date: "Jan 9", pass: 95, delta: 1, prompt: "Answer briefly and cite the doc title." }
];

export default function SolutionAiOps02() {
	const s = state({ left: "v6", right: "v7" });
	const run = (id) => RUNS.find((entry) => entry.id === id);
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8" },
		Card(
			CardHeader(CardTitle("Evaluation runs")),
			CardContent(el("div", { class: "overflow-x-auto" }, Table(
				TableHeader(TableRow(TableHead("Version"), TableHead("Date"), TableHead({ class: "w-1/3" }, "Pass rate"), TableHead("Change"), TableHead("Compare"))),
				TableBody(RUNS.map((entry) => TableRow(
					TableCell({ class: "font-mono" }, entry.id),
					TableCell(entry.date),
					TableCell(el("div", { class: "flex items-center gap-2" }, Progress({ value: entry.pass, class: "h-2", "aria-label": `${entry.id} pass rate` }), el("span", { class: "w-10 text-right tabular-nums" }, `${entry.pass}%`))),
					TableCell(Badge({ variant: entry.delta < 0 ? "destructive" : "secondary", class: "tabular-nums" }, `${entry.delta > 0 ? "+" : ""}${entry.delta}`)),
					TableCell(el("div", { class: "flex gap-1" },
						el("button", { type: "button", class: () => `rounded px-1.5 text-xs ${s.left === entry.id ? "bg-primary text-primary-foreground" : "bg-muted"}`, onclick: () => {
							s.left = entry.id;
						} }, "A"),
						el("button", { type: "button", class: () => `rounded px-1.5 text-xs ${s.right === entry.id ? "bg-primary text-primary-foreground" : "bg-muted"}`, onclick: () => {
							s.right = entry.id;
						} }, "B")))))))))),
		el("div", { class: "grid gap-4 md:grid-cols-2" }, ["left", "right"].map((side) => Card(
			CardHeader(CardTitle({ class: "text-base" }, () => `${side === "left" ? "A" : "B"} · ${s[side]}`)),
			CardContent(el("p", { class: "rounded-md bg-muted p-3 font-mono text-sm" }, () => run(s[side]).prompt))))));
}
