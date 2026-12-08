// Ported from ReUI's c-event-calendar-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { createEventCalendar, EventCalendar, EventCalendarContent, EventCalendarNav, EventCalendarToolbar } from "@nemanjan00/qrp-shadcdn/reui/event-calendar";
import { Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addMinutes, setHours, startOfDay } from "date-fns";
/** Rooms become columns in the resource day view - the time-grid layout tuned
 *  for space/booking scenarios. */
const ROOMS = [{
	id: "r101",
	title: "101 · King",
	color: "var(--color-blue-500)"
}, {
	id: "r102",
	title: "102 · Queen",
	color: "var(--color-emerald-500)"
}, {
	id: "r204",
	title: "204 · Twin",
	color: "var(--color-violet-500)"
}, {
	id: "r301",
	title: "Suite 301",
	color: "var(--color-amber-500)"
}];

/** One source of truth for booking status: drives both the chip color and the
 *  legend, so the two can never drift apart. */

const STATUS = {
	occupied: {
		label: "Occupied",
		color: "var(--color-emerald-500)"
	},
	checkout: {
		label: "Check-out",
		color: "var(--color-rose-500)"
	},
	housekeeping: {
		label: "Housekeeping",
		color: "var(--color-cyan-500)"
	},
	checkin: {
		label: "Check-in",
		color: "var(--color-blue-500)"
	}
};
/** A hotel's day of room activity - stays, turnovers, housekeeping, and
 *  check-ins - anchored to today so the resource view opens full. */
function buildBookings(anchor) {
	const base = startOfDay(anchor);
	// fractional hours (11.5 = 11:30) resolve through minutes so half-hour
	// turnovers land precisely
	const at = hour => addMinutes(base, Math.round(hour * 60));
	const booking = (id, title, startHour, endHour, resourceId, status) => ({
		id,
		title,
		start: at(startHour),
		end: at(endHour),
		resourceId,
		color: STATUS[status].color,
		data: {
			status
		}
	});
	return [
		// 101 - morning stay, turnover, afternoon check-in
		booking("stay-reed", "Occupied · Reed", 8, 10, "r101", "occupied"), booking("checkout-reed", "Check-out · Reed", 10, 10.5, "r101", "checkout"), booking("clean-101", "Housekeeping", 10.5, 12, "r101", "housekeeping"), booking("checkin-alvarez", "Check-in · Alvarez", 14, 15, "r101", "checkin"),
		// 102 - long stay with a late-afternoon turnover
		booking("stay-chen", "Occupied · Chen", 8, 16, "r102", "occupied"), booking("checkout-chen", "Check-out · Chen", 16, 16.5, "r102", "checkout"), booking("clean-102", "Housekeeping", 16.5, 18, "r102", "housekeeping"),
		// 204 - midday turnover into an evening stay
		booking("checkout-novak", "Check-out · Novak", 11, 11.5, "r204", "checkout"), booking("clean-204", "Deep clean", 11.5, 13, "r204", "housekeeping"), booking("checkin-ford", "Check-in · Ford", 15, 16, "r204", "checkin"), booking("stay-ford", "Occupied · Ford", 16, 20, "r204", "occupied"),
		// Suite 301 - early prep, mid-morning check-in, VIP stay
		booking("clean-301", "Housekeeping", 8, 9.5, "r301", "housekeeping"), booking("checkin-osei", "Check-in · Osei", 10, 11, "r301", "checkin"), booking("stay-osei", "Occupied · Osei", 11, 20, "r301", "occupied")];
}
export default function Pattern() {
	const events = buildBookings(new Date());
	const bookings = { next: 0 };
	// The calendar instance up front: its `api` drives the toolbar button.
	const calendar = createEventCalendar({
		defaultEvents: events,
		defaultView: "resource",
		resources: ROOMS,
		dayStartHour: 8,
		dayEndHour: 20,
		interactions: {
			drag: true,
			resize: true,
			selectSlot: false
		}
	});
	const { api } = calendar;

	// Add a one-hour booking at noon in the first room and jump to it - a minimal
	// stand-in for a real "book a room" dialog.
	const addBooking = () => {
		const start = setHours(startOfDay(new Date()), 12);
		const end = addMinutes(start, 60);
		api.addEvent({
			id: `booking-${bookings.next++}`,
			title: "New booking",
			start,
			end,
			resourceId: "r101",
			color: STATUS.checkin.color,
			data: {
				status: "checkin"
			}
		});
		api.goTo(start);
	};
	return el("div", {
		class: "w-full p-4"
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		// flex flex-col gap-3: ReUI's (radix-vega) CardContent stacks its children
		// with that gap; qrp-shadcdn's new-york one does not.
		class: "p-0 flex flex-col gap-3"
	}, EventCalendar({
		calendar,
		interval: 60,
		class: "h-[600px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 pe-2"
	}, EventCalendarNav({
		class: "min-w-0 flex-1",
		showViewSwitcher: false
	}), EventCalendarToolbar(Button({
		size: "sm",
		onclick: addBooking
	}, lucideIcon("plus", Plus, {
		class: "size-4",
		"aria-hidden": "true"
	}), "New booking"))), EventCalendarContent()), el("div", {
		class: "text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 text-xs"
	}, Object.values(STATUS).map(status => el("span", {
		class: "flex items-center gap-1.5"
	}, el("span", {
		"aria-hidden": "true",
		class: "size-2 rounded-full",
		style: {
			backgroundColor: status.color
		}
	}), status.label))))));
}
