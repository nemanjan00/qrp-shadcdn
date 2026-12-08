// Ported from ReUI's c-command-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@nemanjan00/qrp-shadcdn";
import { CreditCard as LucideCreditCard, Settings as LucideSettings, User as LucideUser } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		open: false
	});
	return [Button({
		onclick: () => s.open = true,
		variant: "outline"
	}, "Open Command"), CommandDialog({
		open: [s, "open"],
		// radix-vega's CommandDialog has no close button unless asked (new-york's does).
		showCloseButton: false
	}, Command({
		class: "**:data-[selected=true]:bg-muted **:data-selected:bg-transparent"
	}, CommandInput({
		placeholder: "Type a command or search..."
	}), CommandList(CommandEmpty("No results found."), CommandGroup({
		heading: "Settings"
	}, CommandItem(lucideIcon("user", LucideUser, {}), el("span", {}, "Profile"), CommandShortcut("⌘P")), CommandItem(lucideIcon("credit-card", LucideCreditCard, {}), el("span", {}, "Billing"), CommandShortcut("⌘B")), CommandItem(lucideIcon("settings", LucideSettings, {}), el("span", {}, "Settings"), CommandShortcut("⌘S"))))))];
}
