/**
 * @block solution-bookings-02
 * @title Service booking flow
 * @description A customer-facing booking widget: choose a service card, a staff member and a time, then confirm with a summary of price and duration.
 * @categories solution-bookings, booking, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Label, RadioGroup, RadioGroupItem, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const SERVICES = [["massage", "Deep tissue massage", 60, 85], ["facial", "Hydrating facial", 45, 70], ["sauna", "Sauna session", 30, 25]];
const STAFF = [["any", "Anyone", "?"], ["lea", "Léa", "LV"], ["omar", "Omar", "OH"]];
const TIMES = ["10:00", "11:30", "13:00", "15:30", "17:00"];

export default function SolutionBookings02() {
	const s = state({ service: "massage", staff: "any", time: "", done: false });
	const service = () => SERVICES.find(([id]) => id === s.service);
	return el("section", { class: "mx-auto w-full max-w-xl px-4 py-8" },
		Card(
			CardHeader(CardTitle("Book a treatment")),
			CardContent({ class: "flex flex-col gap-6" },
				RadioGroup({ value: [s, "service"], class: "flex flex-col gap-2", "aria-label": "Service" }, SERVICES.map(([id, name, minutes, price]) => Label({
					for: `bookings-02-${id}`, class: "flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-normal has-[[data-state=checked]]:border-primary"
				},
				RadioGroupItem({ value: id, id: `bookings-02-${id}` }),
				el("span", { class: "flex-1" }, name),
				el("span", { class: "text-sm text-muted-foreground" }, `${minutes} min · $${price}`)))),
				el("div", { class: "flex flex-col gap-2" }, Label("With"),
					ToggleGroup({ type: "single", variant: "outline", value: [s, "staff"], class: "justify-start" }, STAFF.map(([id, name, initials]) => ToggleGroupItem({ value: id, class: "gap-2 px-3" },
						Avatar({ class: "size-5" }, AvatarFallback({ class: "text-[9px]" }, initials)), name)))),
				el("div", { class: "flex flex-col gap-2" }, Label("Time"),
					ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [s, "time"], class: "flex-wrap justify-start" }, TIMES.map((time) => ToggleGroupItem({ value: time, class: "tabular-nums" }, time))))),
			CardFooter({ class: "flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between" },
				el("p", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (s.done ? `Booked: ${service()[1]} at ${s.time}.` : `${service()[1]} · $${service()[3]}`)),
				Button({ disabled: () => !s.time || s.done, onclick: () => {
					s.done = true;
				} }, "Confirm booking"))));
}
