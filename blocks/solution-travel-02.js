/**
 * @block solution-travel-02
 * @title Trip itinerary
 * @description A day-by-day trip itinerary: day tabs, a timeline of flights, hotel and activities with times and confirmation codes, plus a packing checklist.
 * @categories solution-travel, travel, timeline
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardHeader, CardTitle, Checkbox, Label, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Plane, BedDouble, Ticket, Utensils } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plane, BedDouble, Ticket, Utensils });
const DAYS = {
	1: [[I.Plane, "07:10", "Flight LIS → BER", "NW 418"], [I.BedDouble, "15:00", "Check in, Hotel Spree", "HS-22841"], [I.Utensils, "20:00", "Dinner at Kreuzberg", ""]],
	2: [[I.Ticket, "10:00", "Museum Island tour", "MI-0912"], [I.Utensils, "13:30", "Lunch by the river", ""]],
	3: [[I.BedDouble, "11:00", "Check out", ""], [I.Plane, "18:55", "Flight BER → LIS", "NW 421"]]
};
const PACKING = ["Passport", "Charger", "Rain jacket", "Museum tickets"];

export default function SolutionTravel02() {
	const s = state({ day: "1", packed: ["Passport"] });
	return el("section", { class: "mx-auto grid w-full max-w-4xl gap-4 px-4 py-8 md:grid-cols-[2fr_1fr]" },
		Card(
			CardHeader({ class: "flex flex-col gap-3" }, CardTitle("Berlin · Feb 12–14"),
				Tabs({ value: [s, "day"] }, TabsList(Object.keys(DAYS).map((day) => TabsTrigger({ value: day }, `Day ${day}`))))),
			CardContent(when(() => s.day, (day) => el("ol", { class: "relative flex flex-col gap-5 border-l pl-6" }, DAYS[day].map(([icon, time, title, code]) => el("li", { class: "relative flex flex-col gap-1" },
				el("span", { class: "absolute top-0 -left-[2.3rem] flex size-7 items-center justify-center rounded-full border bg-background" }, icon({ class: "size-3.5" })),
				el("span", { class: "text-xs text-muted-foreground tabular-nums" }, time),
				el("span", { class: "font-medium" }, title),
				code ? Badge({ variant: "outline", class: "w-fit font-mono" }, code) : null)))))),
		Card({ class: "h-fit" },
			CardHeader(CardTitle({ class: "text-base" }, "Packing list")),
			CardContent({ class: "flex flex-col gap-2" }, PACKING.map((item, index) => el("div", { class: "flex items-center gap-2" },
				Checkbox({ id: `travel-02-${index}`, checked: () => s.packed.includes(item), onCheckedChange: (on) => {
					s.packed = on === true ? s.packed.concat([item]) : s.packed.filter((value) => value !== item);
				} }),
				Label({ for: `travel-02-${index}`, class: "font-normal" }, item))))));
}
