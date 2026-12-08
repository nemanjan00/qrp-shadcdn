/**
 * @block pricing-01
 * @title Three-tier pricing with billing toggle
 * @description Three plan cards with a monthly/yearly switch that recomputes prices, a highlighted middle plan and feature checklists.
 * @categories pricing, marketing
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Label, Switch } from "@nemanjan00/qrp-shadcdn";
import { Check } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Check });
const YEARLY_DISCOUNT = 0.8;
const PLANS = [
	{ name: "Starter", price: 0, blurb: "For side projects and trying things out.", features: ["3 projects", "Community support", "7-day history"], cta: "Start free" },
	{ name: "Team", price: 24, blurb: "For teams shipping every week.", features: ["Unlimited projects", "Shared workspaces", "90-day history", "Role-based access"], cta: "Start a trial", featured: true },
	{ name: "Scale", price: 79, blurb: "For organisations with compliance needs.", features: ["Everything in Team", "SSO and audit log", "Unlimited history", "Priority support"], cta: "Contact sales" }
];

export default function Pricing01() {
	const s = state({ yearly: false });
	const priceOf = (plan) => (s.yearly ? Math.round(plan.price * YEARLY_DISCOUNT) : plan.price);
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-16" },
		el("div", { class: "flex flex-col items-center gap-4 text-center" },
			el("h2", { class: "text-3xl font-semibold tracking-tight md:text-4xl" }, "Pricing that grows with you"),
			el("p", { class: "max-w-xl text-muted-foreground" }, "Every plan includes the full component library. Pay for seats, not features you won't use."),
			el("div", { class: "flex items-center gap-3" },
				Label({ for: "pricing-01-yearly" }, "Monthly"),
				Switch({ id: "pricing-01-yearly", checked: [s, "yearly"] }),
				Label({ for: "pricing-01-yearly" }, "Yearly"),
				Badge({ variant: "secondary" }, "Save 20%"))),
		el("div", { class: "grid gap-6 md:grid-cols-3" },
			PLANS.map((plan) => Card({ class: plan.featured ? "relative border-primary shadow-md" : "relative" },
				CardHeader(
					CardTitle({ class: "flex items-center justify-between gap-2" }, plan.name, plan.featured ? Badge("Most popular") : null),
					CardDescription(plan.blurb)),
				CardContent({ class: "flex flex-col gap-6" },
					el("div", { class: "flex items-baseline gap-1" },
						el("span", { class: "text-4xl font-semibold tabular-nums" }, () => `$${priceOf(plan)}`),
						el("span", { class: "text-sm text-muted-foreground" }, "per seat / month")),
					el("ul", { class: "flex flex-col gap-2 text-sm" }, plan.features.map((feature) => el("li", { class: "flex items-center gap-2" },
						I.Check({ class: "size-4 text-primary" }), feature)))),
				CardFooter({ class: "mt-auto" }, Button({ class: "w-full", variant: plan.featured ? "default" : "outline" }, plan.cta))))));
}
