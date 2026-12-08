// Ported from ReUI's c-color-picker-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { ColorPicker, ColorPickerContent, ColorPickerInput, ColorPickerSwatch, formatColor, parseColor } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/* Tailwind's blue scale in OKLCH: lightness per step, and chroma relative to
   500. The base color becomes 500 and the curve bends around its lightness. */
const LIGHTNESS = [97, 93.2, 88.2, 80.9, 70.7, 62.3, 54.6, 48.8, 42.4, 37.9, 28.2];
const CHROMA = [0.07, 0.15, 0.28, 0.47, 0.77, 1, 1.14, 1.14, 0.93, 0.68, 0.43];
function buildScale(base) {
	const oklch = parseColor(formatColor(base, "oklch"));
	if (!oklch) return [];
	const [lightness, chroma, hue] = oklch.channels;
	return STEPS.map((step, index) => {
		const target = LIGHTNESS[index];
		const l = index < 5 ? 100 - (100 - target) * (100 - lightness) / (100 - 62.3) : target * lightness / 62.3;
		const color = {
			space: "oklch",
			channels: [l, chroma * CHROMA[index], hue],
			alpha: 1
		};
		return {
			step,
			value: formatColor(color, "hex")
		};
	});
}
export default function Pattern() {
	const s = state({
		base: "#7c3aed",
		copied: false
	});
	const scale = () => {
		const parsed = parseColor(s.base);
		return parsed ? buildScale(parsed) : [];
	};
	const css = () => scale().map(({
		step,
		value
	}) => `--brand-${step}: ${value};`).join("\n");
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Brand scale"), CardDescription("11 shades from one base color."), CardAction(Button({
		variant: "outline",
		size: "sm",
		disabled: () => !css(),
		onclick: () => navigator.clipboard.writeText(css()).then(() => {
			s.copied = true;
		}, () => {
			s.copied = false;
		})
	}, () => s.copied ? "Copied" : "Copy CSS"))), CardContent(el("div", {
		class: "flex flex-col gap-5"
	}, Field(FieldLabel({
		for: "brand-base"
	}, "Base color"), ColorPicker({
		id: "brand-base",
		value: () => s.base,
		onValueChange: next => {
			s.base = next;
			s.copied = false;
		}
	}, ColorPickerInput(), ColorPickerContent())), el("ol", {
		class: "grid grid-cols-11 gap-1"
	}, list(scale, item => item.step, item => el("li", {
		class: "flex flex-col items-center gap-1.5"
	}, ColorPickerSwatch({
		color: () => item.value,
		"aria-label": () => `${item.step}, ${item.value}`,
		class: "h-10 w-full"
	}), el("span", {
		class: "text-muted-foreground text-[0.625rem] tabular-nums"
	}, item.step)))), el("span", {
		role: "status",
		class: "sr-only"
	}, () => s.copied ? "CSS variables copied" : ""))));
}
