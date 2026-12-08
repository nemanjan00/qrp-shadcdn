// Marketing landing page: a sequence of qrp-shadcdn blocks under a sticky
// header, with a footer. Each block is a function returning a DOM node.
import { el, mount } from "@nemanjan00/qrp";
import { Separator, Toaster } from "@nemanjan00/qrp-shadcdn";
import Navbar from "@blocks/navbar-01.js";
import Hero from "@blocks/hero-02.js";
import HowItWorks from "@blocks/how-it-works-01.js";
import Stats from "@blocks/comparison-02.js";
import Pricing from "@blocks/pricing-01.js";
import Reviews from "@blocks/review-01.js";
import Faq from "@blocks/faq-01.js";
import Cta from "@blocks/cta-01.js";
import "./style.css";

const FOOTER_LINKS = [["Product", ["Features", "Pricing", "Changelog"]], ["Company", ["About", "Careers", "Press"]], ["Resources", ["Docs", "Guides", "Status"]]];

const Footer = () => el("footer", { class: "border-t" },
	el("div", { class: "mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 md:grid-cols-4" },
		el("div", { class: "flex flex-col gap-2" },
			el("span", { class: "font-semibold" }, "Acme"),
			el("p", { class: "text-sm text-muted-foreground" }, "Interfaces that stay fast.")),
		FOOTER_LINKS.map(([title, links]) => el("nav", { class: "flex flex-col gap-2 text-sm", "aria-label": title },
			el("span", { class: "font-medium" }, title),
			links.map((link) => el("a", { href: "#", class: "text-muted-foreground hover:text-foreground" }, link))))),
	Separator(),
	el("p", { class: "mx-auto max-w-6xl px-4 py-6 text-xs text-muted-foreground" }, "© 2026 Acme Inc. All rights reserved."));

const App = () => el("div", { class: "min-h-svh bg-background text-foreground" },
	Navbar(),
	el("main", {}, Hero(), HowItWorks(), Stats(), Pricing(), Reviews(), Faq(), Cta()),
	Footer(),
	Toaster());

mount(document.getElementById("app"), App);
