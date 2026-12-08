/**
 * @block navbar-02
 * @title App top bar with search and account
 * @description An application header: workspace breadcrumb, a command-style search button with a shortcut hint, notifications and an account menu.
 * @categories navbar, app, navigation
 */
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Kbd } from "@nemanjan00/qrp-shadcdn";
import { Bell, Search } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Bell, Search });

export default function Navbar02() {
	return el("header", { class: "flex h-14 w-full items-center gap-3 border-b bg-background px-4" },
		Breadcrumb({ class: "min-w-0" },
			BreadcrumbList({ class: "flex-nowrap" },
				BreadcrumbItem({ class: "hidden sm:inline-flex" }, BreadcrumbLink({ href: "#" }, "Acme Inc")),
				BreadcrumbSeparator({ class: "hidden sm:block" }),
				BreadcrumbItem(BreadcrumbPage({ class: "truncate" }, "Overview")))),
		el("div", { class: "ml-auto flex items-center gap-2" },
			Button({ variant: "outline", size: "sm", class: "w-9 justify-start px-2 text-muted-foreground sm:w-56 sm:px-3" },
				I.Search(), el("span", { class: "hidden sm:inline" }, "Search…"), Kbd({ class: "ml-auto hidden sm:inline-flex" }, "⌘K")),
			Button({ variant: "ghost", size: "icon", "aria-label": "Notifications", class: "relative" },
				I.Bell(), el("span", { class: "absolute top-2 right-2 size-2 rounded-full bg-primary" })),
			DropdownMenu(
				DropdownMenuTrigger(Button({ variant: "ghost", size: "icon", class: "rounded-full", "aria-label": "Account" }, Avatar({ size: "sm" }, AvatarFallback("JD")))),
				DropdownMenuContent({ align: "end", class: "w-52" },
					DropdownMenuLabel("Jordan Diaz"),
					DropdownMenuSeparator(),
					DropdownMenuItem("Profile"),
					DropdownMenuItem("Billing"),
					DropdownMenuItem("Settings"),
					DropdownMenuSeparator(),
					DropdownMenuItem("Sign out")))));
}
