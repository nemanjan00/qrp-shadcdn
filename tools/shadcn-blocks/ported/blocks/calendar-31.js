// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-31: calendar-31/calendar-31.tsx.
// TODO(shadcn-blocks): import: little-date is a React-era dependency; check it works without React
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardFooter } from "@nemanjan00/qrp-shadcdn";
import { Plus as LucidePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { formatDateRange } from "little-date";
const events = [{
	title: "Team Sync Meeting",
	from: "2025-06-12T09:00:00",
	to: "2025-06-12T10:00:00"
}, {
	title: "Design Review",
	from: "2025-06-12T11:30:00",
	to: "2025-06-12T12:30:00"
}, {
	title: "Client Presentation",
	from: "2025-06-12T14:00:00",
	to: "2025-06-12T15:00:00"
}];
export default function Calendar31() {
	const s = state({
		date: new Date(2025, 5, 12)
	});
	return Card({
		class: "w-fit py-4"
	}, CardContent({
		class: "px-4"
	}, Calendar({
		mode: "single",
		// react-day-picker opens on today's month whatever is selected;
		// qrp-shadcdn's Calendar opens on the selection unless told.
		defaultMonth: new Date(),
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		class: "bg-transparent p-0",
		required: true
	})), CardFooter({
		class: "flex flex-col items-start gap-3 border-t px-4 pb-0 pt-4"
	}, el("div", {
		class: "flex w-full items-center justify-between px-1"
	}, el("div", {
		class: "text-sm font-medium"
	}, () => s.date?.toLocaleDateString("en-US", {
		day: "numeric",
		month: "long",
		year: "numeric"
	})), Button({
		variant: "ghost",
		size: "icon",
		class: "h-6 w-6",
		title: "Add Event"
	}, lucideIcon("plus", LucidePlus, {}), el("span", {
		class: "sr-only"
	}, "Add Event"))), el("div", {
		class: "flex w-full flex-col gap-2"
	}, events.map(event => el("div", {
		class: "bg-muted after:bg-primary/70 relative rounded-md p-2 pl-6 text-sm after:absolute after:inset-y-2 after:left-2 after:w-1 after:rounded-full"
	}, el("div", {
		class: "font-medium"
	}, event.title), el("div", {
		class: "text-muted-foreground text-xs"
	}, formatDateRange(new Date(event.from), new Date(event.to))))))));
}
