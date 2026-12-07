// Ported from ReUI's c-trace-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, effect, el, onDispose, state, untracked, when } from "@nemanjan00/qrp";
import { Button, Item, ItemActions, ItemContent, ItemDescription, ItemTitle, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { ListChecks, Pencil, Plus, RefreshCw, Trash2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const CHANGES = [{
	action: "create",
	address: "aws_sqs_queue.invoices"
}, {
	action: "update",
	address: "aws_lambda_function.invoices",
	detail: "+512 MB"
}, {
	action: "destroy",
	address: "aws_sqs_queue.invoices_v1"
}];
const COUNT_WORDS = {
	create: {
		plan: "to add",
		done: "added"
	},
	update: {
		plan: "to change",
		done: "changed"
	},
	destroy: {
		plan: "to destroy",
		done: "destroyed"
	}
};

// "3 to add, 1 to change, 1 to destroy", the summary terraform itself prints.
function countLine(tense) {
	return Object.keys(COUNT_WORDS).map(action => {
		const n = CHANGES.filter(c => c.action === action).length;
		return n ? `${n} ${COUNT_WORDS[action][tense]}` : null;
	}).filter(Boolean).join(", ");
}

// "+3 ~1 -1", the symbols terraform prints beside each resource.
function countSymbols() {
	const symbol = {
		create: "+",
		update: "~",
		destroy: "-"
	};
	return Object.keys(symbol).map(action => {
		const n = CHANGES.filter(c => c.action === action).length;
		return n ? `${symbol[action]}${n}` : null;
	}).filter(Boolean).join(" ");
}
const VERBS = {
	create: ["Create", "Creating", "Created"],
	update: ["Update", "Updating", "Updated"],
	destroy: ["Destroy", "Destroying", "Destroyed"]
};
// The planned rows are the rows that apply: each moves from pending to running
// to done in place.
export default function Pattern() {
	const s = state({
		phase: "review",
		applied: 0
	});
	const refs = {
		status: null,
		apply: null
	};
	let timer = null;
	const stopTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};
	onDispose(stopTimer);
	effect(() => {
		const phase = s.phase;
		const applied = s.applied;
		untracked(stopTimer);
		if (phase !== "applying") return;
		timer = setTimeout(() => {
			const next = applied + 1;
			batch(() => {
				s.applied = next;
				if (next === CHANGES.length) s.phase = "applied";
			});
		}, 900);
	});

	// The prompt unmounts on either answer, so focus moves to the line that
	// reports what the answer did.
	function answer(next) {
		s.phase = next;
		window.requestAnimationFrame(() => refs.status?.focus());
	}
	const destroyed = CHANGES.filter(c => c.action === "destroy");
	const summary = () => ({
		review: `Planned ${CHANGES.length} changes`,
		applying: `Applying ${CHANGES.length} changes`,
		applied: `Applied ${CHANGES.length} changes`,
		denied: `Planned ${CHANGES.length} changes, apply denied`
	})[s.phase];
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceLine(TraceIcon(lucideIcon("refresh-cw", RefreshCw, {})), TraceTitle("Refreshed state for 42 resources"), TraceDescription("11s")), TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine({
		status: () => s.phase === "applying" ? "running" : undefined
	}, TraceIcon(lucideIcon("list-checks", ListChecks, {})), TraceTitle(summary), TraceDescription(el("span", {
		"aria-hidden": "true"
	}, countSymbols()), el("span", {
		class: "sr-only"
	}, () => countLine(s.phase === "applied" ? "done" : "plan"))))), TraceCollapsibleContent(Trace(CHANGES.map((change, index) => {
		const [plan, running, done] = VERBS[change.action];
		const isDone = () => index < s.applied;
		const isRunning = () => s.phase === "applying" && index === s.applied;
		return TraceLine({
			status: () => isRunning() ? "running" : isDone() ? undefined : "pending"
		}, TraceIcon(ActionGlyph({
			action: change.action
		})), TraceTitle(() => isDone() ? done : isRunning() ? running : plan, " ", el("span", {
			class: "font-mono"
		}, change.address)), change.detail ? TraceDescription(change.detail) : null);
	}))))), when(() => s.phase === "review", () => Item({
		variant: "outline",
		size: "sm"
	}, ItemContent(ItemTitle("Apply ", CHANGES.length, " changes to production?"), ItemDescription("Destroys ", destroyed.map(c => c.address).join(", "), ".")), ItemActions(Button({
		size: "sm",
		variant: "outline",
		onclick: () => answer("denied")
	}, "Deny"), refs.apply = Button({
		size: "sm",
		onclick: () => answer("applying")
	}, "Apply")))), when(() => s.phase !== "review", () => el("div", {
		class: "flex items-center gap-3"
	}, when(() => s.phase !== "applying", () => Button({
		size: "sm",
		variant: "outline",
		onclick: () => {
			batch(() => {
				s.applied = 0;
				s.phase = "review";
			});
			// This button unmounts with the phase it belongs to, so
			// focus moves to Apply on the prompt that replaces it.
			window.requestAnimationFrame(() => refs.apply?.focus());
		}
	}, "Plan again")), refs.status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground text-xs outline-none"
	}, () => s.phase === "applying" ? `Applied ${s.applied} of ${CHANGES.length}` : s.phase === "applied" ? `Apply complete: ${countLine("done")}.` : "Apply denied. Nothing was changed."))));
}
function ActionGlyph({
	action
}) {
	if (action === "create") {
		return lucideIcon("plus", Plus, {});
	}
	if (action === "update") {
		return lucideIcon("pencil", Pencil, {});
	}
	return lucideIcon("trash-2", Trash2, {});
}
