// Ported from ReUI's c-signature-pad-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadPlaceholder } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
import { CircleCheck, CircleDashed } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const CLAUSES = [{
	id: "scope",
	number: 2,
	title: "Scope of work",
	description: "Design and build of the marketing site, 6 templates."
}, {
	id: "payment",
	number: 3,
	title: "Payment terms",
	description: "Invoiced monthly in arrears, due within 30 days."
}, {
	id: "ownership",
	number: 4,
	title: "Ownership",
	description: "Source files transfer to the client on final payment."
}, {
	id: "termination",
	number: 5,
	title: "Termination",
	description: "Either party, with 30 days written notice."
}];
export default function Pattern() {
	const s = state({
		initialed: {},
		submitted: false
	});
	/* React focuses the status line through a ref once it mounts. */
	const focusOnMount = (node) => {
		queueMicrotask(() => node.focus());
		return node;
	};
	const count = () => CLAUSES.filter(clause => s.initialed[clause.id]).length;
	const complete = () => count() === CLAUSES.length;
	return el("div", {
		class: "mx-auto flex w-full max-w-lg flex-col gap-3"
	}, el("div", {
		class: "flex items-start justify-between gap-4"
	}, el("div", {
		class: "flex flex-col gap-0.5"
	}, el("p", {
		class: "text-sm font-medium"
	}, "Initial each clause"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "Your initials confirm you have read the section.")), Badge({
		variant: () => complete() ? "success-light" : "secondary"
	}, count, " of ", CLAUSES.length, " initialed")), ItemGroup(CLAUSES.map(clause => {
		const done = () => s.initialed[clause.id] === true;
		return Item({
			variant: "outline",
			size: "sm"
		}, ItemMedia({
			variant: "icon",
			"aria-hidden": "true"
		}, () => done() ? lucideIcon("circle-check", CircleCheck, {
			class: "text-success"
		}) : lucideIcon("circle-dashed", CircleDashed, {
			class: "text-muted-foreground"
		})), ItemContent(ItemTitle(clause.number, ". ", clause.title, () => done() && el("span", {
			class: "sr-only"
		}, ", initialed")), ItemDescription(clause.description)), ItemActions(SignaturePad({
			minWidth: 0.6,
			maxWidth: 2.4,
			readOnly: () => s.submitted,
			class: "w-28",
			onValueChange: strokes => {
				s.initialed = {
					...s.initialed,
					[clause.id]: strokes.length > 0
				};
			}
		}, SignaturePadArea({
			variant: "muted",
			"aria-label": `Initials for ${clause.title}`,
			class: "h-14"
		}, SignaturePadPlaceholder("Initials"), () => done() && !s.submitted && SignaturePadControls({
			class: "end-1 top-1"
		}, SignaturePadClear({
			variant: "ghost",
			size: "icon-xs"
		}))))));
	})), () => s.submitted ? focusOnMount(el("p", {
		tabindex: -1,
		role: "status",
		class: "self-end text-sm font-medium outline-none"
	}, "Initials submitted")) : Button({
		disabled: () => !complete(),
		onclick: () => s.submitted = true,
		class: "self-end"
	}, "Submit initials"));
}
