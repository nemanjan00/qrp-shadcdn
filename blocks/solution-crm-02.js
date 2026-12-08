/**
 * @block solution-crm-02
 * @title Pipeline summary
 * @description A sales pipeline summary: stage columns with deal counts and weighted value, a quota attainment ring and a rep leaderboard.
 * @categories solution-crm, crm, sales, dashboard
 */
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from "@nemanjan00/qrp-shadcdn";

const STAGES = [["Qualified", 24, 0.1, 380], ["Demo", 15, 0.3, 290], ["Proposal", 9, 0.6, 210], ["Negotiation", 5, 0.8, 160]];
const REPS = [["Nora Lee", 92], ["Sam Ortiz", 78], ["Ivy Chen", 64]];
const QUOTA = 71;
const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function SolutionCrm02() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 lg:grid-cols-[2fr_1fr]" },
		Card(
			CardHeader(CardTitle("Pipeline"), CardDescription("Open deals by stage · value in $k (weighted)")),
			CardContent(el("div", { class: "grid grid-cols-2 gap-3 md:grid-cols-4" }, STAGES.map(([stage, count, weight, value]) => el("div", { class: "flex flex-col gap-1 rounded-lg border p-3" },
				el("span", { class: "text-sm text-muted-foreground" }, stage),
				el("span", { class: "text-2xl font-semibold tabular-nums" }, String(count)),
				el("span", { class: "text-xs text-muted-foreground tabular-nums" }, `$${value}k · $${Math.round(value * weight)}k weighted`)))))),
		Card(
			CardHeader(CardTitle("Quota")),
			CardContent({ class: "flex flex-col items-center gap-2" },
				el("svg", { viewBox: "0 0 100 100", class: "size-32 -rotate-90", role: "img", "aria-label": `${QUOTA}% of quota` },
					el("circle", { cx: "50", cy: "50", r: String(RADIUS), fill: "none", stroke: "var(--muted)", "stroke-width": "10" }),
					el("circle", { cx: "50", cy: "50", r: String(RADIUS), fill: "none", stroke: "var(--primary)", "stroke-width": "10", "stroke-linecap": "round", "stroke-dasharray": `${(CIRCUMFERENCE * QUOTA) / 100} ${CIRCUMFERENCE}` })),
				el("span", { class: "text-2xl font-semibold tabular-nums" }, `${QUOTA}%`),
				el("span", { class: "text-xs text-muted-foreground" }, "$426k of $600k this quarter"))),
		Card({ class: "lg:col-span-2" },
			CardHeader(CardTitle({ class: "text-base" }, "Leaderboard")),
			CardContent({ class: "flex flex-col gap-3" }, REPS.map(([name, attainment]) => el("div", { class: "flex items-center gap-3" },
				Avatar({ size: "sm" }, AvatarFallback(name.split(" ").map((part) => part[0]).join(""))),
				el("span", { class: "w-28 text-sm" }, name),
				Progress({ value: attainment, class: "flex-1", "aria-label": `${name} attainment` }),
				el("span", { class: "w-10 text-right text-sm tabular-nums" }, `${attainment}%`))))));
}
