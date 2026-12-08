// Ported from ReUI's c-button-group-44 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck, ChevronLeft as LucideChevronLeft, ChevronRight as LucideChevronRight, ChevronsUpDown as LucideChevronsUpDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const stages = ["Lead", "Qualified", "Proposal", "Negotiation", "Closed Won"];
const icons = {
	prev: lucideIcon("chevron-left", LucideChevronLeft, {
		"aria-hidden": "true"
	}),
	next: lucideIcon("chevron-right", LucideChevronRight, {
		"aria-hidden": "true"
	}),
	chevronsUpDown: lucideIcon("chevrons-up-down", LucideChevronsUpDown, {
		"aria-hidden": "true",
		class: "size-3.5 shrink-0 opacity-50"
	}),
	check: lucideIcon("check", LucideCheck, {
		"aria-hidden": "true",
		class: "text-primary ml-auto size-3.5"
	})
};
export default function Pattern() {
	const s = state({
		stageIndex: 2
	});
	return ButtonGroup(Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Previous stage",
		disabled: () => s.stageIndex === 0,
		onclick: () => s.stageIndex = (i => i - 1)(s.stageIndex)
	}, icons.prev), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		class: "min-w-36 justify-between"
	}, el("span", {
		class: "truncate"
	}, () => stages[s.stageIndex]), icons.chevronsUpDown)), DropdownMenuContent({
		class: "w-44"
	}, DropdownMenuGroup(DropdownMenuLabel("Jump to stage"), stages.map((stage, i) => DropdownMenuItem({
		onclick: () => s.stageIndex = i
	}, stage, () => i === s.stageIndex ? icons.check : null))))), Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Next stage",
		disabled: () => s.stageIndex === stages.length - 1,
		onclick: () => s.stageIndex = (i => i + 1)(s.stageIndex)
	}, icons.next));
}
