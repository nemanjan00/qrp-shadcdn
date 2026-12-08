// Ported from ReUI's c-select-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Field, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, cn } from "@nemanjan00/qrp-shadcdn";
import { X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const frameworks = [{
	value: "next",
	label: "Next.js"
}, {
	value: "svelte",
	label: "SvelteKit"
}, {
	value: "nuxt",
	label: "Nuxt.js"
}, {
	value: "remix",
	label: "Remix"
}, {
	value: "astro",
	label: "Astro"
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
		class: () => cn(s.value !== "" && "[&>svg:last-child]:hidden!")
	}, SelectValue({
		placeholder: "Select framework"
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
	}, "Clear selection")) : null), SelectContent({
		position: "popper"
	}, frameworks.map(framework => SelectItem({
		value: framework.value
	}, framework.label))));
	return Field({
		class: "max-w-xs"
	}, when(() => s.value || "__empty__", () => [...keyed().childNodes]));
}
