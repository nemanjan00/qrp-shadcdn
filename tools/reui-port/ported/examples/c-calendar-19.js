// Ported from ReUI's c-calendar-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardFooter, CardHeader, CardTitle, ScrollArea } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		date: new Date(),
		selectedTime: "10:00"
	});
	const timeSlots = Array.from({
		length: 37
	}, (_, i) => {
		const totalMinutes = i * 15;
		const hour = Math.floor(totalMinutes / 60) + 9;
		const minute = totalMinutes % 60;
		return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
	});
	// Button's variant may be a thunk: the classes and data-variant follow it.
	const timeButton = (time) => Button({
		variant: () => (s.selectedTime === time ? "default" : "outline"),
		onclick: () => {
			s.selectedTime = time;
		},
		class: "w-full shadow-none"
	}, time);
	const bookedDates = Array.from({
		length: 3
	}, (_, i) => new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + i));
	return Card({
		class: "gap-0 p-0"
	}, CardHeader({
		class: "flex h-max items-center justify-start border-b px-4! py-3!"
	}, CardTitle("Book your appointment")), CardContent({
		class: "relative p-0 md:pr-48"
	}, el("div", {
		class: "p-4"
	}, Calendar({
		mode: "single",
		selected: () => s.date,
		onSelect: (value) => {
			s.date = value;
		},
		defaultMonth: s.date,
		disabled: bookedDates,
		showOutsideDays: false,
		modifiers: {
			booked: bookedDates
		}
	})), el("div", {
		class: "inset-y-0 right-0 flex w-full flex-col gap-4 border-t max-md:h-60 md:absolute md:w-48 md:border-t-0 md:border-l"
	}, ScrollArea({
		class: "h-full"
	}, el("div", {
		class: "flex flex-col gap-2 p-4"
	}, timeSlots.map((time) => timeButton(time)))))), CardFooter({
		class: "flex flex-col gap-4 border-t px-4 py-3! md:flex-row"
	}, el("div", {
		class: "flex max-w-64 items-center gap-2 text-sm"
	}, when(() => Boolean(s.date && s.selectedTime), () => [lucideIcon("circle-check", CircleCheck, {
		class: "size-4 shrink-0"
	}), el("span", {
		class: "text-sm"
	}, "Your meeting is booked for", " ", el("span", {
		class: "font-medium"
	}, " ", () => s.date?.toLocaleDateString("en-US", {
		weekday: "long",
		day: "numeric",
		month: "long"
	}), " "), "at ", el("span", {
		class: "font-medium"
	}, () => s.selectedTime))], () => "Select a date and time for your meeting.")), Button({
		disabled: () => !s.date || !s.selectedTime,
		class: "w-full md:ml-auto md:w-auto",
		variant: "outline"
	}, "Confirm")));
}
