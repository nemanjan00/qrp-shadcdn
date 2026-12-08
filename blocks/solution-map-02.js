/**
 * @block solution-map-02
 * @title Delivery route tracker
 * @description A delivery route drawn as an SVG path with numbered stops, the courier's progress along it and an ETA list that marks completed stops.
 * @categories solution-map, map, logistics
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";

const STOPS = [
	{ x: 40, y: 220, label: "Depot", eta: "08:00", done: true },
	{ x: 140, y: 150, label: "Baker St 12", eta: "08:25", done: true },
	{ x: 260, y: 180, label: "Elm Row 4", eta: "08:50", done: false, current: true },
	{ x: 330, y: 80, label: "Hill Rd 77", eta: "09:20", done: false },
	{ x: 440, y: 120, label: "Quay Walk 15", eta: "09:45", done: false }
];
const PATH = STOPS.map((stop, index) => `${index ? "L" : "M"}${stop.x} ${stop.y}`).join(" ");
const DONE_PATH = STOPS.slice(0, 3).map((stop, index) => `${index ? "L" : "M"}${stop.x} ${stop.y}`).join(" ");

export default function SolutionMap02() {
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-4 px-4 py-8 lg:grid-cols-[3fr_2fr]" },
		Card({ class: "min-w-0" },
			CardHeader(CardTitle("Route 14"), CardDescription("Courier: Dario · 2 of 5 stops done")),
			CardContent(el("svg", { viewBox: "0 0 480 260", class: "w-full rounded-lg bg-muted/40", role: "img", "aria-label": "Delivery route map" },
				el("path", { d: PATH, fill: "none", stroke: "var(--border)", "stroke-width": "6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
				el("path", { d: DONE_PATH, fill: "none", stroke: "var(--primary)", "stroke-width": "6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
				STOPS.map((stop, index) => el("g", {},
					el("circle", { cx: String(stop.x), cy: String(stop.y), r: stop.current ? "14" : "11", fill: stop.done || stop.current ? "var(--primary)" : "var(--background)", stroke: "var(--primary)", "stroke-width": "3" }),
					el("text", { x: String(stop.x), y: String(stop.y + 4), "text-anchor": "middle", "font-size": "11", "font-weight": "600", fill: stop.done || stop.current ? "var(--primary-foreground)" : "var(--foreground)" }, String(index))))))),
		Card(
			CardHeader(CardTitle({ class: "text-base" }, "Stops")),
			CardContent(el("ol", { class: "flex flex-col gap-3" }, STOPS.map((stop, index) => el("li", { class: "flex items-center gap-3 text-sm" },
				el("span", { class: "flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs tabular-nums" }, String(index)),
				el("span", { class: `flex-1 ${stop.done ? "text-muted-foreground line-through" : ""}` }, stop.label),
				stop.current ? Badge("Next") : el("span", { class: "tabular-nums text-muted-foreground" }, stop.eta)))))));
}
