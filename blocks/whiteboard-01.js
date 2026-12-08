/**
 * @block whiteboard-01
 * @title Sticky-note board
 * @description A freeform canvas of sticky notes: add notes in four colours, drag them with the pointer, edit text inline and delete; a toolbar floats on top.
 * @categories whiteboard, collaboration
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Button, ButtonGroup, Separator } from "@nemanjan00/qrp-shadcdn";
import { StickyNote, Trash2 } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ StickyNote, Trash2 });
const COLORS = { yellow: "bg-yellow-200 text-yellow-950", pink: "bg-pink-200 text-pink-950", blue: "bg-sky-200 text-sky-950", green: "bg-lime-200 text-lime-950" };
const NOTE = 144;

export default function Whiteboard01() {
	const s = state({ next: 4, selected: null, notes: [
		{ id: 1, x: 24, y: 72, color: "yellow", text: "Onboarding is too long" },
		{ id: 2, x: 200, y: 110, color: "pink", text: "Skip the survey?" },
		{ id: 3, x: 110, y: 280, color: "blue", text: "Try a checklist instead" }
	] });
	const move = (id, x, y) => {
		s.notes = s.notes.map((note) => (note.id === id ? { ...note, x, y } : note));
	};
	const drag = (note) => (event) => {
		if (event.target.closest("[contenteditable], button")) {
			return;
		}
		const board = event.currentTarget.parentElement.getBoundingClientRect();
		const startX = event.clientX - note.x;
		const startY = event.clientY - note.y;
		s.selected = note.id;
		const onMove = (moveEvent) => move(note.id,
			Math.max(0, Math.min(board.width - NOTE, moveEvent.clientX - startX)),
			Math.max(48, Math.min(board.height - NOTE, moveEvent.clientY - startY)));
		const onUp = () => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
		};
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
	};
	const add = (color) => {
		s.notes = s.notes.concat([{ id: s.next, x: 40 + (s.next % 5) * 30, y: 80 + (s.next % 4) * 30, color, text: "New idea" }]);
		s.selected = s.next;
		s.next += 1;
	};
	return el("div", { class: "relative h-[560px] w-full touch-none overflow-hidden bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-[length:20px_20px]", role: "application", "aria-label": "Whiteboard" },
		el("div", { class: "absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-lg border bg-background p-1 shadow-sm" },
			ButtonGroup(Object.keys(COLORS).map((color) => Button({ variant: "ghost", size: "icon-sm", "aria-label": `Add ${color} note`, onclick: () => add(color) },
				el("span", { class: `size-4 rounded-sm ${COLORS[color]}` })))),
			Separator({ orientation: "vertical", class: "h-6" }),
			Button({ variant: "ghost", size: "icon-sm", "aria-label": "Delete selected note", disabled: () => s.selected === null, onclick: () => {
				s.notes = s.notes.filter((note) => note.id !== s.selected);
				s.selected = null;
			} }, I.Trash2())),
		list(() => s.notes, (note) => note.id, (note) => el("div", {
			class: () => `absolute flex size-36 cursor-grab flex-col gap-1 rounded-sm p-3 shadow-md active:cursor-grabbing ${COLORS[note.color]} ${s.selected === note.id ? "ring-2 ring-primary" : ""}`,
			style: () => {
				const current = s.notes.find((entry) => entry.id === note.id) || note;
				return `left: ${current.x}px; top: ${current.y}px`;
			},
			onpointerdown: drag(note)
		},
		I.StickyNote({ class: "size-3.5 opacity-50" }),
		el("div", { contenteditable: "true", class: "flex-1 text-sm outline-none", "aria-label": "Note text", onfocus: () => {
			s.selected = note.id;
		} }, note.text))));
}
