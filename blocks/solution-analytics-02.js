/**
 * @block solution-analytics-02
 * @title Conversion funnel
 * @description A funnel report: steps as horizontal bars with counts and step-to-step conversion, the biggest drop-off highlighted, and a segment selector.
 * @categories solution-analytics, analytics, growth
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";

const STEPS = ["Visited pricing", "Started signup", "Verified email", "Created project", "Invited teammate"];
const SEGMENTS = { all: [12400, 4100, 3300, 2500, 900], mobile: [5200, 1300, 950, 610, 140], desktop: [7200, 2800, 2350, 1890, 760] };

export default function SolutionAnalytics02() {
	const s = state({ segment: "all" });
	const counts = () => SEGMENTS[s.segment];
	const rates = () => counts().map((count, index) => (index === 0 ? 1 : count / counts()[index - 1]));
	const worst = () => rates().slice(1).reduce((low, rate, index, all) => (rate < all[low] ? index : low), 0) + 1;
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		Card(
			CardHeader({ class: "flex flex-row items-start justify-between gap-4" },
				el("div", { class: "flex flex-col gap-1.5" }, CardTitle("Activation funnel"), CardDescription("Last 30 days")),
				Select({ value: [s, "segment"] },
					SelectTrigger({ class: "w-32", "aria-label": "Segment" }, SelectValue()),
					SelectContent(SelectItem({ value: "all" }, "All users"), SelectItem({ value: "mobile" }, "Mobile"), SelectItem({ value: "desktop" }, "Desktop")))),
			CardContent(el("ol", { class: "flex flex-col gap-3" }, STEPS.map((step, index) => el("li", { class: "flex flex-col gap-1" },
				el("div", { class: "flex items-center justify-between gap-2 text-sm" },
					el("span", { class: "font-medium" }, step),
					el("span", { class: "flex items-center gap-2 tabular-nums text-muted-foreground" },
						() => counts()[index].toLocaleString("en-US"),
						index > 0 ? () => Badge({ variant: worst() === index ? "destructive" : "secondary" }, `${Math.round(rates()[index] * 100)}%`) : null)),
				el("div", { class: "h-3 rounded-full bg-muted" },
					el("div", { class: () => `h-3 rounded-full ${worst() === index ? "bg-destructive" : "bg-primary"}`, style: () => `width: ${(counts()[index] / counts()[0]) * 100}%` })))))),
			CardContent(el("p", { class: "text-sm text-muted-foreground" }, () => `Biggest drop: ${STEPS[worst() - 1]} → ${STEPS[worst()]}.`))));
}
