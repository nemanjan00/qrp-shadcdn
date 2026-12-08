// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-13: calendar-13/calendar-13.tsx.
import { el, state, when } from "@nemanjan00/qrp";
import { Calendar, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
export default function Calendar13() {
	const s = state({
		dropdown: "dropdown",
		date: new Date(2025, 5, 12)
	});
	return el("div", {
		class: "flex flex-col gap-4"
	// The caption layout is read once by Calendar: rebuild it when it changes.
	}, when(() => s.dropdown, (layout) => Calendar({
		mode: "single",
		defaultMonth: s.date,
		selected: [s, "date"],
		captionLayout: layout,
		class: "rounded-lg border shadow-sm"
	})), el("div", {
		class: "flex flex-col gap-3"
	}, Label({
		for: "dropdown",
		class: "px-1"
	}, "Dropdown"), Select({
		value: [s, "dropdown"]
	}, SelectTrigger({
		id: "dropdown",
		class: "bg-background w-full"
	}, SelectValue({
		placeholder: "Dropdown"
	})), SelectContent({
		position: "item-aligned",
		align: "center"
	}, SelectItem({
		value: "dropdown"
	}, "Month and Year"), SelectItem({
		value: "dropdown-months"
	}, "Month Only"), SelectItem({
		value: "dropdown-years"
	}, "Year Only")))));
}
