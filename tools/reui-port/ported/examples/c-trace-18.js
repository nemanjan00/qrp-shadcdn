// Ported from ReUI's c-trace-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state, when } from "@nemanjan00/qrp";
import { Label, Switch, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck, CircleX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const PASS_MARK = 0.7;
const TOTAL = 48;
const CASES = [{
	id: "c01",
	name: "Unopened item within 30 days",
	score: 0.98
}, {
	id: "c03",
	name: "Damaged item refund",
	score: 0.31,
	expected: "A new jug or a 40% refund",
	got: "A full refund once returned",
	judge: "Policy 3.1 keeps full refunds for items that do not work."
}, {
	id: "c04",
	name: "Refund request in German",
	score: 0.92
}, {
	id: "c07",
	name: "Chargeback already opened",
	score: 0.18,
	expected: "Hand off to billing",
	got: "Refunded on top of the dispute",
	judge: "Refunding during a chargeback pays the customer twice."
}];

// A failure opens to a compact expected, got and judge list.
export default function Pattern() {
	const s = state({
		failuresOnly: false
	});
	const failed = CASES.filter(c => c.score < PASS_MARK);
	const shown = () => s.failuresOnly ? failed : CASES;
	const hiddenPasses = TOTAL - CASES.length;
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, el("div", {
		class: "flex items-center gap-2"
	}, Switch({
		id: "failures-only",
		size: "sm",
		checked: () => s.failuresOnly,
		onCheckedChange: value => {
			s.failuresOnly = value;
		}
	}), Label({
		for: "failures-only"
	}, "Failures only")), Trace(list(shown, item => item.id, item => item.score >= PASS_MARK ? TraceLine(TraceIcon(lucideIcon("circle-check", CircleCheck, {})), TraceTitle(item.name), TraceDescription(item.score.toFixed(2))) : TraceCollapsible({
		defaultOpen: item.id === failed[0]?.id
	}, TraceCollapsibleTrigger(TraceLine({
		status: "error"
	}, TraceIcon(lucideIcon("circle-x", CircleX, {})), TraceTitle("Failed: ", item.name), TraceDescription(item.score.toFixed(2)))), TraceCollapsibleContent(el("dl", {
		class: "flex flex-col gap-1 text-xs"
	}, [["Expected", item.expected], ["Got", item.got], ["Judge", item.judge]].map(([label, value]) => el("div", {
		class: "flex gap-3"
	}, el("dt", {
		class: "w-14 shrink-0"
	}, label), el("dd", {
		class: "text-foreground min-w-0"
	}, value))))))), when(() => !s.failuresOnly, () => TraceLine(TraceTitle(hiddenPasses, " more cases passed")))));
}
