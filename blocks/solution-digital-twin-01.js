/**
 * @block solution-digital-twin-01
 * @title Floor sensor map
 * @description A schematic floor plan of rooms coloured by live temperature, with a sensor detail panel for the selected room and simulated readings that update.
 * @categories solution-digital-twin, iot, monitoring
 */
import { el, state, onDispose } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";

const ROOMS = [
	{ id: "lab", name: "Lab", x: 0, y: 0, w: 2, h: 2 },
	{ id: "office", name: "Office", x: 2, y: 0, w: 2, h: 1 },
	{ id: "server", name: "Server room", x: 2, y: 1, w: 1, h: 1 },
	{ id: "store", name: "Storage", x: 3, y: 1, w: 1, h: 1 },
	{ id: "hall", name: "Hall", x: 0, y: 2, w: 4, h: 1 }
];
const TICK_MS = 2000;
const tone = (temperature) => {
	if (temperature >= 26) {
		return "bg-rose-500/70";
	}
	return temperature >= 22 ? "bg-amber-400/70" : "bg-sky-400/60";
};

export default function SolutionDigitalTwin01() {
	const s = state({ selected: "server", temps: { lab: 21.4, office: 22.8, server: 26.9, store: 18.2, hall: 20.5 }, tick: 0 });
	const timer = setInterval(() => {
		s.tick += 1;
		s.temps = Object.fromEntries(Object.entries(s.temps).map(([id, value]) => [id, Math.round((value + Math.sin(s.tick + value) * 0.2) * 10) / 10]));
	}, TICK_MS);
	onDispose(() => clearInterval(timer));
	const room = () => ROOMS.find((entry) => entry.id === s.selected);
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-4 px-4 py-8 md:grid-cols-[2fr_1fr]" },
		Card(
			CardHeader(CardTitle("Building A · floor 2"), CardDescription("Tap a room for its sensors")),
			CardContent(el("div", { class: "grid aspect-[4/3] grid-cols-4 grid-rows-3 gap-1.5" }, ROOMS.map((entry) => el("button", {
				type: "button",
				class: () => `flex flex-col items-start justify-end rounded-md p-2 text-left text-xs font-medium text-foreground ${tone(s.temps[entry.id])} ${s.selected === entry.id ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`,
				style: `grid-column: ${entry.x + 1} / span ${entry.w}; grid-row: ${entry.y + 1} / span ${entry.h}`,
				"aria-pressed": () => String(s.selected === entry.id),
				onclick: () => {
					s.selected = entry.id;
				}
			}, entry.name, el("span", { class: "tabular-nums" }, () => `${s.temps[entry.id].toFixed(1)} °C`)))))),
		Card({ class: "h-fit" },
			CardHeader(CardTitle(() => room().name), CardDescription("Live sensors")),
			CardContent(el("dl", { class: "grid grid-cols-2 gap-y-3 text-sm" },
				el("dt", { class: "text-muted-foreground" }, "Temperature"), el("dd", { class: "text-right tabular-nums" }, () => `${s.temps[s.selected].toFixed(1)} °C`),
				el("dt", { class: "text-muted-foreground" }, "Humidity"), el("dd", { class: "text-right tabular-nums" }, () => `${Math.round(40 + s.temps[s.selected])}%`),
				el("dt", { class: "text-muted-foreground" }, "CO₂"), el("dd", { class: "text-right tabular-nums" }, () => `${Math.round(420 + s.temps[s.selected] * 9)} ppm`),
				el("dt", { class: "text-muted-foreground" }, "Status"), el("dd", { class: "text-right" }, () => Badge({ variant: s.temps[s.selected] >= 26 ? "destructive" : "secondary" }, s.temps[s.selected] >= 26 ? "Too warm" : "Normal"))))));
}
