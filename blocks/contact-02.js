/**
 * @block contact-02
 * @title Office locations
 * @description A grid of office cards with address, local time zone, hours and a directions link, under a short heading.
 * @categories contact, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { MapPin, Clock } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MapPin, Clock });
const OFFICES = [
	{ city: "Lisbon", tag: "HQ", address: "Rua das Flores 21, 1200-195", zone: "WET (UTC+0)", hours: "Mon–Fri, 9:00–18:00" },
	{ city: "Toronto", address: "88 Harbour Street, M5J 2Z7", zone: "EST (UTC−5)", hours: "Mon–Fri, 8:30–17:30" },
	{ city: "Singapore", address: "12 Marina View, 018961", zone: "SGT (UTC+8)", hours: "Mon–Fri, 9:00–18:00" }
];

export default function Contact02() {
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-16" },
		el("div", { class: "flex flex-col gap-2" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "Visit us"),
			el("p", { class: "text-muted-foreground" }, "Three offices, one team. Drop by — the coffee is good.")),
		el("div", { class: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" },
			OFFICES.map((office) => Card(
				CardHeader(
					CardTitle({ class: "flex items-center gap-2" }, office.city, office.tag ? Badge({ variant: "secondary" }, office.tag) : null),
					CardDescription({ class: "flex items-start gap-2" }, I.MapPin({ class: "mt-0.5 size-4 shrink-0" }), office.address)),
				CardContent({ class: "flex items-center gap-2 text-sm text-muted-foreground" },
					I.Clock({ class: "size-4" }), `${office.hours} · ${office.zone}`),
				CardFooter(Button({ variant: "outline", size: "sm", as: "a", href: "#" }, "Directions"))))));
}
