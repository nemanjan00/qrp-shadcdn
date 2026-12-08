// Ported from ReUI's c-file-type-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FILE_TYPE_CATEGORIES, FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
// The blank page goes last: it stands for a file with no type, so it closes
// the set instead of sitting between two families.
const families = [...FILE_TYPE_CATEGORIES.filter(family => family !== "empty"), "empty"];
export default function Pattern() {
	// Cells fit "Presentation" in a monospace font. The width cap holds a row
	// to 5, so with room the 13 families wrap as 5, 5 and a centered 3.
	return el("ul", {
		class: "mx-auto flex max-w-lg flex-wrap justify-center gap-x-1 gap-y-5"
	}, families.map(family => el("li", {
		class: "flex w-22 flex-col items-center gap-2"
	}, FileType({
		type: family,
		"aria-hidden": "true"
	}), el("span", {
		class: "text-muted-foreground text-xs capitalize"
	}, family))));
}
