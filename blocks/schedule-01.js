/**
 * @block schedule-01
 * @title Appointment slot picker
 * @description Pick a day from a calendar and a time from the available slots for that day; the summary and confirm button follow the selection.
 * @categories schedule, booking, calendar
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardFooter, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const SLOT_SETS = [["09:00", "09:30", "11:00", "14:00", "15:30"], ["10:00", "13:30", "16:00"], ["08:30", "09:00", "12:00", "12:30", "17:00", "17:30"]];
const slotsFor = (date) => (date && date.getDay() % 6 !== 0 ? SLOT_SETS[date.getDate() % SLOT_SETS.length] : []);

export default function Schedule01() {
	const today = new Date();
	const s = state({ date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1), slot: "", booked: false });
	const label = () => (s.date ? s.date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "");
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-2xl gap-0 p-0" },
			CardContent({ class: "grid gap-0 p-0 md:grid-cols-[auto_1fr]" },
				el("div", { class: "flex justify-center border-b p-4 md:border-r md:border-b-0" },
					Calendar({ mode: "single", selected: [s, "date"], onSelect: () => {
						s.slot = "";
					}, disabled: [{ before: today }, { dayOfWeek: [0, 6] }], class: "p-0" })),
				el("div", { class: "flex flex-col gap-3 p-4" },
					el("p", { class: "text-sm font-medium" }, () => label() || "Pick a day"),
					when(() => (s.date ? s.date.getTime() : 0), () => (slotsFor(s.date).length
						? ToggleGroup({ type: "single", variant: "outline", value: [s, "slot"], class: "grid grid-cols-3 gap-2 md:grid-cols-2", spacing: 2 },
							slotsFor(s.date).map((slot) => ToggleGroupItem({ value: slot, class: "tabular-nums" }, slot)))
						: el("p", { class: "text-sm text-muted-foreground" }, "No slots on this day."))))),
			CardFooter({ class: "flex flex-col items-stretch gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between" },
				el("p", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => {
					if (s.booked) {
						return `Booked for ${label()} at ${s.slot}.`;
					}
					return s.slot ? `${label()} at ${s.slot}` : "Select a time slot.";
				}),
				Button({ disabled: () => !s.slot || s.booked, onclick: () => {
					s.booked = true;
				} }, "Confirm"))));
}
