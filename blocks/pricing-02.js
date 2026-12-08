/**
 * @block pricing-02
 * @title Usage-based pricing calculator
 * @description A seat and usage slider calculator that shows a live monthly estimate and a line-item breakdown next to the plan summary.
 * @categories pricing, marketing, billing
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Label, Separator, Slider } from "@nemanjan00/qrp-shadcdn";

const SEAT_PRICE = 12;
const EVENT_PRICE_PER_MILLION = 9;
const INCLUDED_EVENTS = 1;

const money = (value) => value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function Pricing02() {
	const s = state({ seats: 8, events: 4 });
	const seatCost = () => s.seats * SEAT_PRICE;
	const eventCost = () => Math.max(0, s.events - INCLUDED_EVENTS) * EVENT_PRICE_PER_MILLION;
	const row = (label, value) => el("div", { class: "flex items-center justify-between text-sm" },
		el("span", { class: "text-muted-foreground" }, label), el("span", { class: "tabular-nums" }, value));
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-6 px-4 py-16 lg:grid-cols-[3fr_2fr]" },
		Card(
			CardHeader(CardTitle("Estimate your bill"), CardDescription("Move the sliders to match your team. You only pay for what you use.")),
			CardContent({ class: "flex flex-col gap-8" },
				el("div", { class: "flex flex-col gap-3" },
					el("div", { class: "flex justify-between" }, Label("Seats"), el("span", { class: "text-sm font-medium tabular-nums" }, () => String(s.seats))),
					Slider({ value: [s, "seats"], min: 1, max: 100, "aria-label": "Seats" })),
				el("div", { class: "flex flex-col gap-3" },
					el("div", { class: "flex justify-between" }, Label("Events per month (millions)"), el("span", { class: "text-sm font-medium tabular-nums" }, () => `${s.events}M`)),
					Slider({ value: [s, "events"], min: 0, max: 50, "aria-label": "Events per month" })))),
		Card({ class: "bg-muted/40" },
			CardHeader(CardTitle("Team plan"), CardDescription("Billed monthly, cancel any time")),
			CardContent({ class: "flex flex-col gap-3" },
				row(() => `${s.seats} seats × ${money(SEAT_PRICE)}`, () => money(seatCost())),
				row(`Events over ${INCLUDED_EVENTS}M included`, () => money(eventCost())),
				Separator(),
				el("div", { class: "flex items-baseline justify-between" },
					el("span", { class: "font-medium" }, "Monthly total"),
					el("span", { class: "text-3xl font-semibold tabular-nums" }, () => money(seatCost() + eventCost())))),
			CardFooter(Button({ class: "w-full" }, "Start with this plan"))));
}
