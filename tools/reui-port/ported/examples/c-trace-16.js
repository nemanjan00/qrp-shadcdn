// Ported from ReUI's c-trace-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, el, state, when } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CornerDownRight, Package, ShieldAlert, ShieldCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const ADVISORIES = [{
	id: "CVE-2024-45296",
	pkg: "path-to-regexp",
	version: "0.1.7",
	severity: "high",
	kind: "ReDoS",
	issue: "Backtracking regex in route parsing, fixed in 0.1.10",
	path: ["express 4.19.2", "path-to-regexp 0.1.7"],
	fixedPath: ["express 4.20.0", "path-to-regexp 0.1.10"],
	fix: {
		action: "Upgrade express to 4.20.0",
		done: "Upgraded express to 4.20.0",
		why: "express 4.19.2 pins 0.1.7, so express itself has to move."
	}
}, {
	id: "CVE-2024-4068",
	pkg: "braces",
	version: "3.0.2",
	severity: "high",
	kind: "Memory exhaustion",
	issue: "No limit on input length, fixed in 3.0.3",
	path: ["lint-staged 15.2.2", "micromatch 4.0.5", "braces 3.0.2"],
	fixedPath: ["lint-staged 15.2.2", "micromatch 4.0.5", "braces 3.0.3"],
	fix: {
		action: "Update the lockfile",
		done: "Updated braces to 3.0.3",
		why: "micromatch asks for ^3.0.2, which already allows 3.0.3."
	}
}, {
	id: "CVE-2024-55565",
	pkg: "nanoid",
	version: "3.3.7",
	severity: "moderate",
	kind: "Predictable IDs",
	issue: "Non-integer sizes weaken the output, fixed in 3.3.8",
	path: ["postcss 8.4.38", "nanoid 3.3.7"],
	fixedPath: ["postcss 8.4.38", "nanoid 3.3.8"],
	fix: {
		action: "Update the lockfile",
		done: "Updated nanoid to 3.3.8",
		why: "postcss asks for ^3.3.7, which already allows 3.3.8."
	}
}];

// The chain decides the fix: a parent that pins the version needs an upgrade,
// a caret range only a lockfile update.
export default function Pattern() {
	const s = state({
		fixed: [],
		announcement: ""
	});
	const triggers = new Map();
	const open = () => ADVISORIES.filter(a => !s.fixed.includes(a.id));
	const high = () => open().filter(a => a.severity === "high").length;
	function fix(advisory) {
		batch(() => {
			s.fixed = [...s.fixed, advisory.id];
			s.announcement = advisory.fix.done;
		});
		// The button lives in the panel it changes, so focus returns to the row,
		// and the status line says what changed.
		triggers.get(advisory.id)?.focus();
	}
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceLine(TraceIcon(lucideIcon("package", Package, {})), TraceTitle("Audited 1,284 dependencies"), TraceDescription(() => open().length ? `${open().length} open, ${high()} high` : "all fixed")), ADVISORIES.map(advisory => {
		const done = () => s.fixed.includes(advisory.id);
		const trigger = TraceCollapsibleTrigger(TraceLine(TraceIcon(() => done() ? lucideIcon("shield-check", ShieldCheck, {}) : lucideIcon("shield-alert", ShieldAlert, {})), TraceTitle(() => done() ? advisory.fix.done : `${advisory.kind} in ${advisory.pkg} ${advisory.version}`), () => done() ? null : Badge({
			variant: advisory.severity === "high" ? "destructive-light" : "warning-light"
		}, advisory.severity)));
		triggers.set(advisory.id, trigger);
		return TraceCollapsible(trigger, TraceCollapsibleContent(el("div", {
			class: "flex flex-col gap-3"
		}, el("p", {}, advisory.issue, "."), when(done, () => Trace(TraceLine(TraceTitle("apps/web")), advisory.fixedPath.map(step => PathLine(step))), () => Trace(TraceLine(TraceTitle("apps/web")), advisory.path.map(step => PathLine(step)))), when(done, () => el("p", {}, advisory.fix.why), () => el("div", {
			class: "flex items-center gap-3"
		}, Button({
			size: "xs",
			variant: "outline",
			onclick: () => fix(advisory)
		}, advisory.fix.action), el("code", {
			class: "text-xs"
		}, advisory.id))))));
	})), el("p", {
		role: "status",
		class: "sr-only"
	}, () => s.announcement));
}
function PathLine(step) {
	return TraceLine(TraceIcon(lucideIcon("corner-down-right", CornerDownRight, {})), TraceTitle(el("code", {
		class: "text-xs"
	}, step)));
}
