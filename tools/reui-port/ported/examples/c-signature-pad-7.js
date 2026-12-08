// Ported from ReUI's c-signature-pad-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { uid, Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadGuide, SignaturePadPlaceholder } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
export default function Pattern() {
	const id = uid("agreement");
	/* React focuses the status line through a ref once it mounts. */
	const focusOnMount = (node) => {
		queueMicrotask(() => node.focus());
		return node;
	};

	const s = state({
		strokes: [],
		agreed: false,
		signedAt: null
	});
	const pad = { api: null };
	return Card({
		class: "mx-auto w-full max-w-md"
	}, CardHeader(CardTitle("Service agreement"), CardDescription("Northwind Studio, 12-month retainer"), CardAction(el("div", {
		class: "flex items-center gap-2"
	}, when(() => s.signedAt, () => Button({
		variant: "ghost",
		size: "xs",
		onclick: () => {
			s.signedAt = null;
			s.strokes = [];
			s.agreed = false;
			requestAnimationFrame(() => pad.api?.focus());
		}
	}, "Start over")), Badge({
		variant: () => s.signedAt ? "success-light" : "warning-light"
	}, () => s.signedAt ? "Signed" : "Awaiting signature")))), CardContent(el("div", {
		class: "flex flex-col gap-4"
	}, el("p", {
		class: "text-muted-foreground text-sm"
	}, "By signing you accept the scope, the payment schedule and the 30-day notice period in sections 2 to 5."), SignaturePad({
		setApi: api => {
			pad.api = api;
		},
		value: () => s.strokes,
		onValueChange: value => {
			s.strokes = value;
		},
		readOnly: () => s.signedAt !== null
	}, SignaturePadArea({
		"aria-label": "Client signature",
		class: "h-36"
	}, SignaturePadGuide(), SignaturePadPlaceholder(), when(() => s.signedAt === null, () => SignaturePadControls({
		position: "top-end"
	}, SignaturePadClear({
		variant: "ghost"
	})))), el("div", {
		class: "text-muted-foreground flex justify-between text-xs"
	}, el("span", {}, "Maya Chen, Client"), el("span", {}, () => s.signedAt ?? "Dated on signing"))), Field({
		orientation: "horizontal"
	}, Checkbox({
		id: `${id}-agree`,
		checked: () => s.agreed,
		disabled: () => s.signedAt !== null,
		onCheckedChange: checked => s.agreed = checked === true
	}), FieldLabel({
		for: `${id}-agree`
	}, "I have read and agree to the agreement")))), CardFooter(() => s.signedAt ? focusOnMount(el("p", {
		tabindex: -1,
		role: "status",
		class: "w-full text-center text-sm font-medium outline-none"
	}, "Agreement signed")) : Button({
		class: "w-full",
		disabled: () => !s.agreed || s.strokes.length === 0,
		onclick: () => s.signedAt = new Intl.DateTimeFormat("en-US", {
			dateStyle: "medium"
		}).format(new Date())
	}, "Sign agreement")));
}
