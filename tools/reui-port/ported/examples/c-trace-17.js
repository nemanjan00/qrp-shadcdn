// Ported from ReUI's c-trace-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, el, state } from "@nemanjan00/qrp";
import { Button, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { Bug, CircleCheck, GitPullRequestArrow, Lock, MessageSquareText } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const FINDINGS = [{
	id: "null-user",
	kind: "bug",
	title: "Null user in getInvoice",
	fixed: "Guarded the null user",
	file: "lib/billing/invoice.ts",
	line: 42,
	explanation: "getUser returns null for a deleted account, and the export job runs for those too.",
	code: `const user = await getUser(userId)
return user.invoices.find((i) => i.id === id)`,
	focus: 2,
	suggestion: `const user = await getUser(userId)
if (!user) throw new NotFoundError("user")
return user.invoices.find((i) => i.id === id)`,
	diff: {
		added: [2],
		removed: []
	}
}, {
	id: "password-log",
	kind: "security",
	title: "Password in the error log",
	fixed: "Dropped the password from the log",
	file: "lib/auth/login.ts",
	line: 17,
	explanation: "Log lines are shipped to a third party and kept for 30 days.",
	code: `logger.error("login failed", { email, password })`,
	focus: 1,
	suggestion: `logger.error("login failed", { email, password })
logger.error("login failed", { email })`,
	diff: {
		added: [2],
		removed: [1]
	}
}];
// The Sheet returns focus to the row it opened from, which then says what
// happened to the comment.
export default function Pattern() {
	const s = state({
		openId: null,
		resolved: {}
	});
	const remaining = () => FINDINGS.filter(f => !s.resolved[f.id]).length;
	function resolve(id, resolution) {
		batch(() => {
			s.resolved = {
				...s.resolved,
				[id]: resolution
			};
			s.openId = null;
		});
	}
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceLine(TraceIcon(lucideIcon("git-pull-request-arrow", GitPullRequestArrow, {})), TraceTitle("Reviewed 6 changed files"), TraceDescription("+214 -38")), TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine(TraceIcon(lucideIcon("message-square-text", MessageSquareText, {})), TraceTitle("Left ", FINDINGS.length, " comments"), TraceDescription(remaining, " open"))), TraceCollapsibleContent(Trace(FINDINGS.map(finding => {
		const resolution = () => s.resolved[finding.id];
		return Sheet({
			open: () => s.openId === finding.id,
			onOpenChange: open => {
				s.openId = open ? finding.id : null;
			}
		}, SheetTrigger(el("button", {
			// Base UI's SheetTrigger renders its own button around the line.
			type: "button",
			"data-slot": "sheet-trigger"
		}, TraceLine(TraceIcon(() => resolution() === "applied" ? lucideIcon("circle-check", CircleCheck, {}) : KindGlyph({
			kind: finding.kind
		})), TraceTitle(() => resolution() === "applied" ? finding.fixed : resolution() === "dismissed" ? `Dismissed: ${finding.title}` : finding.title), TraceDescription(finding.file.split("/").pop(), ":", finding.line)))), SheetContent({
			class: "sm:max-w-lg"
		}, SheetHeader(SheetTitle(finding.title), SheetDescription(finding.explanation)), el("div", {
			class: "flex flex-col gap-3 px-4"
		}, CodeBlock({
			code: finding.code,
			language: "typescript",
			showLineNumbers: true,
			startLine: finding.line - finding.focus + 1,
			highlightedLines: [finding.focus],
			label: `${finding.file} at line ${finding.line}`
		}), el("p", {
			class: "text-muted-foreground text-sm"
		}, "Suggested change"), CodeBlock({
			code: finding.suggestion,
			language: "typescript",
			diff: finding.diff,
			wrap: true,
			label: "Suggested change"
		})), SheetFooter({
			class: "flex-row"
		}, Button({
			onclick: () => resolve(finding.id, "applied")
		}, "Apply suggestion"), Button({
			variant: "outline",
			onclick: () => resolve(finding.id, "dismissed")
		}, "Dismiss"))));
	}))))));
}
function KindGlyph({
	kind
}) {
	if (kind === "bug") {
		return lucideIcon("bug", Bug, {});
	}
	return lucideIcon("lock", Lock, {});
}
