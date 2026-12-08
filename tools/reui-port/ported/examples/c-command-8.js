// Ported from ReUI's c-command-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@nemanjan00/qrp-shadcdn";
import { BookOpen as LucideBookOpen, Clock as LucideClock, LifeBuoy as LucideLifeBuoy, MessageSquare as LucideMessageSquare, Star as LucideStar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		open: false
	});
	return [Button({
		onclick: () => s.open = true,
		variant: "outline"
	}, "Search Everything"), CommandDialog({
		open: [s, "open"],
		// radix-vega's CommandDialog has no close button unless asked (new-york's does).
		showCloseButton: false
	}, Command({
		class: "**:data-[selected=true]:bg-muted **:data-selected:bg-transparent"
	}, CommandInput({
		placeholder: "Search or jump to..."
	}), CommandList(CommandEmpty("No results found."), CommandGroup({
		heading: "Favorites"
	}, CommandItem(lucideIcon("star", LucideStar, {
		class: "text-yellow-500"
	}), el("span", {}, "Design System")), CommandItem(lucideIcon("star", LucideStar, {
		class: "text-yellow-500"
	}), el("span", {}, "API Documentation"))), CommandSeparator(), CommandGroup({
		heading: "Recent"
	}, CommandItem(lucideIcon("clock", LucideClock, {
		class: "text-muted-foreground"
	}), el("span", {}, "Dashboard Analytics"), el("div", {
		class: "ml-auto",
		"data-slot": "command-shortcut"
	}, el("span", {}, "2m ago"))), CommandItem(lucideIcon("clock", LucideClock, {
		class: "text-muted-foreground"
	}), el("span", {}, "User Settings"), el("div", {
		class: "ml-auto",
		"data-slot": "command-shortcut"
	}, el("span", {}, "15m ago"))), CommandItem(lucideIcon("clock", LucideClock, {
		class: "text-muted-foreground"
	}), el("div", {
		class: "flex flex-1 items-center justify-between"
	}, el("span", {}, "Team Members"), el("div", {
		class: "ml-auto",
		"data-slot": "command-shortcut"
	}, el("span", {}, "1h ago")))), CommandItem(lucideIcon("clock", LucideClock, {
		class: "text-muted-foreground"
	}), el("span", {}, "Billing & Plans"), el("div", {
		class: "ml-auto",
		"data-slot": "command-shortcut"
	}, el("span", {}, "2h ago")))), CommandSeparator(), CommandGroup({
		heading: "Quick Links"
	}, CommandItem(lucideIcon("book-open", LucideBookOpen, {}), el("span", {}, "Documentation")), CommandItem(lucideIcon("life-buoy", LucideLifeBuoy, {}), el("span", {}, "Help & Support")), CommandItem(lucideIcon("message-square", LucideMessageSquare, {}), el("span", {}, "Contact Us"))))))];
}
