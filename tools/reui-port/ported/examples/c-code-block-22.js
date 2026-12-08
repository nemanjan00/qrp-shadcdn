// Ported from ReUI's c-code-block-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardFooter } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CodeBlock, CodeBlockHeader, CodeBlockTitle } from "@nemanjan00/qrp-shadcdn/reui/code-block";
const patch = `export async function retryPayment(orderId: string) {
  const order = await orders.find(orderId)
  await payments.charge(order)
  const receipt = await payments.charge(order, { idempotencyKey: orderId })
  await notify.customer(order, receipt)
  return receipt
}`;

/*
 * `variant="ghost"` drops the block's own border and background so the Card
 * supplies the chrome exactly once; the zeroed Card padding is what lets the
 * ghost surface sit flush against the footer.
 */
export default function Pattern() {
	const s = state({
		decision: null
	});
	return Card({
		class: "w-full max-w-2xl gap-0 py-0"
	}, CardContent({
		class: "p-0"
	}, CodeBlock({
		code: patch,
		language: "typescript",
		showLineNumbers: true,
		variant: "ghost",
		diff: {
			added: [4, 5, 6],
			removed: [3]
		}
	}, CodeBlockHeader(CodeBlockTitle("billing/retry-payment.ts"), el("div", {
		class: "ml-auto flex items-center gap-1.5"
	}, Badge({
		variant: "success-light"
	}, "+3"), Badge({
		variant: "destructive-light"
	}, "-1"))))), CardFooter({
		class: "border-border bg-muted/40 border-t px-3 py-2!"
	}, el("span", {
		class: "text-muted-foreground text-xs"
	}, () => s.decision === null && "Agent proposed this change", () => s.decision === "accepted" && "Change applied to the branch", () => s.decision === "rejected" && "Change discarded"), el("div", {
		class: "ml-auto flex items-center gap-1.5"
	},
	// React reuses the first footer button across the swap (Reject <-> Undo), so
	// it keeps focus; one persistent button reproduces that.
	Button({
		size: "sm",
		variant: () => s.decision === null ? "outline" : "ghost",
		onclick: () => s.decision = s.decision === null ? "rejected" : null
	}, () => s.decision === null ? "Reject" : "Undo"), when(() => s.decision === null, () => Button({
		size: "sm",
		onclick: () => s.decision = "accepted"
	}, "Accept")))));
}
