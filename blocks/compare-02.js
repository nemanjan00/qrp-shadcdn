/**
 * @block compare-02
 * @title Plan switcher cards
 * @description Two plans compared head to head with a segmented control for the audience; each card lists what you gain or lose versus the other.
 * @categories compare, pricing
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Plus, Minus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plus, Minus });
const AUDIENCES = {
	startups: { left: { name: "Launch", price: "$19", gains: ["Fast setup", "Hosted analytics"], losses: ["No SSO"] }, right: { name: "Grow", price: "$49", gains: ["SSO", "Custom roles", "API limits ×5"], losses: ["Annual billing only"] } },
	agencies: { left: { name: "Studio", price: "$39", gains: ["Client workspaces", "White label"], losses: ["5 clients max"] }, right: { name: "Network", price: "$99", gains: ["Unlimited clients", "Billing per client"], losses: ["Setup call required"] } }
};

const planCard = (plan, accent) => Card({ class: accent ? "border-primary" : "" },
	CardHeader(CardTitle({ class: "flex items-center justify-between" }, plan.name, accent ? Badge("Recommended") : null), CardDescription(`${plan.price} per month`)),
	CardContent(el("ul", { class: "flex flex-col gap-2 text-sm" },
		plan.gains.map((gain) => el("li", { class: "flex items-center gap-2" }, I.Plus({ class: "size-4 text-emerald-600 dark:text-emerald-400" }), gain)),
		plan.losses.map((loss) => el("li", { class: "flex items-center gap-2 text-muted-foreground" }, I.Minus({ class: "size-4" }), loss)))),
	CardFooter({ class: "mt-auto" }, Button({ class: "w-full", variant: accent ? "default" : "outline" }, `Choose ${plan.name}`)));

export default function Compare02() {
	const s = state({ audience: "startups" });
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col items-center gap-8 px-4 py-16" },
		el("h2", { class: "text-center text-3xl font-semibold tracking-tight" }, "Which plan fits?"),
		Tabs({ value: [s, "audience"] }, TabsList(TabsTrigger({ value: "startups" }, "Startups"), TabsTrigger({ value: "agencies" }, "Agencies"))),
		when(() => s.audience, (audience) => el("div", { class: "grid w-full gap-4 md:grid-cols-2" },
			planCard(AUDIENCES[audience].left, false),
			planCard(AUDIENCES[audience].right, true))));
}
