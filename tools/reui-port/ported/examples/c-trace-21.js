// Ported from ReUI's c-trace-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state, untracked } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { Check, Copy, List, Search, Send } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const DOMAIN = "mail.northwind.dev";
const RECORDS = [{
	id: "spf",
	label: "SPF",
	type: "TXT",
	name: "mail",
	value: "v=spf1 include:_spf.mailer.dev ~all"
}, {
	id: "dkim",
	label: "DKIM",
	type: "CNAME",
	name: "k1._domainkey.mail",
	value: "k1.dkim.mailer.dev"
}, {
	id: "dmarc",
	label: "DMARC",
	type: "TXT",
	name: "_dmarc.mail",
	value: "v=DMARC1; p=none; rua=mailto:dmarc@northwind.dev"
}];
// The records stay open beside the check that waits on them.
export default function Pattern() {
	const s = state({
		phase: "checking",
		copied: null
	});
	const timers = {
		phase: null,
		copied: null
	};
	const stop = key => {
		if (timers[key] !== null) {
			clearTimeout(timers[key]);
			timers[key] = null;
		}
	};
	onDispose(() => {
		stop("phase");
		stop("copied");
	});
	effect(() => {
		const next = {
			checking: "partial",
			rechecking: "ready"
		};
		const target = next[s.phase];
		untracked(() => stop("phase"));
		if (!target) return;
		timers.phase = setTimeout(() => {
			s.phase = target;
		}, 1600);
	});
	effect(() => {
		const copied = s.copied;
		untracked(() => stop("copied"));
		if (!copied) return;
		timers.copied = setTimeout(() => {
			s.copied = null;
		}, 1500);
	});
	function copy(id, value) {
		return navigator.clipboard.writeText(value).then(() => {
			s.copied = id;
		}).catch(() => {
			// Clipboard access is refused outside a secure context. The full value
			// is still in the cell's title.
		});
	}
	const checking = () => s.phase === "checking" || s.phase === "rechecking";
	const verified = () => s.phase === "ready";
	const found = () => s.phase === "partial" ? ["spf", "dkim"] : verified() ? RECORDS.map(r => r.id) : [];
	const status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground min-w-0 text-xs outline-none"
	}, () => checking() ? "Checking" : s.phase === "partial" ? "DNS changes can take up to an hour" : "Domain verified");
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine(TraceIcon(lucideIcon("list", List, {})), TraceTitle("Add ", RECORDS.length, " records at your DNS provider"))), TraceCollapsibleContent(Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Table({
		class: "table-fixed"
	}, TableHeader(TableRow(TableHead({
		class: "h-8 w-16"
	}, "Type"), TableHead({
		class: "h-8 w-28"
	}, "Name"), TableHead({
		class: "h-8"
	}, "Value"), TableHead({
		class: "h-8 w-9"
	}, el("span", {
		class: "sr-only"
	}, "Copy")))), TableBody(RECORDS.map(record => TableRow(TableCell({
		class: "py-1.5"
	}, record.type), TableCell({
		class: "py-1.5"
	}, el("code", {
		class: "block truncate text-xs"
	}, record.name)), TableCell({
		class: "py-1.5",
		title: record.value
	}, el("code", {
		class: "block truncate text-xs"
	}, record.value)), TableCell({
		class: "py-1.5"
	}, Button({
		size: "icon-xs",
		variant: "ghost",
		"aria-label": `Copy the ${record.label} value`,
		onclick: () => copy(record.id, record.value)
	}, () => s.copied === record.id ? lucideIcon("check", Check, {}) : lucideIcon("copy", Copy, {}))))))))))), TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine({
		status: () => checking() ? "running" : s.phase === "partial" ? "error" : undefined
	}, TraceIcon(lucideIcon("search", Search, {})), TraceTitle(() => checking() ? "Checking DNS for the records" : verified() ? "Verified all 3 records" : "Found 2 of 3 records, DMARC is missing"))), TraceCollapsibleContent(Trace(RECORDS.map(record => {
		const ok = () => found().includes(record.id);
		return TraceLine({
			status: () => checking() ? "pending" : ok() ? undefined : "error"
		}, TraceTitle(() => checking() ? `Look up ${record.label}` : ok() ? `${record.label} resolves` : `${record.label} not found on ${record.name}`));
	})))), TraceLine({
		status: () => s.phase === "ready" ? undefined : "pending"
	}, TraceIcon(lucideIcon("send", Send, {})), TraceTitle(() => s.phase === "ready" ? `Ready to send from ${DOMAIN}` : `Start sending from ${DOMAIN}`))), el("div", {
		class: "flex items-center gap-3"
	}, Button({
		size: "sm",
		variant: "outline",
		disabled: () => s.phase !== "partial",
		onclick: () => {
			s.phase = "rechecking";
			// The button disables itself, so focus moves to the status line.
			status.focus();
		}
	}, "Check DNS again"), status), el("p", {
		role: "status",
		class: "sr-only"
	}, () => s.copied ? `Copied the ${RECORDS.find(r => r.id === s.copied)?.label} value` : ""));
}
