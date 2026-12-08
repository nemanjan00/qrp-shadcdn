// Ported from ReUI's c-signature-pad-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { uid, Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadGuide, SignaturePadPlaceholder, SignaturePadUndo } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
export default function Pattern() {
	const id = uid("delivery");
	/* React focuses the status line through a ref once it mounts. */
	const focusOnMount = (node) => {
		queueMicrotask(() => node.focus());
		return node;
	};
	const s = state({
		recipient: "",
		strokes: [],
		confirmed: false
	});
	return Card({
		class: "mx-auto w-full max-w-sm"
	}, CardHeader(CardTitle("Proof of delivery"), CardDescription(el("span", {
		class: "flex items-center gap-2"
	}, "Order #48213", el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), "3 parcels")), when(() => s.confirmed, () => CardAction(Badge({
		variant: "success-light"
	}, "Delivered")))), CardContent(el("div", {
		class: "flex flex-col gap-4"
	}, Field(FieldLabel({
		for: `${id}-recipient`
	}, "Received by"), Input({
		id: `${id}-recipient`,
		value: () => s.recipient,
		disabled: () => s.confirmed,
		oninput: event => s.recipient = event.target.value,
		placeholder: "Recipient name",
		autocomplete: "off"
	})), Field(FieldLabel({
		id: `${id}-signature`
	}, "Recipient signature"), SignaturePad({
		value: () => s.strokes,
		onValueChange: value => {
			s.strokes = value;
		},
		readOnly: () => s.confirmed
	}, SignaturePadArea({
		"aria-labelledby": `${id}-signature`,
		class: "h-44"
	}, SignaturePadGuide(), SignaturePadPlaceholder("Hand the device to the recipient"), when(() => !s.confirmed, () => SignaturePadControls({
		position: "top-end"
	}, SignaturePadUndo({
		variant: "ghost"
	}), SignaturePadClear({
		variant: "ghost"
	})))))))), CardFooter(() => s.confirmed ? focusOnMount(el("p", {
		tabindex: -1,
		role: "status",
		class: "w-full text-center text-sm font-medium outline-none"
	}, "Delivered to ", () => s.recipient.trim())) : Button({
		size: "lg",
		class: "w-full",
		disabled: () => !s.recipient.trim() || s.strokes.length === 0,
		onclick: () => s.confirmed = true
	}, "Confirm delivery")));
}
