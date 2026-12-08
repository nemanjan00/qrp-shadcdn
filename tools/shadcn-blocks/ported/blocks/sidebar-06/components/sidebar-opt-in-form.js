// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block sidebar-06: sidebar-06/components/sidebar-opt-in-form.tsx.
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, SidebarInput } from "@nemanjan00/qrp-shadcdn";
export function SidebarOptInForm() {
	return Card({
		class: "gap-2 py-4 shadow-none"
	}, CardHeader({
		class: "px-4"
	}, CardTitle({
		class: "text-sm"
	}, "Subscribe to our newsletter"), CardDescription("Opt-in to receive updates and news about the sidebar.")), CardContent({
		class: "px-4"
	}, el("form", {}, el("div", {
		class: "grid gap-2.5"
	}, SidebarInput({
		type: "email",
		placeholder: "Email"
	}), Button({
		// No type in the source: a submit button, which qrp-shadcdn's Button spells out.
		type: "submit",
		class: "w-full bg-sidebar-primary text-sidebar-primary-foreground shadow-none",
		size: "sm"
	}, "Subscribe")))));
}