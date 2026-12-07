// Ported from ReUI's c-marker-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Marker, MarkerContent, MarkerIcon } from "@nemanjan00/qrp-shadcdn";
import { Check, FileText, GitMerge, RotateCcw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// render REPLACES the row rather than wrapping it, so the marker's own classes
// land on the anchor and the primitive's link treatment comes for free. A
// button gets no such treatment, which is why only the button carries a hover.
//
// The button toggles real state and the row rewrites itself, because a control
// that only looks clickable is a decorative control. That is the one reason
// this file is a client component.
//
// The icon swap is two complete elements behind a ternary instead of one
// element with a computed name, because every library prop has to stay a
// literal string for the registry installer to rewrite it.
export default function Pattern() {
	const s = state({
		reverted: false
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-sm flex-col gap-4"
	}, Marker({
		as: "a",
		href: "#"
	}, MarkerIcon(lucideIcon("git-merge", GitMerge, {})), MarkerContent("Review pull request #412")), Marker({
		as: "a",
		href: "#"
	}, MarkerIcon(lucideIcon("file-text", FileText, {})), MarkerContent("Open the diff for rate-limit.ts")), Marker({
		as: "button",
		type: "button",
		class: "hover:text-foreground transition-colors",
		onclick: () => {
			s.reverted = !s.reverted;
		}
	}, MarkerIcon(() => s.reverted ? lucideIcon("check", Check, {}) : lucideIcon("rotate-ccw", RotateCcw, {})), MarkerContent(() => s.reverted ? "Undo the revert" : "Revert this change")), el("span", {
		role: "status",
		"aria-live": "polite",
		class: "sr-only"
	}, () => s.reverted ? "Change reverted" : ""));
}
