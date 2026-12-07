// Ported from ReUI's c-trace-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, list, onDispose, state, untracked } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock } from "@nemanjan00/qrp-shadcdn/reui";
import { Bot, Terminal, Workflow } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const EXPLORER_CALLS = [{
	title: "Searched for seatPrice",
	description: "9 results"
}, {
	title: "Read lib/billing/plans.ts"
}];
const AGENTS = [{
	id: "explorer",
	name: "Explorer",
	title: {
		running: "Explorer is mapping the billing code",
		done: "Explorer mapped the billing code",
		failed: "Explorer failed"
	},
	calls: {
		running: EXPLORER_CALLS,
		done: EXPLORER_CALLS,
		failed: []
	},
	result: "Found 3 fixed seat prices: plans.ts, the webhook and the invoice preview."
}, {
	id: "implementer",
	name: "Implementer",
	title: {
		running: "Implementer is editing 2 files",
		done: "Implementer edited 2 files",
		failed: "Implementer failed"
	},
	calls: {
		running: [{
			title: "Edited lib/billing/plans.ts",
			description: "+38 -12"
		}, {
			title: "Creating lib/billing/meter.ts",
			status: "running"
		}],
		done: [{
			title: "Edited lib/billing/plans.ts",
			description: "+38 -12"
		}, {
			title: "Created lib/billing/meter.ts",
			description: "+64"
		}],
		failed: []
	}
}, {
	id: "tests",
	name: "Test writer",
	title: {
		running: "Test writer is running the billing suite",
		done: "Test writer added 6 passing tests",
		failed: "Test writer's suite did not compile"
	},
	calls: {
		running: [{
			title: "Wrote tests/billing/meter.test.ts",
			description: "+92"
		}, {
			title: "Running pnpm test billing",
			status: "running"
		}],
		done: [{
			title: "Wrote tests/billing/meter.test.ts",
			description: "+92"
		}, {
			title: "Ran pnpm test billing",
			description: "6 passed"
		}],
		failed: [{
			title: "Wrote tests/billing/meter.test.ts",
			description: "+92"
		}, {
			title: "Failed to run pnpm test billing",
			status: "error",
			output: `FAIL tests/billing/meter.test.ts
Error: Cannot find module '@/lib/billing/meter'`
		}]
	}
}];

// The parent status is derived from the children on every render, so it can
// never disagree with them.
export default function Pattern() {
	const s = state({
		states: {
			explorer: "done",
			implementer: "running",
			tests: "failed"
		}
	});
	const canRetry = () => s.states.tests === "failed" && s.states.implementer === "done";
	const running = () => Object.values(s.states).filter(value => value === "running").length;
	const failed = () => Object.values(s.states).filter(value => value === "failed").length;
	let timer = null;
	const stopTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};
	onDispose(stopTimer);
	effect(() => {
		const states = s.states;
		const ids = Object.keys(states).filter(id => states[id] === "running");
		untracked(stopTimer);
		if (ids.length === 0) return;
		// Stands in for the subagent's own completion event.
		timer = setTimeout(() => {
			const next = {
				...s.states
			};
			ids.forEach(id => {
				next[id] = "done";
			});
			s.states = next;
		}, 3200);
	});
	const summary = () => [`${running() ? "Running" : "Ran"} ${AGENTS.length} subagents`, running() ? `${running()} still working` : null, failed() ? `${failed()} failed` : null].filter(Boolean).join(", ");
	const status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground min-w-0 text-xs outline-none"
	}, () => s.states.implementer === "running" ? "Retry opens once Implementer finishes" : s.states.tests === "failed" ? "lib/billing/meter.ts exists now" : s.states.tests === "running" ? "Retrying test writer" : "All subagents finished");
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-3 text-sm"
	}, Trace(TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine({
		status: () => running() ? "running" : failed() ? "error" : undefined
	}, TraceIcon(lucideIcon("workflow", Workflow, {})), TraceTitle(summary))), TraceCollapsibleContent({
		keepMounted: true
	}, Trace(AGENTS.map(agent => {
		const agentState = () => s.states[agent.id];
		return TraceCollapsible(TraceCollapsibleTrigger(TraceLine({
			status: () => agentState() === "running" ? "running" : agentState() === "failed" ? "error" : undefined
		}, TraceIcon(lucideIcon("bot", Bot, {})), TraceTitle(() => agent.title[agentState()]), TraceDescription(() => agent.calls[agentState()].length, " calls"))), TraceCollapsibleContent({
			keepMounted: true
		}, el("div", {
			class: "flex flex-col gap-2"
		}, Trace(list(() => agent.calls[agentState()], call => call.title, call => call.output ? TraceCollapsible({
			defaultOpen: true
		}, TraceCollapsibleTrigger(CallLine({
			call: call
		})), TraceCollapsibleContent(CodeBlock({
			code: call.output,
			language: "bash",
			lineLevels: {
				error: [2]
			},
			label: call.title,
			wrap: true
		}))) : CallLine({
			call: call
		}))), () => agentState() === "done" && agent.result ? el("p", {
			class: "text-pretty"
		}, agent.result) : null)));
	}))))), el("div", {
		class: "flex items-center gap-3"
	}, Button({
		size: "sm",
		variant: "outline",
		disabled: () => !canRetry(),
		onclick: () => {
			s.states = {
				...s.states,
				tests: "running"
			};
			status.focus();
		}
	}, "Retry test writer"), status));
}
function CallLine({
	call
}) {
	return TraceLine({
		status: call.status
	}, TraceIcon(lucideIcon("terminal", Terminal, {})), TraceTitle(call.title), call.description ? TraceDescription(call.description) : null);
}
