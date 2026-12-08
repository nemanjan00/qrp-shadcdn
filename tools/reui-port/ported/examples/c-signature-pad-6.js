// Ported from ReUI's c-signature-pad-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { uid, Button, Field, FieldLabel, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadControls, SignaturePadGuide, SignaturePadPlaceholder } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
export default function Pattern() {
	const id = uid("typed");
	const s = state({
		mode: "draw",
		strokes: [],
		typed: "",
		adopted: null
	});
	/* Typing is the keyboard and screen reader route to the same outcome. */
	const ready = () => (s.mode === "draw" ? s.strokes.length > 0 : s.typed.trim().length > 1);
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col gap-4"
	}, Tabs({
		value: () => s.mode,
		onValueChange: value => s.mode = value === "type" ? "type" : "draw"
	}, TabsList(TabsTrigger({
		value: "draw"
	}, "Draw"), TabsTrigger({
		value: "type"
	}, "Type")), TabsContent({
		value: "draw"
	}, SignaturePad({
		value: () => s.strokes,
		onValueChange: next => {
			s.strokes = next;
			s.adopted = null;
		}
	}, SignaturePadArea({
		class: "h-40"
	}, SignaturePadGuide(), SignaturePadPlaceholder(), SignaturePadControls({
		position: "top-end"
	}, SignaturePadClear({
		variant: "ghost"
	}))))), TabsContent({
		value: "type"
	}, el("div", {
		class: "flex flex-col gap-3"
	}, Field(FieldLabel({
		for: `${id}-typed`
	}, "Full name"), Input({
		id: `${id}-typed`,
		value: () => s.typed,
		oninput: event => {
			s.typed = event.target.value;
			s.adopted = null;
		},
		autocomplete: "name",
		placeholder: "Maya Chen"
	})), el("p", {
		"aria-hidden": "true",
		class: "flex h-20 items-center justify-center border-b border-dashed px-4"
	}, () => s.typed.trim() ? el("span", {
		class: "truncate font-serif text-3xl italic"
	}, () => s.typed.trim()) : el("span", {
		class: "text-muted-foreground text-sm"
	}, "Your typed signature appears here"))))), el("div", {
		class: "flex items-center gap-3"
	}, Button({
		disabled: () => !ready(),
		onclick: () => s.adopted = s.mode
	}, "Adopt and sign"), el("div", {
		role: "status"
	}, when(() => s.adopted, () => Badge({
		variant: "success-light"
	}, () => s.adopted === "draw" ? "Drawn" : "Typed", " signature adopted")))));
}
