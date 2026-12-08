/**
 * @block solution-bookings-01
 * @title Today's bookings
 * @description A front-desk view of today's appointments as a time-ordered list with status chips, check-in actions and a capacity meter.
 * @categories solution-bookings, booking, schedule
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from "@nemanjan00/qrp-shadcdn";

const CAPACITY = 12;

export default function SolutionBookings01() {
	const s = state({ bookings: [
		{ id: 1, time: "09:00", name: "Mara Silva", service: "Haircut", status: "checked-in" },
		{ id: 2, time: "09:45", name: "Tom Becker", service: "Beard trim", status: "waiting" },
		{ id: 3, time: "10:30", name: "Yuki Mori", service: "Colour", status: "booked" },
		{ id: 4, time: "11:15", name: "Ana Costa", service: "Haircut", status: "booked" }
	] });
	const checkIn = (id) => {
		s.bookings = s.bookings.map((booking) => (booking.id === id ? { ...booking, status: "checked-in" } : booking));
	};
	return el("section", { class: "mx-auto w-full max-w-2xl px-4 py-8" },
		Card(
			CardHeader(CardTitle("Today"), CardDescription(() => `${s.bookings.length} of ${CAPACITY} slots booked`),
				Progress({ value: () => (s.bookings.length / CAPACITY) * 100, class: "mt-2", "aria-label": "Capacity" })),
			CardContent(el("ul", { class: "flex flex-col divide-y" }, list(() => s.bookings, (booking) => booking.id, (booking) => el("li", { class: "flex flex-wrap items-center gap-3 py-3" },
				el("time", { class: "w-12 font-medium tabular-nums" }, booking.time),
				Avatar({ size: "sm" }, AvatarFallback(booking.name.split(" ").map((part) => part[0]).join(""))),
				el("div", { class: "flex min-w-0 flex-1 flex-col" }, el("span", { class: "font-medium" }, booking.name), el("span", { class: "text-xs text-muted-foreground" }, booking.service)),
				() => Badge({ variant: booking.status === "checked-in" ? "secondary" : "outline", class: "capitalize" }, booking.status.replace("-", " ")),
				() => (booking.status === "checked-in" ? null : Button({ size: "sm", variant: "outline", onclick: () => checkIn(booking.id) }, "Check in"))))))));
}
