/**
 * @block receipt-01
 * @title Payment receipt
 * @description A printable receipt: paid status, merchant and receipt number, itemised lines, totals, payment method and download/print actions.
 * @categories receipt, billing, ecommerce
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, Separator, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { Download, Printer, CircleCheck } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Download, Printer, CircleCheck });
const LINES = [
	{ item: "Team plan — 12 seats", qty: 12, unit: 24 },
	{ item: "Extra storage, 100 GB", qty: 1, unit: 15 },
	{ item: "Priority support", qty: 1, unit: 49 }
];
const SUBTOTAL = LINES.reduce((sum, line) => sum + line.qty * line.unit, 0);
const TAX = Math.round(SUBTOTAL * 0.2 * 100) / 100;

export default function Receipt01() {
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-lg" },
			CardHeader({ class: "flex flex-col items-center gap-2 text-center" },
				I.CircleCheck({ class: "size-10 text-emerald-600 dark:text-emerald-400" }),
				el("h2", { class: "text-xl font-semibold" }, `$${(SUBTOTAL + TAX).toFixed(2)} paid`),
				el("p", { class: "text-sm text-muted-foreground" }, "Acme Inc · Receipt #2041-7713 · Jan 15, 2026"),
				Badge({ variant: "secondary" }, "Paid")),
			CardContent({ class: "flex flex-col gap-4" },
				el("div", { class: "overflow-x-auto" }, Table(
					TableHeader(TableRow(TableHead("Item"), TableHead({ class: "text-right" }, "Qty"), TableHead({ class: "text-right" }, "Amount"))),
					TableBody(LINES.map((line) => TableRow(
						TableCell({ class: "whitespace-normal" }, line.item),
						TableCell({ class: "text-right tabular-nums" }, String(line.qty)),
						TableCell({ class: "text-right tabular-nums" }, `$${(line.qty * line.unit).toFixed(2)}`)))))),
				Separator(),
				el("dl", { class: "grid grid-cols-2 gap-y-2 text-sm" },
					el("dt", { class: "text-muted-foreground" }, "Subtotal"), el("dd", { class: "text-right tabular-nums" }, `$${SUBTOTAL.toFixed(2)}`),
					el("dt", { class: "text-muted-foreground" }, "VAT 20%"), el("dd", { class: "text-right tabular-nums" }, `$${TAX.toFixed(2)}`),
					el("dt", { class: "font-semibold" }, "Total"), el("dd", { class: "text-right font-semibold tabular-nums" }, `$${(SUBTOTAL + TAX).toFixed(2)}`),
					el("dt", { class: "text-muted-foreground" }, "Paid with"), el("dd", { class: "text-right" }, "Visa •••• 4242"))),
			CardFooter({ class: "grid grid-cols-2 gap-2" },
				Button({ variant: "outline", onclick: () => window.print() }, I.Printer(), "Print"),
				Button(I.Download(), "Download PDF"))));
}
