// Ported from ReUI's c-marker-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Marker, MarkerContent, MarkerIcon } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Pencil, Plus, Trash2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const CHANGES = [{
	path: "src/lib/rate-limit.ts",
	kind: "added",
	delta: "+64"
}, {
	path: "src/app/api/send/route.ts",
	kind: "modified",
	delta: "+18 -4"
}, {
	path: "src/db/schema.ts",
	kind: "modified",
	delta: "+6 -1"
}, {
	path: "src/lib/legacy-throttle.ts",
	kind: "removed",
	delta: "-91"
}, {
	path: "README.md",
	kind: "modified",
	delta: "+3"
}];

// Both maps are written out per kind rather than assembled from the kind
// string, so every icon library prop stays a literal the registry installer
// can rewrite and every badge variant stays one the design system declares.
// Factories, not nodes: a DOM node lives in one place, and kinds repeat.
const ICONS = {
	added: () => lucideIcon("plus", Plus, {}),
	modified: () => lucideIcon("pencil", Pencil, {}),
	removed: () => lucideIcon("trash-2", Trash2, {})
};
const BADGES = {
	added: "success-light",
	modified: "info-light",
	removed: "destructive-light"
};

// The border variant rules off a row from the one BELOW it, so the last row
// drops back to the default: leaving it on ends the list on a line with
// nothing under it, which reads as a missing sixth file.
//
// The path is its own block level span because truncation needs a block box to
// apply to, and it carries a title so the tail a narrow card clips is still
// recoverable.
//
// The auto margin belongs on the badge, not on the delta: on the delta alone
// each badge trails its own path, and five paths of five lengths read ragged.
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-sm flex-col gap-2"
	}, CHANGES.map((change, index) => Marker({
		variant: index < CHANGES.length - 1 ? "border" : "default"
	}, MarkerIcon(ICONS[change.kind]()), MarkerContent(el("span", {
		class: "block truncate font-mono text-xs",
		title: change.path
	}, change.path)), Badge({
		class: "ms-auto",
		variant: BADGES[change.kind]
	}, change.kind), el("span", {
		class: "shrink-0 text-xs tabular-nums"
	}, change.delta))));
}
