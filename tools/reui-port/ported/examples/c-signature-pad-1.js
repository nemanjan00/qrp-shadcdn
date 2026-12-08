// Ported from ReUI's c-signature-pad-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadPlaceholder, SignaturePadPreview, SignaturePadSave } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
export default function Pattern() {
	const s = state({
		saved: []
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-lg flex-col gap-3"
	}, SignaturePad(SignaturePadArea({
		variant: "muted",
		class: "h-60"
	}, SignaturePadPlaceholder(), SignaturePadControls({
		position: "bottom-end"
	}, SignaturePadClear(), SignaturePadSave({
		format: "json",
		onSave: (_, strokes) => s.saved = strokes
	})))), el("div", {
		role: "status"
	}, when(() => s.saved.length > 0, () => el("div", {
		class: "text-muted-foreground flex items-center gap-3 text-sm"
	}, "Saved", SignaturePadPreview({
		strokes: () => s.saved,
		class: "h-8 w-auto"
	})))));
}
