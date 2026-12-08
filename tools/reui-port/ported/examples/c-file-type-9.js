// Ported from ReUI's c-file-type-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardFooter, Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, uid } from "@nemanjan00/qrp-shadcdn";
import { FileType, getFileType, getFileTypeCategory } from "@nemanjan00/qrp-shadcdn/reui/file-type";
import { X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// One sample per kind of input getFileType reads: a file name, a path in
// another case, a MIME type, a folder, a well-known name and a URL with a
// query. The long URL goes last, so the wrap never strands a short chip on a
// row of its own.
const SAMPLES = ["Q3 report.pdf", "photos/IMG_2041.HEIC", "video/quicktime", "assets/", ".env.local", "https://example.com/data.csv?v=2"];
const VARIANTS = [{
	variant: "outline",
	label: "Outline"
}, {
	variant: "solid",
	label: "Solid"
}, {
	variant: "light",
	label: "Light"
}, {
	variant: "mono",
	label: "Mono"
}];

// Only the two fallbacks need words: a value with nothing to resolve draws a
// blank page, and an unknown extension draws a neutral page with its label.
function describe(value, type) {
	if (!value.trim()) return "Nothing to resolve yet, so it shows a blank page.";
	if (type === "empty") {
		return "No extension or known MIME type, so it shows a blank page.";
	}
	if (getFileTypeCategory(type) === "file") {
		return "Unknown extension, so it shows a neutral page with its label.";
	}
	return null;
}
export default function Pattern() {
	const id = uid("file-type");
	// Opens on a sample so the card shows a resolved type; Clear reaches the
	// blank state.
	const s = state({
		value: "Q3 report.pdf"
	});

	// getFileType is a pure string parse, so the icons, the readout and the
	// hint are thunks over the raw value, with no effect.
	const type = () => getFileType(s.value);
	const family = () => getFileTypeCategory(type());
	const hint = () => describe(s.value, type());
	const input = InputGroupInput({
		id: `${id}-value`,
		value: () => s.value,
		oninput: event => s.value = event.target.value,
		placeholder: "invoice.docx or image/png",
		autocomplete: "off",
		spellcheck: false
	});
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-6"
	}, el("div", {
		class: "flex flex-col gap-3"
	}, Field(FieldLabel({
		for: `${id}-value`
	}, "File name, path, URL or MIME type"), InputGroup(InputGroupAddon(FileType({
		type: type,
		size: "mini",
		"aria-hidden": "true"
	})), input, when(() => s.value !== "", () => InputGroupAddon({
		align: "inline-end"
	}, InputGroupButton({
		size: "icon-xs",
		"aria-label": "Clear",
		onclick: () => {
			// The button unmounts once the field is empty, so focus
			// goes back to the field instead of falling to the body.
			s.value = "";
			input.focus();
		}
	}, lucideIcon("x", X, {
		"aria-hidden": "true"
	})))))), el("div", {
		role: "group",
		"aria-labelledby": `${id}-samples`,
		class: "flex flex-wrap items-center gap-1.5"
	}, el("span", {
		id: `${id}-samples`,
		class: "text-muted-foreground me-1 text-xs"
	}, "Try"), SAMPLES.map(sample => Button({
		variant: "outline",
		size: "xs",
		class: "max-w-full",
		onclick: () => s.value = sample
	}, el("span", {
		class: "truncate"
	}, sample))))), Card(CardContent(el("div", {
		class: "grid grid-cols-4 justify-items-center gap-4"
	}, VARIANTS.map(({
		variant,
		label
	}) => el("div", {
		class: "flex flex-col items-center gap-2"
	}, FileType({
		type: type,
		variant: variant,
		size: "lg"
	}), el("span", {
		class: "text-muted-foreground text-xs"
	}, label))))), CardFooter(el("div", {
		role: "status",
		class: "flex min-w-0 flex-1 flex-col gap-1"
	}, el("dl", {
		class: "flex min-w-0 flex-wrap gap-x-6 gap-y-1"
	}, el("div", {
		class: "flex min-w-0 gap-2"
	}, el("dt", {
		class: "text-muted-foreground"
	}, "Type"), el("dd", {
		class: "truncate font-mono"
	}, type)), el("div", {
		class: "flex gap-2"
	}, el("dt", {
		class: "text-muted-foreground"
	}, "Family"), el("dd", {
		class: "font-mono"
	}, family))), when(hint, text => el("p", {
		class: "text-muted-foreground text-xs"
	}, text))))));
}
