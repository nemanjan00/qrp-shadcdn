/**
 * @block navbar-01
 * @title Responsive site header
 * @description A sticky top bar with logo, inline links on desktop, sign-in actions, and a sheet menu on mobile.
 * @categories navbar, marketing, navigation
 */
import { el } from "@nemanjan00/qrp";
import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@nemanjan00/qrp-shadcdn";
import { Menu, Hexagon } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Menu, Hexagon });
const LINKS = ["Product", "Solutions", "Pricing", "Docs", "Blog"];

export default function Navbar01() {
	const brand = el("a", { href: "#", class: "flex items-center gap-2 font-semibold" }, I.Hexagon({ class: "size-5" }), "Acme");
	return el("header", { class: "sticky top-0 z-40 w-full border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70" },
		el("div", { class: "mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4" },
			brand,
			el("nav", { class: "hidden items-center gap-6 text-sm md:flex", "aria-label": "Main" },
				LINKS.map((link) => el("a", { href: "#", class: "text-muted-foreground transition-colors hover:text-foreground" }, link))),
			el("div", { class: "hidden items-center gap-2 md:flex" },
				Button({ variant: "ghost", size: "sm" }, "Sign in"),
				Button({ size: "sm" }, "Get started")),
			Sheet(
				SheetTrigger(Button({ variant: "ghost", size: "icon", class: "md:hidden", "aria-label": "Open menu" }, I.Menu())),
				SheetContent({ side: "right", class: "w-72" },
					SheetHeader(SheetTitle("Menu")),
					el("nav", { class: "flex flex-col gap-1 px-4", "aria-label": "Mobile" },
						LINKS.map((link) => el("a", { href: "#", class: "rounded-md px-2 py-2 text-sm hover:bg-muted" }, link))),
					el("div", { class: "mt-auto flex flex-col gap-2 p-4" },
						Button({ variant: "outline" }, "Sign in"),
						Button("Get started"))))));
}
