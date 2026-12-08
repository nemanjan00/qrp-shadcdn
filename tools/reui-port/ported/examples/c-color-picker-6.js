// Ported from ReUI's c-color-picker-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, InputGroup, InputGroupAddon, InputGroupInput, Label } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ColorPicker, ColorPickerChannelInput, ColorPickerCopy, ColorPickerSlider, getForegroundColor, isColorInSrgb, parseColor } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
const CHANNELS = [{
	channel: "lightness",
	short: "L"
}, {
	channel: "chroma",
	short: "C"
}, {
	channel: "hue",
	short: "H"
}];
export default function Pattern() {
	/* Tailwind's blue-500, a P3 color: its chroma runs past sRGB. */
	const s = state({
		primary: "oklch(62.3% 0.214 259.815)"
	});
	const color = () => parseColor(s.primary);
	const foreground = () => color() ? getForegroundColor(color()) : null;
	/* The preview re-points the theme tokens themselves, so the Button and the
     Badge below render exactly as they would with this --primary. */
	const theme = () => s.primary && foreground() ? {
		"--primary": s.primary,
		"--primary-foreground": foreground()
	} : {};
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Primary color"), CardDescription("Tune the --primary token in OKLCH, the format shadcn and Tailwind v4 themes use.")), CardContent(el("div", {
		class: "flex flex-col gap-5"
	}, ColorPicker({
		value: () => s.primary,
		onValueChange: value => {
			s.primary = value;
		},
		format: "oklch",
		"aria-label": "Primary color"
	}, el("div", {
		class: "grid gap-3"
	}, CHANNELS.map(({
		channel,
		short
	}) => el("div", {
		class: "grid grid-cols-[1rem_1fr_4.5rem] items-center gap-3"
	}, el("span", {
		"aria-hidden": "true",
		class: "text-muted-foreground text-xs font-medium"
	}, short), ColorPickerSlider({
		channel: channel,
		colorSpace: "oklch"
	}), InputGroup(ColorPickerChannelInput({
		channel: channel,
		colorSpace: "oklch"
	}))))), InputGroup(InputGroupInput({
		/* Base UI's Field gives every input an id. */
		id: "primary-css-variable",
		readonly: true,
		value: () => `--primary: ${s.primary ?? "none"};`,
		"aria-label": "CSS variable"
	}), InputGroupAddon({
		align: "inline-end"
	}, ColorPickerCopy({
		size: "icon-xs"
	})))), el("div", {
		class: "flex flex-wrap items-center gap-3",
		style: theme
	}, Button("Save changes"), Badge("New"), el("div", {
		class: "flex items-center gap-2"
	}, Checkbox({
		id: "primary-notify",
		defaultChecked: true
	}), Label({
		for: "primary-notify"
	}, "Notify team")), when(() => color() && !isColorInSrgb(color()), () => Badge({
		variant: "warning-light",
		class: "ms-auto"
	}, "Outside sRGB"))))));
}
