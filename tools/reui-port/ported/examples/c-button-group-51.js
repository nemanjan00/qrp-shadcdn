// Ported from ReUI's c-button-group-51 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { FileText as LucideFileText, MoreHorizontal as LucideMoreHorizontal, Plus as LucidePlus, ShoppingCart as LucideShoppingCart, UserPlus as LucideUserPlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const icons = {
	plus: lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}),
	more: lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}),
	userPlus: lucideIcon("user-plus", LucideUserPlus, {
		"aria-hidden": "true"
	}),
	cart: lucideIcon("shopping-cart", LucideShoppingCart, {
		"aria-hidden": "true"
	}),
	fileText: lucideIcon("file-text", LucideFileText, {
		"aria-hidden": "true"
	})
};
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline",
		size: "sm",
		"aria-label": "More options"
	}, icons.plus, "New"), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		size: "icon-sm",
		variant: "outline",
		"aria-label": "More options"
	}, icons.more)), DropdownMenuContent({
		align: "end",
		class: "w-40"
	}, DropdownMenuGroup(DropdownMenuLabel("Create"), DropdownMenuItem(icons.userPlus, "New Customer"), DropdownMenuItem(icons.cart, "New Order"), DropdownMenuItem(icons.fileText, "New Invoice")))));
}
