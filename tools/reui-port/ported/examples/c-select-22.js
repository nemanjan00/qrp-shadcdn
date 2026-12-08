// Ported from ReUI's c-select-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Field, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
import { ChevronsUpDown as LucideChevronsUpDown, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const items = [{
	label: "Apple",
	value: "apple"
}, {
	label: "Banana",
	value: "banana"
}, {
	label: "Blueberry",
	value: "blueberry"
}, {
	label: "Grapes",
	value: "grapes"
}, {
	label: "Pineapple",
	value: "pineapple"
}, {
	label: "Strawberry",
	value: "strawberry"
}];
export default function Pattern() {
	const s = state({
		value: ""
	});
	const handleClear = e => {
		e.preventDefault();
		e.stopPropagation();
		s.value = "";
	};
	// `key={value}`: React remounts the Select on every change.
	const keyed = () => Select({
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		}
	}, SelectTrigger({
		class: "w-[200px] [&>svg:last-child]:hidden!"
	}, SelectValue({
		placeholder: "Select an option"
	}), () => s.value !== "" ? el("div", {
		role: "button",
		tabindex: -1,
		onclick: handleClear,
		onpointerdown: e => {
			e.preventDefault();
			e.stopPropagation();
		},
		class: "text-muted-foreground hover:text-foreground flex size-4 items-center justify-center rounded-sm opacity-70 transition-opacity hover:opacity-100 focus:outline-none"
	}, lucideIcon("x", LucideX, {
		class: "size-4"
	}), el("span", {
		class: "sr-only"
	}, "Clear selection")) : lucideIcon("chevrons-up-down", LucideChevronsUpDown, {
		class: "text-muted-foreground size-4"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(items.map(item => SelectItem({
		value: item.value
	}, item.label)))));
	return Field({
		class: "max-w-xs"
	}, when(() => s.value || "__empty__", () => [...keyed().childNodes]));
}
