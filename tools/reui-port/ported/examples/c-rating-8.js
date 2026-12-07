// Ported from ReUI's c-rating-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { cn } from "@nemanjan00/qrp-shadcdn";
const emojis = [{
	value: 1,
	emoji: "😞",
	label: "Terrible"
}, {
	value: 2,
	emoji: "😕",
	label: "Bad"
}, {
	value: 3,
	emoji: "😐",
	label: "Okay"
}, {
	value: 4,
	emoji: "😊",
	label: "Good"
}, {
	value: 5,
	emoji: "🤩",
	label: "Amazing"
}];
export default function Pattern() {
	const s = state({
		selected: null
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-xs flex-col items-center gap-3"
	}, el("p", {
		class: "text-sm font-medium"
	}, "How was your experience?"), el("div", {
		class: "flex gap-2"
	}, emojis.map(item => el("button", {
		type: "button",
		onclick: () => s.selected = item.value,
		class: () => cn("rounded-lg flex size-10 items-center justify-center border-2 text-2xl transition-all", s.selected === item.value ? "border-border bg-muted scale-110" : "hover:bg-muted border-transparent")
	}, item.emoji))), when(() => s.selected, () => el("p", {
		class: "text-muted-foreground text-sm"
	}, () => emojis.find(e => e.value === s.selected)?.label)));
}
