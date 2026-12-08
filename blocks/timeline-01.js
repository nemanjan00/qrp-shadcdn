/**
 * @block timeline-01
 * @title Product changelog
 * @description A vertical changelog timeline: version tags, dates, titles and bullet lists of changes, with a filter for change type.
 * @categories timeline, changelog, marketing
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const RELEASES = [
	{ version: "3.2", date: "Jan 14, 2026", title: "Keyboard-first tables", changes: [["new", "Arrow-key cell navigation"], ["fix", "Sticky header in Safari"]] },
	{ version: "3.1", date: "Dec 2, 2025", title: "Faster charts", changes: [["improved", "Line charts thin dense series"], ["new", "Polar charts"], ["fix", "Legend overflow on mobile"]] },
	{ version: "3.0", date: "Oct 20, 2025", title: "New theme tokens", changes: [["new", "Sidebar color tokens"], ["improved", "Dark mode contrast"]] }
];
const TYPES = { new: "default", improved: "secondary", fix: "outline" };

export default function Timeline01() {
	const s = state({ types: ["new", "improved", "fix"] });
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12" },
		el("div", { class: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "Changelog"),
			ToggleGroup({ type: "multiple", variant: "outline", size: "sm", value: [s, "types"], "aria-label": "Change types" },
				Object.keys(TYPES).map((type) => ToggleGroupItem({ value: type, class: "capitalize" }, type)))),
		el("ol", { class: "relative flex flex-col gap-10 border-l pl-6" }, RELEASES.map((release) => el("li", { class: "relative flex flex-col gap-3" },
			el("span", { class: "absolute top-1.5 -left-[1.95rem] size-3 rounded-full border-2 border-background bg-primary", "aria-hidden": "true" }),
			el("div", { class: "flex flex-wrap items-center gap-2" },
				Badge({ variant: "secondary", class: "font-mono" }, `v${release.version}`),
				el("time", { class: "text-sm text-muted-foreground" }, release.date)),
			el("h3", { class: "text-lg font-semibold" }, release.title),
			el("ul", { class: "flex flex-col gap-2" },
				list(() => release.changes.filter(([type]) => s.types.includes(type)), ([type, text]) => `${type}:${text}`, ([type, text]) => el("li", { class: "flex items-start gap-2 text-sm" },
					Badge({ variant: TYPES[type], class: "w-20 shrink-0 justify-center capitalize" }, type),
					el("span", { class: "pt-0.5" }, text))))))));
}
