// Ported from ReUI's c-trace-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state, untracked, when } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { CircleCheck, CircleDashed, CircleX, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const FAILURE_LOG = `FAIL search-input.test.tsx
  × debounces keystrokes
    onSearch ran 3 times, expected 1
  × cancels the timer on unmount
    onSearch ran after unmount`;
const JOBS = [{
	id: "install",
	title: {
		done: "Installed dependencies",
		failed: "Failed to install dependencies",
		running: "Installing dependencies",
		pending: "Install dependencies"
	},
	duration: "38s",
	initial: "done",
	steps: {
		done: [{
			title: "Restored the pnpm store from cache",
			duration: "4s"
		}, {
			title: "Ran pnpm install --frozen-lockfile",
			duration: "31s"
		}]
	}
}, {
	id: "test",
	title: {
		done: "Ran 418 tests",
		failed: "Tests failed, 2 of 418",
		running: "Running 418 tests",
		pending: "Run tests"
	},
	duration: "1m 12s",
	initial: "failed",
	steps: {
		done: [{
			title: "Ran unit tests",
			duration: "48s"
		}, {
			title: "Ran component tests",
			duration: "24s"
		}],
		failed: [{
			title: "Ran unit tests",
			duration: "48s"
		}, {
			title: "Component tests failed",
			duration: "24s",
			failed: true,
			log: FAILURE_LOG
		}]
	}
}, {
	id: "build",
	title: {
		done: "Built the app",
		failed: "Build failed",
		running: "Building the app",
		pending: "Build the app"
	},
	duration: "1m 3s",
	initial: "pending"
}, {
	id: "deploy",
	title: {
		done: "Deployed a preview",
		failed: "Preview deploy failed",
		running: "Deploying a preview",
		pending: "Deploy a preview"
	},
	duration: "18s",
	initial: "pending"
}];

// Jobs a re-run repeats, in order. Everything before the failure keeps its
// result, which is what re-running only the failed jobs means.
const RERUN = ["test", "build", "deploy"];
export default function Pattern() {
	// null until the reader re-runs; then how many re-run jobs have finished.
	const s = state({
		rerun: null
	});
	const stateOf = job => {
		const index = RERUN.indexOf(job.id);
		if (s.rerun === null || index === -1) return job.initial;
		return index < s.rerun ? "done" : index === s.rerun ? "running" : "pending";
	};
	const states = () => JOBS.map(stateOf);
	const running = () => states().includes("running");
	const failed = () => states().includes("failed");
	let timer = null;
	const stopTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};
	onDispose(stopTimer);
	effect(() => {
		const rerun = s.rerun;
		untracked(stopTimer);
		if (rerun === null || rerun >= RERUN.length) return;
		timer = setTimeout(() => {
			s.rerun = rerun + 1;
		}, 1800);
	});
	// One row per job; it rebuilds when the job's state changes, as React
	// swaps between a plain line and a collapsible there.
	const row = (job, jobState) => {
		const steps = job.steps?.[jobState];
		const line = TraceLine({
			status: jobState === "failed" ? "error" : jobState === "done" ? undefined : jobState
		}, TraceIcon(JobGlyph({
			state: jobState
		})), TraceTitle(job.title[jobState]), jobState === "done" || jobState === "failed" ? TraceDescription(job.duration) : null);
		if (!steps) return line;
		return TraceCollapsible({
			defaultOpen: jobState === "failed"
		}, TraceCollapsibleTrigger(line), TraceCollapsibleContent(Trace(steps.map(step => step.log ? TraceCollapsible({
			defaultOpen: true
		}, TraceCollapsibleTrigger(TraceLine({
			status: "error"
		}, TraceTitle(step.title), TraceDescription(step.duration))), TraceCollapsibleContent(CodeBlock({
			code: step.log,
			language: "bash",
			lineLevels: {
				error: [2, 4]
			},
			label: "Failing test output"
		}))) : TraceLine(TraceTitle(step.title), TraceDescription(step.duration))))));
	};
	const status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground text-xs outline-none"
	}, () => failed() ? "Build and deploy wait on the tests" : running() ? `Re-running ${RERUN.length} jobs` : "All jobs passed");
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(JOBS.map(job => when(() => stateOf(job), jobState => row(job, jobState)))), el("div", {
		class: "flex items-center gap-3"
	}, Button({
		size: "sm",
		variant: "outline",
		disabled: () => !failed(),
		onclick: () => {
			s.rerun = 0;
			status.focus();
		}
	}, "Re-run failed jobs"), status));
}
function JobGlyph({
	state
}) {
	if (state === "failed") {
		return lucideIcon("circle-x", CircleX, {});
	}
	if (state === "pending") {
		return lucideIcon("circle-dashed", CircleDashed, {});
	}
	if (state === "running") {
		return lucideIcon("loader-circle", LoaderCircle, {
			class: "motion-safe:animate-spin"
		});
	}
	return lucideIcon("circle-check", CircleCheck, {});
}
