// Ported from ReUI's c-signature-pad-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { ButtonGroup, ButtonGroupText, buttonVariants } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadGuide, SignaturePadPlaceholder, SignaturePadSave, getSignaturePadBounds } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
const FORMATS = [{
	format: "png",
	label: "PNG",
	ext: "png"
}, {
	format: "jpeg",
	label: "JPEG",
	ext: "jpg"
}, {
	format: "svg",
	label: "SVG",
	ext: "svg"
}, {
	format: "json",
	label: "JSON",
	ext: "json"
}];
const PADDING = 16;
export default function Pattern() {
	const s = state({
		result: null
	});
	const isImage = () => s.result !== null && s.result.format !== "json";
	return el("div", {
		class: "mx-auto flex w-full max-w-lg flex-col gap-4"
	}, SignaturePad({
		onValueChange: () => s.result = null
	}, SignaturePadArea({
		class: "h-44"
	}, SignaturePadGuide(), SignaturePadPlaceholder()), el("div", {
		class: "flex flex-wrap items-center gap-2"
	}, ButtonGroup({
		"aria-label": "Export format"
	}, ButtonGroupText("Export"), FORMATS.map(item => SignaturePadSave({
		format: item.format,
		options: {
			background: "#ffffff",
			padding: PADDING
		},
		size: "sm",
		onSave: (value, strokes) => {
			const bounds = getSignaturePadBounds(strokes);
			s.result = {
				...item,
				value,
				width: Math.ceil((bounds?.width ?? 0) + PADDING * 2),
				height: Math.ceil((bounds?.height ?? 0) + PADDING * 2)
			};
		}
	}, item.label))), SignaturePadClear({
		variant: "ghost",
		size: "sm",
		class: "ms-auto"
	}, "Clear"))), el("p", {
		role: "status",
		class: "sr-only"
	}, () => s.result && `${s.result.label} ready, ${(new Blob([s.result.value]).size / 1024).toFixed(1)} KB`), when(() => s.result, () => Frame({
		spacing: "sm"
	}, FramePanel(el("div", {
		class: "flex flex-col gap-3"
	}, el("div", {
		class: "flex items-center gap-2 text-sm"
	}, el("span", {
		class: "font-medium"
	}, () => s.result.label), el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), el("span", {
		class: "text-muted-foreground"
	}, () => (new Blob([s.result.value]).size / 1024).toFixed(1), " KB"), el("a", {
		href: () => isImage() ? s.result.value : `data:application/json;charset=utf-8,${encodeURIComponent(s.result.value)}`,
		download: () => `signature.${s.result.ext}`,
		class: buttonVariants({
			variant: "outline",
			size: "xs",
			class: "ms-auto"
		})
	}, "Download")), isImage() ? el("img", {
		src: () => s.result.value,
		alt: () => `Signature exported as ${s.result.label}`,
		width: () => s.result.width,
		height: () => s.result.height,
		class: "max-h-32 w-auto self-start"
	}) : el("p", {
		class: "text-muted-foreground line-clamp-3 font-mono text-xs break-all"
	}, () => s.result.value))))));
}
