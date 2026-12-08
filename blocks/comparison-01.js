/**
 * @block comparison-01
 * @title Feature comparison table
 * @description A plan-by-feature matrix with grouped rows, check and dash marks, and a sticky header row that scrolls sideways on small screens.
 * @categories comparison, pricing, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { Check, Minus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Check, Minus });
const PLANS = ["Starter", "Team", "Scale"];
const GROUPS = [
	{ name: "Workspace", rows: [["Projects", "3", "Unlimited", "Unlimited"], ["Members", "2", "25", "Unlimited"], ["History", "7 days", "90 days", "Forever"]] },
	{ name: "Security", rows: [["Two-factor auth", true, true, true], ["SSO (SAML/OIDC)", false, false, true], ["Audit log", false, true, true]] },
	{ name: "Support", rows: [["Community forum", true, true, true], ["Email support", false, true, true], ["Named engineer", false, false, true]] }
];

const mark = (value) => {
	if (value === true) {
		return I.Check({ class: "mx-auto size-4 text-primary", "aria-label": "Included" });
	}
	if (value === false) {
		return I.Minus({ class: "mx-auto size-4 text-muted-foreground", "aria-label": "Not included" });
	}
	return value;
};

export default function Comparison01() {
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-16" },
		el("h2", { class: "text-3xl font-semibold tracking-tight" }, "Compare plans"),
		el("div", { class: "overflow-x-auto rounded-lg border" },
			Table({ class: "min-w-[560px]" },
				TableHeader(TableRow(
					TableHead({ class: "w-2/5" }, "Feature"),
					PLANS.map((plan) => TableHead({ class: "text-center" }, plan)))),
				TableBody(GROUPS.flatMap((group) => [
					TableRow({ class: "bg-muted/50 hover:bg-muted/50" }, TableCell({ colspan: 4, class: "font-medium" }, group.name)),
					...group.rows.map(([feature, ...values]) => TableRow(
						TableCell(feature),
						values.map((value) => TableCell({ class: "text-center" }, mark(value)))))
				]).concat([TableRow({ class: "hover:bg-transparent" },
					TableCell(),
					PLANS.map((plan, index) => TableCell({ class: "text-center" }, Button({ size: "sm", variant: index === 1 ? "default" : "outline" }, `Choose ${plan}`))))])))));
}
