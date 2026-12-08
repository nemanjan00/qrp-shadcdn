// Ported from ReUI's c-code-block-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CodeBlock, CodeBlockHeader, CodeBlockTitle } from "@nemanjan00/qrp-shadcdn/reui/code-block";
const code = `export async function checkout(cart: Cart) {
  const totals = computeTotals(cart)

  const session = await payments.createSession({
    amount: totals.total,
    currency: cart.currency,
  })

  await audit.record("checkout.started", session.id)
  return session
}`;
const steps = [{
	label: "Totals",
	lines: "2"
}, {
	label: "Payment session",
	lines: "4-7"
}, {
	label: "Audit",
	lines: "9-10"
}];

/*
 * `focusedLines` keeps a step sharp and dims the rest - unlike highlighting,
 * which adds emphasis without taking any away. Hovering the block restores
 * everything, so the surrounding code is one glance away.
 */
export default function Pattern() {
	const s = state({
		step: 0
	});
	return el("div", {
		class: "w-full max-w-2xl"
	}, CodeBlock({
		code: code,
		language: "typescript",
		showLineNumbers: true,
		focusedLines: () => steps[s.step].lines
	}, CodeBlockHeader({
		class: "gap-1.5"
	}, CodeBlockTitle("checkout.ts"), el("div", {
		role: "group",
		"aria-label": "Walkthrough step",
		class: "ml-auto flex items-center gap-1"
	}, steps.map((entry, index) => Button({
		"aria-pressed": () => String(index === s.step),
		size: "xs",
		variant: () => index === s.step ? "secondary" : "ghost",
		onclick: () => s.step = index
	}, entry.label))), Badge({
		variant: "primary-light"
	}, () => s.step + 1, "/", steps.length))));
}
