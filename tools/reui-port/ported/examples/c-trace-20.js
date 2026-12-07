// Ported from ReUI's c-trace-20 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { BadgeCheck, MapPin, ShieldCheck, UserCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Asking for a new document turns the failure into a pending step, since the
// case stays open until the applicant replies.
export default function Pattern() {
	const s = state({
		screened: false,
		requested: false
	});
	const timer = setTimeout(() => {
		s.screened = true;
	}, 2400);
	onDispose(() => clearTimeout(timer));
	function requestDocument() {
		s.requested = true;
		// The button sits in the panel it replaces, so focus goes back to the row.
		addressTrigger.focus();
	}
	const addressTrigger = TraceCollapsibleTrigger(TraceLine({
		status: () => s.requested ? "pending" : "error"
	}, TraceIcon(lucideIcon("map-pin", MapPin, {})), TraceTitle(() => s.requested ? "Waiting for a new proof of address" : "Rejected the proof of address"), TraceDescription(() => s.requested ? "requested just now" : "too old")));
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceLine(TraceIcon(lucideIcon("badge-check", BadgeCheck, {})), TraceTitle("Verified the passport"), TraceDescription("chip and MRZ match")), TraceLine(TraceIcon(lucideIcon("user-check", UserCheck, {})), TraceTitle("Matched the selfie to the photo"), TraceDescription("97% similar")), TraceLine({
		status: () => s.screened ? undefined : "running"
	}, TraceIcon(lucideIcon("shield-check", ShieldCheck, {})), TraceTitle(() => s.screened ? "Screened sanctions and PEP lists" : "Screening sanctions and PEP lists"), () => s.screened ? TraceDescription("no matches") : null), TraceCollapsible({
		defaultOpen: true
	}, addressTrigger, TraceCollapsibleContent(el("div", {
		class: "flex flex-col items-start gap-3"
	}, when(() => s.requested, () => el("p", {
		class: "text-pretty"
	}, "Jordan was emailed a link to upload a recent one."), () => [el("p", {
		class: "text-pretty"
	}, "The utility bill is from June 2, and policy needs one from the last 90 days."), Button({
		size: "xs",
		variant: "outline",
		onclick: requestDocument
	}, "Request a new document")]))))), el("p", {
		role: "status",
		class: "sr-only"
	}, () => s.requested ? "New proof of address requested" : s.screened ? "Screening finished, no matches" : ""));
}
