// Ported from ReUI's c-radio-group-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldLabel, FieldTitle, RadioGroup, RadioGroupItem } from "@nemanjan00/qrp-shadcdn";
import { Plus as LucidePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const VisaIcon = props => el("svg", {
	viewBox: "0 0 24 24",
	fill: "none",
	...props
}, el("path", {
	d: "M9.5 8L7 16H5L3 8H5L6.25 13.5L8 8H9.5ZM11 8H12.5V16H11V8ZM16.5 10.5C16.5 9.7 15.8 9.2 14.8 9.2C14 9.2 13.3 9.5 12.8 10L12 9C12.8 8.3 13.8 8 15 8C16.8 8 18 9 18 10.5C18 13.5 14 12.5 14 14.2C14 14.8 14.5 15 15.2 15C16 15 16.7 14.7 17.2 14.2L18 15.2C17.2 15.9 16.2 16.2 15 16.2C13.5 16.2 12.5 15.3 12.5 14C12.5 11.2 16.5 12 16.5 10.5ZM21 16H19.5L22 8H23.5L21 16Z",
	fill: "#1A1F71"
}));
const MastercardIcon = props => el("svg", {
	viewBox: "0 0 24 24",
	fill: "none",
	...props
}, el("circle", {
	cx: "9",
	cy: "12",
	r: "5",
	fill: "#EB001B"
}), el("circle", {
	cx: "15",
	cy: "12",
	r: "5",
	fill: "#F79E1B"
}), el("path", {
	d: "M12 15.5C13.2 14.5 14 13.3 14 12C14 10.7 13.2 9.5 12 8.5C10.8 9.5 10 10.7 10 12C10 13.3 10.8 14.5 12 15.5Z",
	fill: "#FF5F00"
}));
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, RadioGroup({
		defaultValue: "visa",
		class: "flex flex-col gap-3"
	}, FieldLabel({
		for: "pay-visa",
		class: "relative p-0!"
	}, Field({
		orientation: "horizontal"
	}, el("div", {
		class: "absolute top-3 right-3"
	}, RadioGroupItem({
		value: "visa",
		id: "pay-visa"
	})), FieldTitle({
		class: "flex flex-col items-start gap-4!"
	}, el("div", {
		class: "bg-background border-border flex size-10 items-center justify-center rounded-lg border p-1.5 shadow-xs shadow-black/5"
	}, VisaIcon({
		class: "size-full"
	})), el("div", {
		class: "flex flex-col items-start gap-0.5"
	}, el("span", {
		class: "text-sm font-medium"
	}, "Visa ending in 4242"), el("span", {
		class: "text-muted-foreground text-xs"
	}, "Expires 12/26"))))), FieldLabel({
		for: "pay-mc",
		class: "relative p-0!"
	}, Field({
		orientation: "horizontal"
	}, el("div", {
		class: "absolute top-3 right-3"
	}, RadioGroupItem({
		value: "mastercard",
		id: "pay-mc"
	})), FieldTitle({
		class: "flex flex-col items-start gap-4!"
	}, el("div", {
		class: "bg-background border-border rounded-2xl flex size-10 items-center justify-center border p-1.5 shadow-xs shadow-black/5"
	}, MastercardIcon({
		class: "size-full"
	})), el("div", {
		class: "flex flex-col items-start gap-0.5"
	}, el("span", {
		class: "text-sm font-medium"
	}, "Mastercard ending in 8888"), el("span", {
		class: "text-muted-foreground text-xs"
	}, "Expires 09/25"))))), FieldLabel({
		for: "pay-new",
		class: "relative p-0!"
	}, Field({
		orientation: "horizontal",
		class: "justify-center"
	}, RadioGroupItem({
		value: "new",
		id: "pay-new",
		class: "absolute top-3 right-3"
	}), FieldTitle({
		class: "flex items-center gap-2"
	}, lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true",
		class: "size-4 opacity-60"
	}), "Add new payment method")))));
}
