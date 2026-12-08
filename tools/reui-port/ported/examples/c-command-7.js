// Ported from ReUI's c-command-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@nemanjan00/qrp-shadcdn";
import { FileText as LucideFileText, House as LucideHouse, Inbox as LucideInbox, LogOut as LucideLogOut, Moon as LucideMoon, Plus as LucidePlus, UserPlus as LucideUserPlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		open: false
	});
	return [Button({
		onclick: () => s.open = true,
		variant: "outline"
	}, "Quick Actions"), CommandDialog({
		open: [s, "open"],
		// radix-vega's CommandDialog has no close button unless asked (new-york's does).
		showCloseButton: false
	}, Command({
		class: "**:data-[selected=true]:bg-muted **:data-selected:bg-transparent"
	}, CommandInput({
		placeholder: "What do you need?"
	}), CommandList(CommandEmpty("No actions found."), CommandGroup({
		heading: "Create"
	}, CommandItem(lucideIcon("plus", LucidePlus, {}), el("span", {}, "New Project"), CommandShortcut("⌘N")), CommandItem(lucideIcon("file-text", LucideFileText, {}), el("span", {}, "New Document"), CommandShortcut("⌘⇧N")), CommandItem(lucideIcon("user-plus", LucideUserPlus, {}), el("span", {}, "Invite Member"), CommandShortcut("⌘I"))), CommandSeparator(), CommandGroup({
		heading: "Navigate"
	}, CommandItem(lucideIcon("house", LucideHouse, {}), el("span", {}, "Go to Dashboard"), CommandShortcut("⌘D")), CommandItem(lucideIcon("inbox", LucideInbox, {}), el("span", {}, "Go to Inbox"), CommandShortcut("⌘⇧I"))), CommandSeparator(), CommandGroup({
		heading: "System"
	}, CommandItem(lucideIcon("moon", LucideMoon, {}), el("span", {}, "Toggle Dark Mode"), CommandShortcut("⌘⇧D")), CommandItem(lucideIcon("log-out", LucideLogOut, {}), el("span", {}, "Sign Out"), CommandShortcut("⌘Q"))))))];
}
