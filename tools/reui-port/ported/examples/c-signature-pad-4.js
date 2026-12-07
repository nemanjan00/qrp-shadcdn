// Ported from ReUI's c-signature-pad-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, onDispose } from "@nemanjan00/qrp";
import { Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger, Separator, buttonVariants, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Badge, SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadGuide, SignaturePadPlaceholder, SignaturePadRedo, SignaturePadUndo } from "@nemanjan00/qrp-shadcdn/reui";
import { CircleCheck, Download, Image, PenTool, Play } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/* `undefined` follows the theme's text color, so it stays legible in dark mode. */
const INKS = [{
	label: "Default",
	color: undefined,
	swatch: "bg-foreground"
}, {
	label: "Blue",
	color: "#2563eb",
	swatch: "bg-blue-600"
}, {
	label: "Green",
	color: "#059669",
	swatch: "bg-emerald-600"
}];
const WEIGHTS = [{
	label: "Fine",
	min: 0.5,
	max: 1.8,
	sample: 1
}, {
	label: "Medium",
	min: 0.8,
	max: 3.2,
	sample: 1.75
}, {
	label: "Bold",
	min: 1.6,
	max: 5.5,
	sample: 2.75
}];
function Swatch({
	class: className
}) {
	return el("span", {
		"aria-hidden": "true",
		class: cn("ring-foreground/15 size-3.5 shrink-0 rounded-full ring-1 ring-inset", className)
	});
}
function Stroke({
	width
}) {
	return el("svg", {
		"aria-hidden": "true",
		viewBox: "0 0 24 12",
		fill: "none",
		stroke: "currentColor",
		"stroke-linecap": "round",
		"stroke-width": width,
		class: "w-5 shrink-0"
	}, el("path", {
		d: "M2 8c3-5 6-5 9-1s7 4 11-3"
	}));
}
function download(href, name) {
	const link = document.createElement("a");
	link.href = href;
	link.download = name;
	link.click();
}
function DownloadMenuIcon({
	format
}) {
	return format === "png" ? lucideIcon("image", Image, {
		"aria-hidden": "true"
	}) : lucideIcon("pen-tool", PenTool, {
		"aria-hidden": "true"
	});
}
const DOWNLOADS = [{
	format: "png",
	label: "PNG image"
}, {
	format: "svg",
	label: "SVG vector"
}];
/* Base UI's trigger renders the Button itself (`render`), keeping the
   trigger's slot and id and mirroring `disabled` as data-disabled. The
   children go in as one array: a single element child would itself become
   the trigger (qrp-shadcdn's asChild). */
const menuTrigger = (props, ...children) => {
	const { variant, size, class: className, disabled, ...rest } = props;
	return DropdownMenuTrigger({
		...rest,
		id: uid("menu-trigger"),
		disabled,
		"data-disabled": () => (disabled && disabled() ? "" : undefined),
		class: buttonVariants({ variant, size, class: className })
	}, children);
};
export default function Pattern() {
	const s = state({
		ink: INKS[0],
		weight: WEIGHTS[1],
		strokes: [],
		replay: null,
		signedAt: null
	});

	/* While set, the pad shows this partial copy instead of the real value. */

	/* React focuses the status line through a ref once it mounts. */
	const focusOnMount = (node) => {
		queueMicrotask(() => node.focus());
		return node;
	};
	const frame = { current: 0 };
	const padRef = { current: null };
	onDispose(() => cancelAnimationFrame(frame.current));
	const playBack = () => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		const total = s.strokes.reduce((sum, stroke) => sum + stroke.points.length, 0);
		const perFrame = Math.max(2, Math.ceil(total / 80));
		let shown = 0;
		const step = () => {
			shown += perFrame;
			let left = shown;
			const partial = [];
			for (const stroke of s.strokes) {
				if (left <= 0) break;
				partial.push(left >= stroke.points.length ? stroke : {
					...stroke,
					points: stroke.points.slice(0, left)
				});
				left -= stroke.points.length;
			}
			if (shown < total) {
				s.replay = partial;
				frame.current = requestAnimationFrame(step);
			} else {
				s.replay = null;
			}
		};
		frame.current = requestAnimationFrame(step);
	};
	const locked = () => s.signedAt !== null || s.replay !== null;

	/* Through apiRef, so a menu item outside the pad's parts can export it.
     Paper-white PNG, so the file reads the same on any page. */
	const save = format => {
		const value = padRef.current?.serialize(format, format === "png" ? {
			background: "#ffffff"
		} : undefined);
		if (value) download(value, `signature.${format}`);
	};
	return Card({
		class: "mx-auto w-full max-w-lg"
	}, CardHeader(CardTitle("Statement of work"), CardDescription(el("span", {
		class: "flex items-center gap-2"
	}, "Harbor & Pine Design", el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), "SOW-2041")), CardAction(el("div", {
		class: "flex items-center gap-2"
	}, () => s.signedAt && Button({
		variant: "ghost",
		size: "xs",
		onclick: () => {
			s.signedAt = null;
			requestAnimationFrame(() => padRef.current?.focus());
		}
	}, "Edit"), Badge({
		variant: () => s.signedAt ? "success-light" : "secondary"
	}, () => s.signedAt ? "Signed" : "Draft")))), CardContent(SignaturePad({
		apiRef: padRef,
		value: () => s.replay ?? s.strokes,
		onValueChange: value => {
			s.strokes = value;
		},
		color: () => s.ink.color,
		minWidth: () => s.weight.min,
		maxWidth: () => s.weight.max,
		readOnly: locked
	}, SignaturePadArea({
		"aria-label": "Client signature",
		class: "h-44"
	}, SignaturePadGuide({
		class: "bottom-11"
	}), SignaturePadPlaceholder(), el("p", {
		"aria-hidden": "true",
		class: "text-muted-foreground pointer-events-none absolute start-6 bottom-4 text-xs"
	}, "Daniel Reyes, Client")), el("div", {
		class: "flex items-center gap-1 pt-1"
	}, DropdownMenu(menuTrigger({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": () => `Ink color, ${s.ink.label}`,
		disabled: locked
	}, Swatch({
		class: () => s.ink.swatch
	})), DropdownMenuContent({
		align: "start"
	}, DropdownMenuGroup(DropdownMenuLabel("Ink color"), DropdownMenuRadioGroup({
		value: () => s.ink.label,
		onValueChange: value => {
			const option = INKS.find(item => item.label === value);
			if (option) s.ink = option;
		}
	}, INKS.map(option => /* Base UI keeps a radio menu open by default. */DropdownMenuRadioItem({
		value: option.label,
		closeOnClick: true
	}, Swatch({
		class: option.swatch
	}), option.label)))))), DropdownMenu(menuTrigger({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": () => `Line weight, ${s.weight.label}`,
		disabled: locked
	}, Stroke({
		width: () => s.weight.sample
	})), DropdownMenuContent({
		align: "start"
	}, DropdownMenuGroup(DropdownMenuLabel("Line weight"), DropdownMenuRadioGroup({
		value: () => s.weight.label,
		onValueChange: value => {
			const option = WEIGHTS.find(item => item.label === value);
			if (option) s.weight = option;
		}
	}, WEIGHTS.map(option => DropdownMenuRadioItem({
		value: option.label,
		closeOnClick: true
	}, Stroke({
		width: option.sample
	}), option.label)))))), Separator({
		orientation: "vertical",
		class: "mx-1 my-auto h-4"
	}), SignaturePadUndo({
		variant: "ghost"
	}), SignaturePadRedo({
		variant: "ghost"
	}), Button({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Replay signature",
		disabled: () => s.strokes.length === 0 || locked(),
		onclick: playBack
	}, lucideIcon("play", Play, {
		"aria-hidden": "true"
	})), SignaturePadClear({
		variant: "ghost"
	}), DropdownMenu(menuTrigger({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Download signature",
		class: "ms-auto",
		disabled: () => s.strokes.length === 0 || s.replay !== null
	}, lucideIcon("download", Download, {
		"aria-hidden": "true"
	})), DropdownMenuContent({
		align: "end"
	}, DropdownMenuGroup(DropdownMenuLabel("Download as"), DOWNLOADS.map(option => DropdownMenuItem({
		onclick: () => save(option.format)
	}, DownloadMenuIcon({
		format: option.format
	}), option.label)))))))), CardFooter(() => s.signedAt ? focusOnMount(el("p", {
		tabindex: -1,
		role: "status",
		class: "text-muted-foreground ms-auto flex items-center gap-1.5 text-sm outline-none"
	}, lucideIcon("circle-check", CircleCheck, {
		"aria-hidden": "true",
		class: "text-success size-4"
	}), "Signed ", () => s.signedAt)) : Button({
		class: "ms-auto",
		disabled: () => s.strokes.length === 0 || s.replay !== null,
		onclick: () => s.signedAt = new Intl.DateTimeFormat("en-US", {
			dateStyle: "medium",
			timeStyle: "short"
		}).format(new Date())
	}, "Sign statement")));
}
