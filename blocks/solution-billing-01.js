/**
 * @block solution-billing-01
 * @title Subscription and invoices
 * @description A billing page: current plan card with usage and renewal date, payment method with update action, and an invoice history table with download links.
 * @categories solution-billing, billing, settings
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Progress, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { CreditCard, Download } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ CreditCard, Download });
const INVOICES = [["Jan 1, 2026", "$288.00", "Paid"], ["Dec 1, 2025", "$288.00", "Paid"], ["Nov 1, 2025", "$264.00", "Paid"], ["Oct 1, 2025", "$264.00", "Refunded"]];

export default function SolutionBilling01() {
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-4 px-4 py-8 md:grid-cols-2 [&>*]:min-w-0" },
		Card(
			CardHeader(CardDescription("Current plan"), CardTitle({ class: "flex items-center gap-2" }, "Team", Badge({ variant: "secondary" }, "Monthly"))),
			CardContent({ class: "flex flex-col gap-3" },
				el("div", { class: "flex justify-between text-sm" }, el("span", {}, "Seats"), el("span", { class: "tabular-nums" }, "12 of 15")),
				Progress({ value: 80, "aria-label": "Seats used" }),
				el("p", { class: "text-sm text-muted-foreground" }, "$288 per month · renews Feb 1, 2026")),
			CardFooter({ class: "gap-2" }, Button("Change plan"), Button({ variant: "ghost" }, "Cancel"))),
		Card(
			CardHeader(CardDescription("Payment method"), CardTitle("Visa ending 4242")),
			CardContent(el("div", { class: "flex items-center gap-3 text-sm text-muted-foreground" }, I.CreditCard({ class: "size-5" }), "Expires 08/28 · billing@acme.example")),
			CardFooter(Button({ variant: "outline" }, "Update card"))),
		Card({ class: "md:col-span-2" },
			CardHeader(CardTitle("Invoices")),
			CardContent(el("div", { class: "overflow-x-auto" }, Table(
				TableHeader(TableRow(TableHead("Date"), TableHead("Amount"), TableHead("Status"), TableHead({ class: "text-right" }, "Receipt"))),
				TableBody(INVOICES.map(([date, amount, status]) => TableRow(
					TableCell(date),
					TableCell({ class: "tabular-nums" }, amount),
					TableCell(Badge({ variant: status === "Paid" ? "secondary" : "outline" }, status)),
					TableCell({ class: "text-right" }, Button({ variant: "ghost", size: "icon-sm", "aria-label": `Download invoice from ${date}` }, I.Download()))))))))));
}
