// Ported from ReUI's c-button-group-54 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, Code2 as LucideCode2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const services = ["Resend API", "Stripe API", "GitHub API"];
const environments = ["Production", "Staging", "Development"];
const versions = ["v2", "v1", "beta"];
export default function Pattern() {
	const s = state({
		service: services[0],
		environment: environments[0],
		version: versions[0]
	});
	return ButtonGroup(DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		class: "h-7 gap-1.5 text-xs font-normal",
		"aria-label": "Select API service"
	}, lucideIcon("code-2", LucideCode2, {
		class: "size-3.5 opacity-60",
		"aria-hidden": "true"
	}), () => s.service, lucideIcon("chevron-down", LucideChevronDown, {
		class: "size-3 opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "start",
		class: "w-40"
	}, DropdownMenuGroup(services.map(item => DropdownMenuItem({
		onclick: () => s.service = item
	}, item))))), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		class: "text-muted-foreground h-7 gap-1 text-xs font-normal",
		"aria-label": "Select environment"
	}, () => s.environment, lucideIcon("chevron-down", LucideChevronDown, {
		class: "size-3 opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "start",
		class: "w-36"
	}, DropdownMenuGroup(environments.map(item => DropdownMenuItem({
		onclick: () => s.environment = item
	}, item))))), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		class: "text-muted-foreground h-7 gap-1 font-mono text-xs",
		"aria-label": "Select API version"
	}, () => s.version, lucideIcon("chevron-down", LucideChevronDown, {
		class: "size-3 opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "start",
		class: "w-24"
	}, DropdownMenuGroup(versions.map(item => DropdownMenuItem({
		onclick: () => s.version = item
	}, el("span", {
		class: "font-mono"
	}, item)))))));
}
