/**
 * @block whiteboard-02
 * @title Sketch pad
 * @description A drawing surface with pen colours, stroke width, undo and clear, drawing smooth SVG paths from pointer input.
 * @categories whiteboard, drawing
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Button, Slider, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { Undo2, Eraser } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Undo2, Eraser });
const PENS = { ink: "var(--foreground)", red: "var(--color-red-500)", blue: "var(--color-blue-500)", green: "var(--color-emerald-500)" };
const pathOf = (points) => points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");

export default function Whiteboard02() {
	const s = state({ pen: "ink", width: 3, strokes: [], next: 1 });
	const start = (event) => {
		const svg = event.currentTarget;
		const box = svg.getBoundingClientRect();
		const at = (pointer) => [pointer.clientX - box.left, pointer.clientY - box.top];
		const stroke = { id: s.next, color: PENS[s.pen], width: s.width, points: [at(event)] };
		s.next += 1;
		s.strokes = s.strokes.concat([stroke]);
		svg.setPointerCapture(event.pointerId);
		const onMove = (moveEvent) => {
			s.strokes = s.strokes.map((entry) => (entry.id === stroke.id ? { ...entry, points: entry.points.concat([at(moveEvent)]) } : entry));
		};
		const onUp = () => {
			svg.removeEventListener("pointermove", onMove);
			svg.removeEventListener("pointerup", onUp);
		};
		svg.addEventListener("pointermove", onMove);
		svg.addEventListener("pointerup", onUp);
	};
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex flex-wrap items-center gap-3" },
			ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [s, "pen"], "aria-label": "Pen colour" },
				Object.keys(PENS).map((pen) => ToggleGroupItem({ value: pen, "aria-label": pen }, el("span", { class: "size-3.5 rounded-full", style: `background: ${PENS[pen]}` })))),
			el("div", { class: "flex w-40 items-center gap-2 text-sm" }, "Size", Slider({ value: [s, "width"], min: 1, max: 12, "aria-label": "Stroke width" })),
			el("div", { class: "ml-auto flex gap-2" },
				Button({ variant: "outline", size: "sm", disabled: () => s.strokes.length === 0, onclick: () => {
					s.strokes = s.strokes.slice(0, -1);
				} }, I.Undo2(), "Undo"),
				Button({ variant: "outline", size: "sm", disabled: () => s.strokes.length === 0, onclick: () => {
					s.strokes = [];
				} }, I.Eraser(), "Clear"))),
		el("svg", { class: "h-[420px] w-full touch-none rounded-lg border bg-card", role: "img", "aria-label": () => `Sketch with ${s.strokes.length} strokes`, onpointerdown: start },
			list(() => s.strokes, (stroke) => stroke.id, (stroke) => el("path", {
				d: () => pathOf((s.strokes.find((entry) => entry.id === stroke.id) || stroke).points),
				fill: "none",
				stroke: stroke.color,
				"stroke-width": String(stroke.width),
				"stroke-linecap": "round",
				"stroke-linejoin": "round"
			}))));
}
