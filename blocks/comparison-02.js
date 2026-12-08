/**
 * @block comparison-02
 * @title Before and after
 * @description Two side-by-side panels contrasting the old way and the new way, with crossed-out pain points and checked outcomes.
 * @categories comparison, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { X, Check } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ X, Check });
const BEFORE = ["Twelve tabs to answer one question", "Exports emailed around on Fridays", "Numbers that disagree by meeting time"];
const AFTER = ["One live view everyone shares", "Alerts when a metric actually moves", "A single definition for every number"];

const column = (title, items, good) => Card({ class: good ? "border-primary/40" : "bg-muted/30" },
	CardHeader(CardTitle({ class: good ? "" : "text-muted-foreground" }, title)),
	CardContent(el("ul", { class: "flex flex-col gap-3" }, items.map((item) => el("li", { class: "flex items-start gap-2 text-sm" },
		good ? I.Check({ class: "mt-0.5 size-4 shrink-0 text-primary" }) : I.X({ class: "mt-0.5 size-4 shrink-0 text-muted-foreground" }),
		el("span", { class: good ? "" : "text-muted-foreground line-through decoration-muted-foreground/50" }, item))))));

export default function Comparison02() {
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-16" },
		el("div", { class: "flex flex-col gap-2 text-center" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "Same team, different week"),
			el("p", { class: "text-muted-foreground" }, "What changes when the dashboard stops being a chore.")),
		el("div", { class: "grid gap-4 md:grid-cols-2" },
			column("Before", BEFORE, false),
			column("After", AFTER, true)));
}
