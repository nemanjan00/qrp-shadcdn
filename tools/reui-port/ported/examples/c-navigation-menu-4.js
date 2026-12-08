// Ported from ReUI's c-navigation-menu-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Building as LucideBuilding, CircleDollarSign as LucideCircleDollarSign, LayoutGrid as LucideLayoutGrid, Radio as LucideRadio, Sparkles as LucideSparkles, User as LucideUser } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const industries = [{
	title: "Individuals",
	description: "Keep your finances organized.",
	href: "#",
	icon: lucideIcon("user", LucideUser, {})
}, {
	title: "LLCs",
	description: "Benefit from tax write-offs.",
	href: "#",
	icon: lucideIcon("building", LucideBuilding, {})
}, {
	title: "Freelancers",
	description: "For independent workers.",
	href: "#",
	icon: lucideIcon("circle-dollar-sign", LucideCircleDollarSign, {})
}, {
	title: "Investors",
	description: "Make and grow your money.",
	href: "#",
	icon: lucideIcon("layout-grid", LucideLayoutGrid, {})
}, {
	title: "Small businesses",
	description: "We take care of your taxes.",
	href: "#",
	icon: lucideIcon("sparkles", LucideSparkles, {})
}, {
	title: "Crypto",
	description: "For tech enthusiasts.",
	href: "#",
	icon: lucideIcon("circle-dollar-sign", LucideCircleDollarSign, {})
}, {
	title: "Big companies",
	description: "Run your finances easily.",
	href: "#",
	icon: lucideIcon("building", LucideBuilding, {})
}, {
	title: "Investments",
	description: "Launch your ideas worldwide.",
	href: "#",
	icon: lucideIcon("radio", LucideRadio, {})
}];
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, NavigationMenu(NavigationMenuList(NavigationMenuItem(NavigationMenuTrigger("Industries"), NavigationMenuContent(el("div", {
		class: "w-[500px]"
	}, el("ul", {
		class: "grid grid-cols-2 gap-1"
	}, industries.map(item => el("li", {}, NavigationMenuLink({
		asChild: true,
		// new-york's stock link is flex-col (radix-vega's is a row); flex-row keeps ReUI's layout.
		class: "flex flex-row items-start gap-2 p-3"
	}, el("a", {
		href: "#"
	}, item.icon, el("div", {
		class: "flex flex-col gap-0.5"
	}, el("div", {
		class: "text-sm leading-none font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-xs leading-snug"
	}, item.description))))))), el("div", {
		class: "mt-2 px-1 pb-1"
	}, Button({
		class: "w-full",
		as: "a",
		href: "#"
	}, "Learn more"))))))));
}
