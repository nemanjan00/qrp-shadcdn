// Ported from ReUI's c-command-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut } from "@nemanjan00/qrp-shadcdn";
import { Bell as LucideBell, Calculator as LucideCalculator, Calendar as LucideCalendar, Clipboard as LucideClipboard, Code as LucideCode, Copy as LucideCopy, CreditCard as LucideCreditCard, FileText as LucideFileText, Folder as LucideFolder, FolderPlus as LucideFolderPlus, HelpCircle as LucideHelpCircle, House as LucideHouse, Image as LucideImage, Inbox as LucideInbox, LayoutGrid as LucideLayoutGrid, List as LucideList, Plus as LucidePlus, Scissors as LucideScissors, Settings as LucideSettings, Trash as LucideTrash, User as LucideUser, ZoomIn as LucideZoomIn, ZoomOut as LucideZoomOut } from "lucide";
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
		heading: "Navigation"
	}, CommandItem(lucideIcon("house", LucideHouse, {}), el("span", {}, "Home"), CommandShortcut("⌘H")), CommandItem(lucideIcon("inbox", LucideInbox, {}), el("span", {}, "Inbox"), CommandShortcut("⌘I")), CommandItem(lucideIcon("file-text", LucideFileText, {}), el("span", {}, "Documents"), CommandShortcut("⌘D")), CommandItem(lucideIcon("folder", LucideFolder, {}), el("span", {}, "Folders"), CommandShortcut("⌘F"))), CommandSeparator(), CommandGroup({
		heading: "Actions"
	}, CommandItem(lucideIcon("plus", LucidePlus, {}), el("span", {}, "New File"), CommandShortcut("⌘N")), CommandItem(lucideIcon("folder-plus", LucideFolderPlus, {}), el("span", {}, "New Folder"), CommandShortcut("⇧⌘N")), CommandItem(lucideIcon("copy", LucideCopy, {}), el("span", {}, "Copy"), CommandShortcut("⌘C")), CommandItem(lucideIcon("scissors", LucideScissors, {}), el("span", {}, "Cut"), CommandShortcut("⌘X")), CommandItem(lucideIcon("clipboard", LucideClipboard, {}), el("span", {}, "Paste"), CommandShortcut("⌘V")), CommandItem(lucideIcon("trash", LucideTrash, {}), el("span", {}, "Delete"), CommandShortcut("⌫"))), CommandSeparator(), CommandGroup({
		heading: "View"
	}, CommandItem(lucideIcon("layout-grid", LucideLayoutGrid, {}), el("span", {}, "Grid View")), CommandItem(lucideIcon("list", LucideList, {}), el("span", {}, "List View")), CommandItem(lucideIcon("zoom-in", LucideZoomIn, {}), el("span", {}, "Zoom In"), CommandShortcut("⌘+")), CommandItem(lucideIcon("zoom-out", LucideZoomOut, {}), el("span", {}, "Zoom Out"), CommandShortcut("⌘-"))), CommandSeparator(), CommandGroup({
		heading: "Account"
	}, CommandItem(lucideIcon("user", LucideUser, {}), el("span", {}, "Profile"), CommandShortcut("⌘P")), CommandItem(lucideIcon("credit-card", LucideCreditCard, {}), el("span", {}, "Billing"), CommandShortcut("⌘B")), CommandItem(lucideIcon("settings", LucideSettings, {}), el("span", {}, "Settings"), CommandShortcut("⌘S")), CommandItem(lucideIcon("bell", LucideBell, {}), el("span", {}, "Notifications")), CommandItem(lucideIcon("help-circle", LucideHelpCircle, {}), el("span", {}, "Help & Support"))), CommandSeparator(), CommandGroup({
		heading: "Tools"
	}, CommandItem(lucideIcon("calculator", LucideCalculator, {}), el("span", {}, "Calculator")), CommandItem(lucideIcon("calendar", LucideCalendar, {}), el("span", {}, "Calendar")), CommandItem(lucideIcon("image", LucideImage, {}), el("span", {}, "Image Editor")), CommandItem(lucideIcon("code", LucideCode, {}), el("span", {}, "Code Editor"))))))];
}
