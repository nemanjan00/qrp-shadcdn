// Ported from ReUI's c-file-type-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Field, FieldContent, FieldDescription, FieldLabel, FieldLegend, FieldSet, FieldTitle, RadioGroup, RadioGroupItem, uid } from "@nemanjan00/qrp-shadcdn";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
const FORMATS = [{
	value: "pdf",
	title: "PDF document",
	description: "Fixed layout, ready to share or print"
}, {
	value: "docx",
	title: "Word document",
	description: "Editable in Word or Google Docs"
}, {
	value: "xlsx",
	title: "Excel workbook",
	description: "Every table on its own sheet"
}, {
	value: "csv",
	title: "CSV table",
	description: "Plain rows for any data tool"
}, {
	value: "png",
	title: "PNG images",
	description: "One image per page, for slides"
}];
export default function Pattern() {
	// A prefix from useId keeps every label paired with its own radio when the
	// picker renders more than once on a page.
	const id = uid("export");
	// Preselected on purpose: an export always needs a format, so there is no
	// empty state worth showing.
	const s = state({
		format: "pdf",
		exported: null
	});
	return FieldSet({
		class: "mx-auto w-full max-w-sm"
	}, FieldLegend("Export format"), FieldDescription("Q3 revenue report, 24 pages."), RadioGroup({
		value: () => s.format,
		onValueChange: value => s.format = value
	}, FORMATS.map(option => FieldLabel({
		for: `${id}-${option.value}`
	}, Field({
		orientation: "horizontal"
	}, FileType({
		type: option.value
	}), FieldContent(FieldTitle(option.title), FieldDescription(option.description)), RadioGroupItem({
		value: option.value,
		id: `${id}-${option.value}`
	}))))), el("div", {
		class: "flex items-center justify-between gap-3"
	}, el("p", {
		role: "status",
		class: "text-muted-foreground min-w-0 text-xs"
	}, () => s.exported ? `Exported q3-revenue-report.${s.exported}` : null), Button({
		type: "button",
		onclick: () => s.exported = s.format
	}, "Export ", () => s.format.toUpperCase())));
}
