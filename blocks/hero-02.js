/**
 * @block hero-02
 * @title Split hero with product preview
 * @description Two-column hero: copy and two actions on the left, a framed mini dashboard preview with a sparkline and task list on the right.
 * @categories hero, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, Button, Checkbox, ChartSparkline, Label } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel, FrameHeader, FrameTitle, FrameDescription } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Play, ArrowRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Play, ArrowRight });
const TREND = [12, 18, 15, 22, 28, 26, 34, 31, 40, 44, 41, 52].map((value) => ({ value }));
const TASKS = [
	{ id: "h2-a", label: "Connect the billing export", done: true },
	{ id: "h2-b", label: "Invite the finance team", done: true },
	{ id: "h2-c", label: "Schedule the weekly digest", done: false }
];

export default function Hero02() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl items-center gap-12 px-4 py-16 md:py-24 lg:grid-cols-2" },
		el("div", { class: "flex flex-col gap-6" },
			el("p", { class: "text-sm font-medium text-primary" }, "Operations, without the spreadsheet"),
			el("h1", { class: "text-4xl font-semibold tracking-tight text-balance md:text-5xl" }, "Every number your team argues about, in one calm place"),
			el("p", { class: "text-lg text-muted-foreground" }, "Pull revenue, usage and support load into a single view that updates while you watch. Share it with a link, not a screenshot."),
			el("div", { class: "flex flex-wrap gap-3" },
				Button({ size: "lg" }, "Start free", I.ArrowRight()),
				Button({ size: "lg", variant: "outline" }, I.Play(), "Watch the tour")),
			el("div", { class: "flex items-center gap-3 text-sm text-muted-foreground" },
				AvatarGroup(["MK", "JT", "RS", "AL"].map((initials) => Avatar({ size: "sm" }, AvatarFallback(initials)))),
				"Used daily by 3,400 operators")),
		Frame({ class: "w-full" },
			FramePanel(
				FrameHeader(FrameTitle("Net revenue"), FrameDescription("Last 12 weeks")),
				el("div", { class: "flex items-end justify-between gap-4" },
					el("div", { class: "text-3xl font-semibold tabular-nums" }, "$48,210"),
					el("span", { class: "text-sm font-medium text-emerald-600 dark:text-emerald-400" }, "+18.4%")),
				el("div", { class: "mt-4 h-24" }, ChartSparkline({ data: TREND, dataKey: "value", kind: "area", width: 480, height: 96, class: "h-24 w-full", color: "var(--chart-2)" }))),
			FramePanel(
				FrameHeader(FrameTitle("This week")),
				el("ul", { class: "flex flex-col gap-3" }, TASKS.map((task) => el("li", { class: "flex items-center gap-2" },
					Checkbox({ id: task.id, defaultChecked: task.done }),
					Label({ for: task.id, class: "font-normal" }, task.label)))))));
}
