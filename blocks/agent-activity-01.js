/**
 * @block agent-activity-01
 * @title Agent run log
 * @description A live log of an automated agent's steps: status icons per step, durations, expandable tool output and a progress header with cancel.
 * @categories agent-activity, ai
 */
import { el, state, list, onDispose } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Collapsible, CollapsibleContent, CollapsibleTrigger, Progress, Spinner } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck, CircleDashed, ChevronRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ CircleCheck, CircleDashed, ChevronRight });
const STEPS = [
	{ id: 1, title: "Read the failing test", detail: "test/billing.test.js: expected 3 invoices, got 2", ms: 820 },
	{ id: 2, title: "Search for the invoice query", detail: "Found src/billing/invoices.js:48 — filters on created_at < now()", ms: 1340 },
	{ id: 3, title: "Patch the boundary condition", detail: "Changed < to <= and added a regression test", ms: 2210 },
	{ id: 4, title: "Run the test suite", detail: "212 passed, 0 failed", ms: 6400 }
];
const TICK_MS = 900;

export default function AgentActivity01() {
	const s = state({ done: 2, cancelled: false });
	const timer = setInterval(() => {
		if (s.done >= STEPS.length || s.cancelled) {
			clearInterval(timer);
			return;
		}
		s.done += 1;
	}, TICK_MS);
	onDispose(() => clearInterval(timer));
	const status = (step) => {
		if (step.id <= s.done) {
			return "done";
		}
		return step.id === s.done + 1 && !s.cancelled ? "running" : "pending";
	};
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-2xl" },
			CardHeader({ class: "flex flex-col gap-3" },
				el("div", { class: "flex flex-wrap items-center justify-between gap-2" },
					CardTitle("Fix: invoices missing at month end"),
					Badge({ variant: "secondary" }, () => {
						if (s.cancelled) {
							return "Cancelled";
						}
						return s.done >= STEPS.length ? "Completed" : "Running";
					})),
				Progress({ value: () => (s.done / STEPS.length) * 100, "aria-label": "Run progress" })),
			CardContent(el("ol", { class: "flex flex-col gap-1" }, list(() => STEPS, (step) => step.id, (step) => el("li", {},
				Collapsible({ class: "group/step" },
					CollapsibleTrigger(el("button", { type: "button", class: "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm hover:bg-muted" },
						() => {
							const current = status(step);
							if (current === "done") {
								return I.CircleCheck({ class: "size-4 text-emerald-600 dark:text-emerald-400" });
							}
							return current === "running" ? Spinner({ class: "size-4" }) : I.CircleDashed({ class: "size-4 text-muted-foreground" });
						},
						el("span", { class: "flex-1" }, step.title),
						el("span", { class: "text-xs text-muted-foreground tabular-nums" }, () => (status(step) === "done" ? `${(step.ms / 1000).toFixed(1)} s` : "")),
						I.ChevronRight({ class: "size-4 text-muted-foreground transition-transform group-data-[state=open]/step:rotate-90" }))),
					CollapsibleContent(el("pre", { class: "mx-2 mb-2 overflow-x-auto rounded-md bg-muted p-3 text-xs" }, step.detail))))))),
			el("div", { class: "flex justify-end px-6" },
				Button({ variant: "outline", size: "sm", disabled: () => s.cancelled || s.done >= STEPS.length, onclick: () => {
					s.cancelled = true;
				} }, "Cancel run"))));
}
