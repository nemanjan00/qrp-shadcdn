/**
 * @block solution-travel-01
 * @title Flight search
 * @description A flight search form (trip type, from/to with swap, dates, passengers) above result cards with times, duration, stops and fare classes.
 * @categories solution-travel, travel, search
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, Field, FieldLabel, Input, Tabs, TabsList, TabsTrigger, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { ArrowLeftRight, Plane } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ArrowLeftRight, Plane });
const FLIGHTS = [
	{ id: 1, depart: "07:10", arrive: "09:35", duration: "2h 25m", stops: "Direct", carrier: "Northwind Air", prices: { basic: 89, standard: 129, flex: 199 } },
	{ id: 2, depart: "12:40", arrive: "16:05", duration: "3h 25m", stops: "1 stop", carrier: "Bluecrest", prices: { basic: 72, standard: 110, flex: 175 } },
	{ id: 3, depart: "18:55", arrive: "21:15", duration: "2h 20m", stops: "Direct", carrier: "Northwind Air", prices: { basic: 104, standard: 149, flex: 219 } }
];

export default function SolutionTravel01() {
	const s = state({ trip: "return", from: "Lisbon (LIS)", to: "Berlin (BER)", fare: "standard", chosen: 0 });
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8" },
		Card(CardContent({ class: "flex flex-col gap-4" },
			Tabs({ value: [s, "trip"] }, TabsList(TabsTrigger({ value: "return" }, "Return"), TabsTrigger({ value: "oneway" }, "One way"))),
			el("div", { class: "grid items-end gap-3 md:grid-cols-[1fr_auto_1fr_1fr_auto]" },
				Field(FieldLabel({ for: "travel-01-from" }, "From"), Input({ id: "travel-01-from", bind: [s, "from"] })),
				Button({ variant: "ghost", size: "icon", "aria-label": "Swap airports", onclick: () => {
					const from = s.from;
					s.from = s.to;
					s.to = from;
				} }, I.ArrowLeftRight()),
				Field(FieldLabel({ for: "travel-01-to" }, "To"), Input({ id: "travel-01-to", bind: [s, "to"] })),
				Field(FieldLabel({ for: "travel-01-date" }, "Depart"), Input({ id: "travel-01-date", type: "date", value: "2026-02-12" })),
				Button("Search")))),
		el("div", { class: "flex flex-wrap items-center justify-between gap-2" },
			el("span", { class: "text-sm text-muted-foreground" }, () => `${FLIGHTS.length} flights · ${s.from} → ${s.to}`),
			ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [s, "fare"], "aria-label": "Fare" },
				ToggleGroupItem({ value: "basic" }, "Basic"), ToggleGroupItem({ value: "standard" }, "Standard"), ToggleGroupItem({ value: "flex" }, "Flex"))),
		FLIGHTS.map((flight) => Card({ class: () => (s.chosen === flight.id ? "border-primary" : "") }, CardContent({ class: "flex flex-wrap items-center gap-4" },
			el("div", { class: "flex items-center gap-3" },
				el("span", { class: "text-lg font-semibold tabular-nums" }, flight.depart),
				el("div", { class: "flex flex-col items-center text-xs text-muted-foreground" }, I.Plane({ class: "size-4" }), flight.duration),
				el("span", { class: "text-lg font-semibold tabular-nums" }, flight.arrive)),
			el("div", { class: "flex flex-1 flex-col text-sm" }, el("span", {}, flight.carrier), el("span", { class: "text-muted-foreground" }, flight.stops)),
			flight.stops === "Direct" ? Badge({ variant: "secondary" }, "Direct") : null,
			el("span", { class: "text-xl font-semibold tabular-nums" }, () => `€${flight.prices[s.fare]}`),
			Button({ variant: () => (s.chosen === flight.id ? "default" : "outline"), onclick: () => {
				s.chosen = flight.id;
			} }, () => (s.chosen === flight.id ? "Selected" : "Select"))))));
}
