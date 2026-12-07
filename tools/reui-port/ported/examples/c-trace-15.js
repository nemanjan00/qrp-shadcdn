// Ported from ReUI's c-trace-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, onDispose } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { ArrowLeftRight, CircleAlert, FileSpreadsheet, Users } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const ERRORS = [{
	row: 12,
	field: "email",
	problem: "Missing"
}, {
	row: 87,
	field: "phone",
	problem: "Not a phone number"
}, {
	row: 233,
	field: "email",
	problem: "Invalid domain"
}];
const TOTAL = 2404;

// The last step counts up in its description, and rejected rows are a Table
// because they are scanned by row number.
export default function Pattern() {
	const s = state({
		imported: 0
	});
	const done = () => s.imported >= TOTAL;
	let timer = null;
	const tick = () => {
		if (done()) return;
		timer = window.setTimeout(() => {
			s.imported = Math.min(s.imported + 143, TOTAL);
			tick();
		}, 120);
	};
	tick();
	onDispose(() => window.clearTimeout(timer));
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceLine(TraceIcon(lucideIcon("file-spreadsheet", FileSpreadsheet, {})), TraceTitle("Parsed contacts-october.csv"), TraceDescription("2,418 rows")), TraceLine(TraceIcon(lucideIcon("arrow-left-right", ArrowLeftRight, {})), TraceTitle("Mapped 8 of 9 columns"), TraceDescription("1 ignored")), TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine({
		status: "error"
	}, TraceIcon(lucideIcon("circle-alert", CircleAlert, {})), TraceTitle("Rejected 14 invalid rows"))), TraceCollapsibleContent(el("div", {
		class: "flex flex-col gap-2"
	}, Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Table(TableHeader(TableRow(TableHead({
		class: "h-8 w-14"
	}, "Row"), TableHead({
		class: "h-8"
	}, "Field"), TableHead({
		class: "h-8"
	}, "Problem"))), TableBody(ERRORS.map(error => TableRow(TableCell({
		class: "py-1.5"
	}, error.row), TableCell({
		class: "py-1.5"
	}, el("code", {
		class: "text-xs"
	}, error.field)), TableCell({
		class: "py-1.5"
	}, error.problem))))))), Button({
		variant: "link",
		size: "xs",
		// Base UI's Button rendered as a link (nativeButton=false) adds role=button.
		as: "a",
		href: "#",
		role: "button",
		class: "self-start"
	}, "Download all 14 rows as CSV")))), TraceLine({
		status: () => done() ? undefined : "running"
	}, TraceIcon(lucideIcon("users", Users, {})), TraceTitle(() => done() ? "Imported" : "Importing", " ", TOTAL.toLocaleString("en-US"), " ", "contacts"), TraceDescription({
		"aria-hidden": () => String(!done())
	}, () => done() ? "in 2.1s" : `${s.imported.toLocaleString("en-US")} of ${TOTAL.toLocaleString("en-US")}`))), el("p", {
		role: "status",
		class: "sr-only"
	}, () => done() ? `Imported ${TOTAL} contacts` : ""));
}
