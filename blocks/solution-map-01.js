/**
 * @block solution-map-01
 * @title Store locator
 * @description A store locator: searchable list of locations beside a stylised map with pins; selecting a store highlights its pin and shows hours and directions.
 * @categories solution-map, map, retail
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Input } from "@nemanjan00/qrp-shadcdn";
import { MapPin } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MapPin });
const STORES = [
	{ id: "s1", name: "Harbour Street", address: "88 Harbour St", x: 22, y: 64, open: true, hours: "9–20" },
	{ id: "s2", name: "Old Town", address: "4 Market Sq", x: 48, y: 38, open: true, hours: "10–19" },
	{ id: "s3", name: "University", address: "210 College Rd", x: 70, y: 22, open: false, hours: "Opens 11" },
	{ id: "s4", name: "Riverside", address: "15 Quay Walk", x: 78, y: 72, open: true, hours: "8–22" }
];

export default function SolutionMap01() {
	const s = state({ query: "", selected: "s2" });
	const visible = () => STORES.filter((store) => `${store.name} ${store.address}`.toLowerCase().includes(s.query.toLowerCase()));
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-4 px-4 py-8 md:grid-cols-[280px_1fr]" },
		el("div", { class: "flex flex-col gap-3" },
			Input({ type: "search", placeholder: "Search stores", "aria-label": "Search stores", bind: [s, "query"] }),
			el("ul", { class: "flex flex-col gap-2" }, list(visible, (store) => store.id, (store) => el("li", {}, el("button", {
				type: "button",
				"aria-pressed": () => String(s.selected === store.id),
				class: () => `flex w-full flex-col gap-1 rounded-lg border p-3 text-left ${s.selected === store.id ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`,
				onclick: () => {
					s.selected = store.id;
				}
			},
			el("span", { class: "flex items-center justify-between gap-2 font-medium" }, store.name, Badge({ variant: store.open ? "secondary" : "outline" }, store.open ? "Open" : "Closed")),
			el("span", { class: "text-sm text-muted-foreground" }, `${store.address} · ${store.hours}`)))))),
		el("div", { class: "relative aspect-[4/3] overflow-hidden rounded-xl border bg-[linear-gradient(135deg,var(--muted)_25%,transparent_25%,transparent_50%,var(--muted)_50%,var(--muted)_75%,transparent_75%)] bg-[length:40px_40px]", role: "img", "aria-label": "Map of stores" },
			el("div", { class: "absolute inset-x-0 top-1/2 h-3 -rotate-6 bg-sky-300/60 dark:bg-sky-800/60" }),
			STORES.map((store) => el("button", {
				type: "button",
				"aria-label": store.name,
				class: () => `absolute -translate-x-1/2 -translate-y-full transition-transform ${s.selected === store.id ? "scale-125 text-primary" : "text-muted-foreground"}`,
				style: `left: ${store.x}%; top: ${store.y}%`,
				onclick: () => {
					s.selected = store.id;
				}
			}, I.MapPin({ class: "size-7 fill-background" }))),
			el("div", { class: "absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2 rounded-lg border bg-background/95 p-3 text-sm shadow-sm" },
				el("span", {}, () => STORES.find((store) => store.id === s.selected).address),
				Button({ size: "sm" }, "Directions"))));
}
