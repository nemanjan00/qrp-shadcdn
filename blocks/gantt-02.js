/**
 * @block gantt-02
 * @title Lightweight roadmap
 * @description A dependency-free quarterly roadmap: lanes per team with bars positioned on a month grid, a today marker and a legend; scrolls sideways on phones.
 * @categories gantt, roadmap, timeline
 */
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const LANES = [
	{ team: "Platform", items: [{ title: "Auth rewrite", from: 0, to: 2.5, color: "bg-sky-500" }, { title: "Rate limits", from: 3, to: 4.5, color: "bg-sky-300 dark:bg-sky-700" }] },
	{ team: "Product", items: [{ title: "Reports v2", from: 0.5, to: 3, color: "bg-violet-500" }, { title: "Mobile beta", from: 3.5, to: 6, color: "bg-violet-300 dark:bg-violet-700" }] },
	{ team: "Growth", items: [{ title: "Pricing test", from: 1, to: 2, color: "bg-emerald-500" }, { title: "Referral launch", from: 4, to: 5.5, color: "bg-emerald-300 dark:bg-emerald-700" }] }
];
const TODAY = 0.5;
const pct = (value) => `${(value / MONTHS.length) * 100}%`;

export default function Gantt02() {
	return el("section", { class: "mx-auto w-full max-w-5xl px-4 py-8" },
		Card(
			CardHeader(CardTitle("H1 roadmap"), CardDescription("Planned work by team. Bars are estimates.")),
			CardContent(el("div", { class: "overflow-x-auto" }, el("div", { class: "min-w-[640px]" },
				el("div", { class: "grid grid-cols-[120px_1fr] border-b pb-2 text-xs text-muted-foreground" },
					el("span", {}, "Team"),
					el("div", { class: "grid grid-cols-6" }, MONTHS.map((month) => el("span", {}, month)))),
				LANES.map((lane) => el("div", { class: "grid grid-cols-[120px_1fr] items-center border-b py-3 last:border-0" },
					el("span", { class: "text-sm font-medium" }, lane.team),
					el("div", { class: "relative h-8 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px)] bg-[length:16.666%_100%]" },
						el("div", { class: "absolute inset-y-0 w-0.5 bg-destructive", style: `left: ${pct(TODAY)}`, "aria-label": "Today" }),
						lane.items.map((item) => el("div", {
							class: `absolute top-1 bottom-1 flex items-center overflow-hidden rounded-md px-2 text-xs font-medium text-white ${item.color}`,
							style: `left: ${pct(item.from)}; width: ${pct(item.to - item.from)}`,
							title: item.title
						}, el("span", { class: "truncate" }, item.title)))))))))));
}
