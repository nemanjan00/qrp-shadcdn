// Ported from ReUI's c-command-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
const users = [{
	name: "Alex Johnson",
	email: "alex@example.com",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	role: "Admin"
}, {
	name: "Sarah Chen",
	email: "sarah@example.com",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	role: "Editor"
}, {
	name: "David Kim",
	email: "david@example.com",
	avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	role: "Viewer"
}, {
	name: "Emma Wilson",
	email: "emma@example.com",
	avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
	role: "Admin"
}, {
	name: "Michael Rodriguez",
	email: "michael@example.com",
	avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
	role: "Editor"
}];
export default function Pattern() {
	const s = state({
		open: false
	});
	return [Button({
		onclick: () => s.open = true,
		variant: "outline"
	}, "Search Users"), CommandDialog({
		open: [s, "open"],
		// radix-vega's CommandDialog has no close button unless asked (new-york's does).
		showCloseButton: false
	}, Command({
		class: "**:data-[selected=true]:bg-muted **:data-selected:bg-transparent"
	}, CommandInput({
		placeholder: "Search by name or email..."
	}), CommandList(CommandEmpty("No users found."), CommandGroup({
		heading: "Team Members"
	}, users.map(user => CommandItem({
		class: "gap-2 py-2"
	}, Avatar({
		class: "size-6 shrink-0"
	}, AvatarImage({
		src: user.avatar,
		alt: user.name
	}), AvatarFallback({
		class: "text-xs"
	}, user.name.split(" ").map(n => n[0]).join(""))), el("div", {
		class: "flex flex-1 flex-col"
	}, el("span", {
		class: "text-sm font-medium"
	}, user.name), el("span", {
		class: "text-muted-foreground text-xs"
	}, user.email)), el("div", {
		class: "ml-auto",
		"data-slot": "command-shortcut"
	}, Badge({
		variant: user.role === "Admin" ? "primary-light" : user.role === "Editor" ? "info-light" : "success-light",
		size: "sm"
	}, user.role))))))))];
}
