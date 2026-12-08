// Ported from ReUI's c-color-picker-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ColorPicker, getContrastRatio } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { ArrowLeftRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

/* WCAG 2.2 thresholds: 4.5 and 7 for body text, 3 for large text. */
const CHECKS = [{
	level: "AA",
	text: "Body",
	min: 4.5
}, {
	level: "AAA",
	text: "Body",
	min: 7
}, {
	level: "AA",
	text: "Large",
	min: 3
}];

export default function Pattern() {
	const s = state({
		text: "#1e3a8a",
		background: "#dbeafe"
	});
	const ratio = () => s.text && s.background ? getContrastRatio(s.text, s.background) : null;
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Contrast checker"), CardDescription("WCAG ratios for a text and background pair.")), CardContent(el("div", {
		class: "flex flex-col gap-5"
	}, Frame(FramePanel({
		style: () => ({
			"--frame-panel-bg": s.background ?? "",
			color: s.text ?? ""
		})
	}, el("div", {
		class: "flex flex-col gap-1"
	}, el("p", {
		class: "text-lg font-semibold"
	}, "Quarterly report is ready"), el("p", {
		class: "text-sm"
	}, "Revenue grew 18% on the quarter, led by self-serve plans.")))), el("div", {
		class: "flex items-end gap-2"
	}, Field({
		class: "min-w-0 flex-1"
	}, FieldLabel({
		id: "contrast-text-label",
		for: "contrast-text"
	}, "Text"), ColorPicker({
		id: "contrast-text",
		value: () => s.text,
		onValueChange: value => {
			s.text = value;
		},
		"aria-labelledby": "contrast-text-label"
	})), Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Swap text and background",
		onclick: () => {
			const text = s.text;
			s.text = s.background;
			s.background = text;
		}
	}, lucideIcon("arrow-left-right", ArrowLeftRight, {
		"aria-hidden": "true"
	})), Field({
		class: "min-w-0 flex-1"
	}, FieldLabel({
		id: "contrast-background-label",
		for: "contrast-background"
	}, "Background"), ColorPicker({
		id: "contrast-background",
		value: () => s.background,
		onValueChange: value => {
			s.background = value;
		},
		"aria-labelledby": "contrast-background-label"
	}))), el("div", {
		class: "flex items-center justify-between gap-4"
	}, el("div", {
		role: "status"
	}, el("p", {
		class: "text-3xl font-semibold tabular-nums"
	}, () => ratio() ? `${ratio().toFixed(2)}:1` : "None"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "Contrast ratio")), el("ul", {
		class: "flex flex-col items-end gap-1.5"
	}, CHECKS.map(check => {
		const pass = () => ratio() !== null && ratio() >= check.min;
		return el("li", {
			class: "flex items-center gap-2 text-xs"
		}, el("span", {
			class: "text-muted-foreground"
		}, check.text, " ", check.level), Badge({
			variant: () => pass() ? "success-light" : "destructive-light"
		}, () => pass() ? "Pass" : "Fail"));
	}))))));
}
