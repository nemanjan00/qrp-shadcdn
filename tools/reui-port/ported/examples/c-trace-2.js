// Ported from ReUI's c-trace-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, effect, el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { Brain, CircleStop, Pencil, ScrollText, Terminal } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const REASONING = "A 502 means the function crashed or timed out. The logs will say which.";
const STEPS = [{
	id: "think",
	kind: "reasoning",
	running: "Thinking",
	done: "Thought for 4s",
	stopped: "Stopped while thinking",
	ms: 0,
	detail: {
		type: "text",
		text: REASONING
	}
}, {
	id: "logs",
	kind: "logs",
	running: "Searching logs for POST /api/checkout",
	done: "Searched logs for POST /api/checkout",
	stopped: "Stopped searching logs",
	description: "38 errors",
	ms: 1600,
	detail: {
		type: "code",
		language: "bash",
		errors: [2, 3],
		code: `14:02:11 POST /api/checkout 200 412ms
14:02:19 POST /api/checkout 502 10.0s
14:02:19 Task timed out after 10s`
	}
}, {
	id: "edit",
	kind: "edit",
	running: "Editing app/api/checkout/route.ts",
	done: "Edited app/api/checkout/route.ts",
	stopped: "Stopped editing app/api/checkout/route.ts",
	description: "+3 -1",
	ms: 1800,
	detail: {
		type: "code",
		language: "typescript",
		diff: {
			added: [2, 3, 4],
			removed: [1]
		},
		code: `const rates = await shipping.quote(cart)
const rates = await shipping.quote(cart, {
  signal: AbortSignal.timeout(3000),
})`
	}
}, {
	id: "test",
	kind: "test",
	running: "Running pnpm test checkout",
	done: "Ran pnpm test checkout",
	stopped: "Stopped pnpm test checkout",
	description: "9 passed",
	ms: 2200,
	detail: {
		type: "code",
		language: "bash",
		code: `✓ checkout/route.test.ts (9 tests)
Tests  9 passed`
	}
}];
export default function Pattern() {
	const s = state({
		run: "running",
		// Steps finished so far. The step at this index is the live one.
		finished: 0,
		chars: 0,
		// Only rows the reader has toggled are stored, so `open ?? running` lets a
		// live row open itself and still lets a click win in either direction.
		openById: {}
	});
	let timer = null;
	const stopTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};
	onDispose(stopTimer);
	effect(() => {
		const finished = s.finished;
		const chars = s.chars;
		const live = s.run === "running" ? STEPS[finished] : undefined;
		stopTimer();
		if (!live) return;
		// Reasoning streams in 3 characters at a time; tool steps resolve whole.
		if (live.detail?.type === "text" && chars < live.detail.text.length) {
			timer = setTimeout(() => {
				s.chars = chars + 3;
			}, 24);
			return;
		}
		timer = setTimeout(() => {
			const next = finished + 1;
			batch(() => {
				s.finished = next;
				if (next === STEPS.length) s.run = "done";
			});
		}, live.ms || 600);
	});
	function restart() {
		batch(() => {
			s.finished = 0;
			s.chars = 0;
			s.openById = {};
			s.run = "running";
		});
	}
	const shown = () => STEPS.slice(0, Math.min(s.finished + 1, STEPS.length));
	const row = (step) => {
		// list() hands the row a reactive wrapper, so find the step by id.
		const index = STEPS.findIndex(item => item.id === step.id);
		const isLive = () => s.run === "running" && index === s.finished;
		const wasStopped = () => s.run === "stopped" && index === s.finished;
		const line = () => TraceLine({
			status: () => isLive() ? "running" : undefined
		}, TraceIcon(() => wasStopped() ? StopGlyph() : StepGlyph({
			kind: step.kind
		})), TraceTitle(() => isLive() ? step.running : wasStopped() ? step.stopped : step.done), () => !isLive() && !wasStopped() && step.description ? TraceDescription(step.description) : null);

		// A step with nothing to show, or one that never produced its
		// output, stays a plain line rather than a trigger that opens empty.
		const collapsible = () => {
			const hasDetail = step.detail && (index < s.finished || isLive() && step.detail.type === "text");
			return Boolean(hasDetail && !wasStopped());
		};
		return when(collapsible, () => TraceCollapsible({
			open: () => s.openById[step.id] ?? isLive(),
			onOpenChange: open => {
				s.openById = {
					...s.openById,
					[step.id]: open
				};
			}
		}, TraceCollapsibleTrigger(line()), TraceCollapsibleContent(step.detail.type === "text" ? el("p", {
			class: "text-pretty"
		}, () => isLive() ? step.detail.text.slice(0, s.chars) : step.detail.text) : CodeBlock({
			code: step.detail.code,
			language: step.detail.language,
			diff: step.detail.diff,
			lineLevels: step.detail.errors ? {
				error: step.detail.errors
			} : undefined,
			label: `Output of ${step.done}`
		}))), line);
	};
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(list(shown, step => step.id, row)), el("div", {
		class: "flex items-center gap-3"
	}, Button({
		size: "sm",
		variant: "outline",
		onclick: () => s.run === "running" ? s.run = "stopped" : restart()
	}, () => s.run === "running" ? "Stop" : "Run again"), el("p", {
		role: "status",
		class: "text-muted-foreground text-xs"
	}, () => s.run === "done" ? `Finished in ${STEPS.length} steps` : s.run === "stopped" ? "Stopped by you" : "Working")));
}
function StepGlyph({
	kind
}) {
	switch (kind) {
		case "reasoning":
			return lucideIcon("brain", Brain, {});
		case "logs":
			return lucideIcon("scroll-text", ScrollText, {});
		case "edit":
			return lucideIcon("pencil", Pencil, {});
		case "test":
			return lucideIcon("terminal", Terminal, {});
	}
}
function StopGlyph() {
	return lucideIcon("circle-stop", CircleStop, {});
}
