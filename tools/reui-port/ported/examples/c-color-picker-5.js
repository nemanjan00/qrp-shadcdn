// Ported from ReUI's c-color-picker-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ColorPicker, ColorPickerContent, ColorPickerSwatch, ColorPickerSwatches, ColorPickerTrigger, getForegroundColor } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
import { Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const LABEL_COLORS = [{
	value: "#ef4444",
	label: "Red"
}, {
	value: "#f97316",
	label: "Orange"
}, {
	value: "#eab308",
	label: "Yellow"
}, {
	value: "#22c55e",
	label: "Green"
}, {
	value: "#14b8a6",
	label: "Teal"
}, {
	value: "#3b82f6",
	label: "Blue"
}, {
	value: "#8b5cf6",
	label: "Violet"
}, {
	value: "#ec4899",
	label: "Pink"
}, {
	value: "#64748b",
	label: "Slate"
}];
export default function Pattern() {
	const s = state({
		name: "Needs design",
		color: "#8b5cf6"
	});
	const custom = () => !!s.color && !LABEL_COLORS.some(preset => preset.value === s.color);
	const ink = () => s.color ? getForegroundColor(s.color) : null;
	return Card({
		class: "w-full max-w-sm"
	}, CardHeader(CardTitle("Edit label"), CardDescription("Labels group issues across projects.")), CardContent(FieldGroup(Field(FieldLabel({
		for: "label-name"
	}, "Name"), Input({
		id: "label-name",
		value: () => s.name,
		oninput: event => {
			s.name = event.target.value;
		}
	})), Field(FieldLabel({
		id: "label-color-label"
	}, "Color"), ColorPicker({
		value: () => s.color,
		onValueChange: value => {
			s.color = value;
		}
	}, el("div", {
		class: "flex items-center gap-3"
	}, ColorPickerSwatches({
		colors: LABEL_COLORS,
		shape: "circle",
		"aria-labelledby": "label-color-label",
		class: "flex-1"
	}), ColorPickerTrigger({
		size: "icon-sm",
		"aria-label": "Custom color"
	}, when(custom, () => ColorPickerSwatch({
		shape: "circle"
	}), () => lucideIcon("plus", Plus, {
		"aria-hidden": "true"
	}))), ColorPickerContent({
		align: "end"
	})))), el("div", {
		class: "flex items-center gap-3"
	}, el("span", {
		class: "text-muted-foreground text-sm"
	}, "Preview"), Badge({
		style: () => ({
			backgroundColor: s.color ?? undefined,
			color: ink() ?? undefined
		})
	}, () => s.name.trim() || "Untitled")))));
}
