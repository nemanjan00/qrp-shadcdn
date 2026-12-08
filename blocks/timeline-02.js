/**
 * @block timeline-02
 * @title Incident timeline
 * @description A status-page incident with a current-state banner and a reverse-chronological update timeline using ReUI's Timeline, plus subscribe action.
 * @categories timeline, status, ops
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { Timeline, TimelineContent, TimelineDate, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from "@nemanjan00/qrp-shadcdn/reui/timeline";

const UPDATES = [
	{ time: "10:42 UTC", status: "Monitoring", text: "A fix is deployed. Error rates are back to normal; we're watching closely." },
	{ time: "10:15 UTC", status: "Identified", text: "A cache node in eu-west returned stale tokens. We're rotating it out." },
	{ time: "09:58 UTC", status: "Investigating", text: "Some users see sign-in failures. We're looking into it." }
];

export default function Timeline02() {
	return el("section", { class: "mx-auto w-full max-w-2xl px-4 py-12" },
		Card(
			CardHeader(
				el("div", { class: "flex flex-wrap items-center gap-2" }, Badge({ class: "bg-amber-500 text-white hover:bg-amber-500" }, "Monitoring"), el("span", { class: "text-sm text-muted-foreground" }, "Started 09:52 UTC")),
				CardTitle("Elevated sign-in errors in Europe"),
				CardDescription("Affected: Authentication, Dashboard")),
			CardContent({ class: "flex flex-col gap-6" },
				Timeline({ defaultValue: UPDATES.length }, UPDATES.map((update, index) => TimelineItem({ step: index + 1 },
					TimelineHeader(TimelineDate(update.time), TimelineTitle(update.status)),
					TimelineIndicator(),
					TimelineSeparator(),
					TimelineContent(update.text)))),
				Button({ variant: "outline", class: "w-fit" }, "Subscribe to updates"))));
}
