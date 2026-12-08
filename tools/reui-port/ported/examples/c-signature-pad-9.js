// Ported from ReUI's c-signature-pad-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { uid, Field, FieldContent, FieldDescription, FieldLabel, Switch } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadGuide, SignaturePadPlaceholder } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
const INPUT_LABEL = {
	pen: "Stylus, width from pressure",
	touch: "Finger, width from speed",
	mouse: "Mouse, width from speed"
};
export default function Pattern() {
	const id = uid("pen");
	const s = state({
		penOnly: false,
		lastInput: null
	});
	return SignaturePad({
		pointerTypes: () => s.penOnly ? ["pen"] : undefined,
		onStrokeStart: ({
			pointerType
		}) => s.lastInput = pointerType,
		class: "mx-auto max-w-lg"
	}, Field({
		orientation: "horizontal"
	}, FieldContent(FieldLabel({
		for: `${id}-pen`
	}, "Pen only"), FieldDescription("Ignore touch and mouse, so a hand resting on the screen leaves no marks.")), Switch({
		id: `${id}-pen`,
		checked: () => s.penOnly,
		onCheckedChange: checked => s.penOnly = checked
	})), SignaturePadArea({
		class: "h-48"
	}, SignaturePadGuide(), SignaturePadPlaceholder(() => s.penOnly ? "Sign with a stylus" : "Sign with a stylus, finger or mouse"), SignaturePadControls({
		position: "top-end"
	}, SignaturePadClear({
		variant: "ghost"
	}))), el("div", {
		class: "text-muted-foreground flex items-center gap-2 text-xs"
	}, "Last stroke", Badge({
		variant: "outline"
	}, () => s.lastInput ? INPUT_LABEL[s.lastInput] : "None yet")));
}
