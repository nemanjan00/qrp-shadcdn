/**
 * @block product-detail-02
 * @title Digital product detail
 * @description A software/license product page: plan tabs with included features, a seat count field that prices the order, and an FAQ link row.
 * @categories product-detail, ecommerce, pricing
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, Field, FieldDescription, FieldLabel, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Check } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Check });
const LICENSES = {
	personal: { price: 39, features: ["1 developer", "Unlimited projects", "1 year of updates"] },
	team: { price: 29, features: ["Per seat, 5 seat minimum", "Shared component library", "Priority email support"] }
};

export default function ProductDetail02() {
	const s = state({ license: "personal", seats: 5 });
	const seats = () => (s.license === "team" ? Math.max(5, Number(s.seats) || 0) : 1);
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-10 px-4 py-12 md:grid-cols-[3fr_2fr]" },
		el("div", { class: "flex flex-col gap-4" },
			Badge({ variant: "secondary", class: "w-fit" }, "UI kit · v4"),
			el("h1", { class: "text-3xl font-semibold tracking-tight" }, "Interface Kit Pro"),
			el("p", { class: "text-muted-foreground" }, "300 production screens, a token-driven theme, and source files you own. Drop them into any qrp project."),
			el("div", { class: "aspect-video rounded-xl bg-gradient-to-br from-indigo-200 via-sky-200 to-emerald-200 dark:from-indigo-900 dark:via-sky-900 dark:to-emerald-900", "aria-hidden": "true" })),
		Card({ class: "h-fit" }, CardContent({ class: "flex flex-col gap-5" },
			Tabs({ value: [s, "license"] },
				TabsList({ class: "grid w-full grid-cols-2" }, TabsTrigger({ value: "personal" }, "Personal"), TabsTrigger({ value: "team" }, "Team")),
				Object.keys(LICENSES).map((key) => TabsContent({ value: key, class: "pt-3" },
					el("ul", { class: "flex flex-col gap-2 text-sm" }, LICENSES[key].features.map((feature) => el("li", { class: "flex items-center gap-2" }, I.Check({ class: "size-4 text-primary" }), feature)))))),
			when(() => s.license === "team", () => Field(
				FieldLabel({ for: "product-detail-02-seats" }, "Seats"),
				Input({ id: "product-detail-02-seats", type: "number", min: "5", bind: [s, "seats"] }),
				FieldDescription("Minimum five seats."))),
			el("div", { class: "flex items-baseline justify-between" },
				el("span", { class: "text-sm text-muted-foreground" }, () => `${seats()} × $${LICENSES[s.license].price}`),
				el("span", { class: "text-2xl font-semibold tabular-nums" }, () => `$${seats() * LICENSES[s.license].price}`)),
			Button({ size: "lg" }, "Buy license"))));
}
