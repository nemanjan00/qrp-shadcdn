// Ported from ReUI's c-color-picker-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, when } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { ColorPicker, ColorPickerArea, ColorPickerContent, ColorPickerFields, ColorPickerPanel, ColorPickerSlider, ColorPickerSwatch, ColorPickerTrigger, formatColor, useColorPicker } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
const PROPERTIES = [{
	id: "inspector-fill",
	label: "Fill",
	value: "#6366f1"
}, {
	id: "inspector-stroke",
	label: "Stroke",
	value: "#0f172a"
}, {
	id: "inspector-shadow",
	label: "Shadow",
	value: "#0f172a40"
}];

/* Hex and opacity apart, the way design tools print a color. The hook binds
   to the trigger it fills, which finds its picker through qrp context. */
function InspectorTrigger(props) {
	const picker = useColorPicker();
	return picker.bind(ColorPickerTrigger(props, when(() => Boolean(picker.color), () => [ColorPickerSwatch(), el("span", {
		class: "font-mono text-xs"
	}, () => formatColor({
		...picker.color,
		alpha: 1
	}, "hex").slice(1).toUpperCase()), el("span", {
		class: "text-muted-foreground ms-auto text-xs tabular-nums"
	}, () => Math.round(picker.color.alpha * 100), "%")])));
}
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader(CardTitle("Rectangle"), CardDescription("Hero card, 320 by 180")), CardContent(el("div", {
		class: "flex flex-col gap-2.5"
	}, PROPERTIES.map(({
		id,
		label,
		value
	}) => el("div", {
		class: "grid grid-cols-[3.5rem_1fr] items-center gap-3"
	}, el("span", {
		id: id,
		class: "text-muted-foreground text-sm"
	}, label), ColorPicker({
		defaultValue: value,
		alpha: true,
		"aria-labelledby": id
	}, InspectorTrigger({
		size: "sm",
		class: "w-full"
	}), ColorPickerContent({
		align: "end"
	}, ColorPickerPanel(el("div", {
		class: "flex gap-3"
	}, ColorPickerArea({
		class: "h-44 w-auto min-w-0 flex-1"
	}), ColorPickerSlider({
		channel: "hue",
		orientation: "vertical",
		class: "h-44"
	}), ColorPickerSlider({
		channel: "alpha",
		orientation: "vertical",
		class: "h-44"
	})), ColorPickerFields()))))))));
}
