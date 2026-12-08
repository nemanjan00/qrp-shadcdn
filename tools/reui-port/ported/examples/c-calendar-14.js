// Ported from ReUI's c-calendar-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, ScrollArea } from "@nemanjan00/qrp-shadcdn";
import { format } from "date-fns";
export default function Pattern() {
	const today = new Date();
	const s = state({
		date: today,
		time: null
	});
	// Mock time slots data
	const timeSlots = [{
		available: false,
		time: "09:00"
	}, {
		available: false,
		time: "09:30"
	}, {
		available: true,
		time: "10:00"
	}, {
		available: true,
		time: "10:30"
	}, {
		available: true,
		time: "11:00"
	}, {
		available: true,
		time: "11:30"
	}, {
		available: false,
		time: "12:00"
	}, {
		available: true,
		time: "12:30"
	}, {
		available: true,
		time: "13:00"
	}, {
		available: true,
		time: "13:30"
	}, {
		available: true,
		time: "14:00"
	}, {
		available: false,
		time: "14:30"
	}, {
		available: false,
		time: "15:00"
	}, {
		available: true,
		time: "15:30"
	}, {
		available: true,
		time: "16:00"
	}, {
		available: true,
		time: "16:30"
	}, {
		available: true,
		time: "17:00"
	}, {
		available: true,
		time: "17:30"
	}];
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, el("div", {
		class: "flex max-sm:flex-col"
	}, Calendar({
		disabled: [{
			before: today
		}],
		mode: "single",
		onSelect: newDate => {
			if (newDate) {
				s.date = newDate;
				s.time = null;
			}
		},
		selected: () => s.date
	}), el("div", {
		class: "relative w-full max-sm:h-48 sm:w-40"
	}, el("div", {
		class: "absolute inset-0 py-4 max-sm:border-t"
	}, ScrollArea({
		class: "h-full sm:border-s"
	}, el("div", {
		class: "space-y-3"
	}, el("div", {
		class: "flex h-5 shrink-0 items-center px-5"
	}, el("p", {
		class: "text-sm font-medium"
	}, () => format(s.date, "EEEE, d"))), el("div", {
		class: "grid gap-1.5 px-5 max-sm:grid-cols-2"
	}, timeSlots.map(({
		time: timeSlot,
		available
	}) => Button({
		class: "w-full",
		disabled: !available,
		onclick: () => s.time = timeSlot,
		size: "sm",
		variant: () => s.time === timeSlot ? "default" : "outline"
	}, timeSlot))))))))));
}
