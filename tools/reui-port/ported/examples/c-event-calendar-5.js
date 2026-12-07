// Ported from ReUI's c-event-calendar-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { EventCalendar, EventCalendarContent, EventCalendarNav, EventCalendarToolbar } from "@nemanjan00/qrp-shadcdn/reui";
import { List, Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addMinutes, setHours, startOfDay } from "date-fns";
/** Each service type carries its own Tailwind hue, so the day reads as a
 *  color-coded schedule at a glance. */
const SERVICE = {
	consultation: {
		label: "Consultation",
		color: "var(--color-violet-500)"
	},
	followup: {
		label: "Follow-up",
		color: "var(--color-sky-500)"
	},
	assessment: {
		label: "Assessment",
		color: "var(--color-amber-500)"
	},
	therapy: {
		label: "Therapy",
		color: "var(--color-rose-500)"
	}
};
const NEW_COLOR = "var(--color-emerald-500)";
/** A consultant's day with color-coded appointments and deliberate gaps to
 *  drag into - anchored to today so the day view opens on real appointments. */
function buildAppointments(anchor) {
	const base = startOfDay(anchor);
	const at = (hour, minute = 0) => addMinutes(setHours(base, hour), minute);
	const appt = (id, client, initials, avatar, service, startHour, startMinute, minutes) => {
		const start = at(startHour, startMinute);
		return {
			id,
			title: client,
			start,
			end: addMinutes(start, minutes),
			color: SERVICE[service].color,
			data: {
				client,
				initials,
				avatar,
				service
			}
		};
	};
	return [appt("a1", "Dana Whitfield", "DW", "https://randomuser.me/api/portraits/women/44.jpg", "consultation", 9, 0, 45), appt("a2", "Marco Reyes", "MR", "https://randomuser.me/api/portraits/men/32.jpg", "followup", 11, 0, 45), appt("a3", "Priya Nair", "PN", "https://randomuser.me/api/portraits/women/68.jpg", "assessment", 14, 0, 60), appt("a4", "Leon Fischer", "LF", "https://randomuser.me/api/portraits/men/75.jpg", "therapy", 16, 0, 45)];
}

/** Richer chip via `renderEvent`: an initials badge, the client name, and - when
 *  the block is tall enough - the service type on a second aligned line. */
function renderChip({
	occurrence,
	segment
}) {
	const data = occurrence.event.data;
	if (!data) return undefined;
	const service = data.service ? SERVICE[data.service] : null;
	const minutes = (segment.endMin ?? 0) - (segment.startMin ?? 0);
	return el("span", {
		class: "flex h-full w-full min-w-0 flex-col justify-start gap-0.5"
	}, el("span", {
		class: "flex min-w-0 items-center gap-1.5"
	}, Avatar({
		class: "size-5 shrink-0"
	}, data.avatar && AvatarImage({
		src: data.avatar,
		alt: data.client
	}), AvatarFallback({
		class: "bg-(--ec-event-color)/25 text-[9px] font-semibold text-(--ec-event-color)"
	}, data.initials)), el("span", {
		class: "truncate font-medium"
	}, data.client)), service && minutes >= 45 && el("span", {
		class: "truncate ps-[1.625rem] text-[11px] font-medium text-(--ec-event-color)"
	}, service.label));
}
export default function Pattern() {
	const events = buildAppointments(new Date());
	const apiRef = { current: null };
	const counter = { current: 0 };

	// Drag across an open span to book it. The calendar reports the drawn slot
	// but does NOT insert anything - `onSelectSlot` is where the appointment is
	// actually created, so real apps can open a form or hit an API here instead.
	const bookSlot = slot => {
		const api = apiRef.current;
		if (!api) return;
		api.addEvent({
			id: `appt-${counter.current++}`,
			title: "New appointment",
			start: slot.start,
			end: slot.end,
			color: NEW_COLOR,
			data: {
				client: "New appointment",
				initials: "+"
			}
		});
	};

	// Refuse a draw that would overlap an existing appointment - no
	// double-booking. Returning false cancels the create gesture.
	const canBook = slot => {
		const api = apiRef.current;
		if (!api) return true;
		return api.findOverlapping({
			start: slot.start,
			end: slot.end
		}).length === 0;
	};

	// Book the first open 45-minute slot in business hours and jump to it - the
	// toolbar shortcut for the same thing the drag gesture does.
	const addAppointment = () => {
		const api = apiRef.current;
		if (!api) return;
		const base = startOfDay(new Date());
		for (let minutes = 9 * 60; minutes + 45 <= 18 * 60; minutes += 30) {
			const start = addMinutes(base, minutes);
			const end = addMinutes(start, 45);
			if (api.findOverlapping({
				start,
				end
			}).length === 0) {
				api.addEvent({
					id: `appt-${counter.current++}`,
					title: "New appointment",
					start,
					end,
					color: NEW_COLOR,
					data: {
						client: "New appointment",
						initials: "+"
					}
				});
				api.goTo(start);
				return;
			}
		}
	};
	return el("div", {
		class: "w-full p-4"
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		// flex flex-col gap-3: ReUI's (base-vega) CardContent stacks its children
		// with that gap; qrp-shadcdn's new-york one does not.
		class: "p-0 flex flex-col gap-3"
	}, EventCalendar({
		defaultEvents: events,
		defaultView: "day",
		dayStartHour: 9,
		dayEndHour: 18,
		interval: 30,
		snapDuration: 15,
		apiRef: apiRef,
		renderEvent: renderChip,
		onSelectSlot: bookSlot,
		canSelectSlot: canBook,
		interactions: {
			drag: true,
			resize: true,
			selectSlot: true
		},
		class: "h-[600px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 pe-2"
	}, EventCalendarNav({
		class: "min-w-0 flex-1"
	}), EventCalendarToolbar(Button({
		variant: "outline",
		size: "sm",
		onclick: () => apiRef.current?.setView("agenda")
	}, lucideIcon("list", List, {
		class: "size-4",
		"aria-hidden": "true"
	}), "Agenda"), Button({
		size: "sm",
		onclick: addAppointment
	}, lucideIcon("plus", Plus, {
		class: "size-4",
		"aria-hidden": "true"
	}), "New appointment"))), EventCalendarContent()), el("p", {
		class: "text-muted-foreground border-t px-4 py-3 text-xs"
	}, "Drag across an open time to book an appointment. Slots that overlap an existing booking are blocked."))));
}
