// Ported from ReUI's c-color-picker-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { ColorPicker, ColorPickerArea, ColorPickerCopy, ColorPickerSlider, formatColor, useColorPicker } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
const FORMATS = [{
	format: "hex",
	label: "HEX"
}, {
	format: "rgb",
	label: "RGB"
}, {
	format: "hsl",
	label: "HSL"
}, {
	format: "hsb",
	label: "HSB"
}, {
	format: "oklch",
	label: "OKLCH"
}];

/* Reads the picker through its hook, so it needs no value of its own. The
   hook binds to the list, which finds its picker through qrp context. */
function FormatList() {
	const picker = useColorPicker();
	return picker.bind(el("ul", {
		class: "divide-y"
	}, FORMATS.map(({
		format,
		label
	}) => el("li", {
		class: "flex items-center gap-3 py-2 first:pt-0 last:pb-0"
	}, el("span", {
		class: "text-muted-foreground w-12 shrink-0 text-xs font-medium"
	}, label), el("code", {
		class: "min-w-0 flex-1 truncate font-mono text-sm"
	}, () => picker.color ? formatColor(picker.color, format) : "None"), ColorPickerCopy({
		format: format,
		size: "icon-xs",
		"aria-label": `Copy ${label}`
	})))));
}
export default function Pattern() {
	const s = state({
		value: "#14b8a6"
	});
	return Card({
		class: "w-full"
	}, CardContent(ColorPicker({
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		},
		alpha: true,
		"aria-label": "Color to convert"
	}, el("div", {
		class: "@container"
	}, el("div", {
		class: "grid grid-cols-1 gap-6 @xl:grid-cols-[13rem_minmax(0,1fr)] @xl:items-center"
	}, el("div", {
		class: "flex flex-col gap-3"
	}, ColorPickerArea({
		class: "h-36"
	}), ColorPickerSlider({
		channel: "hue"
	}), ColorPickerSlider({
		channel: "alpha"
	})), FormatList())))));
}
