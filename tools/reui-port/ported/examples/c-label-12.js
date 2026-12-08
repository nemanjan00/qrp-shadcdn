// Ported from ReUI's c-label-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, Field, FieldDescription, Input, Label } from "@nemanjan00/qrp-shadcdn";
import { Check, Pencil } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		isEditing: false,
		value: "My Awesome Project"
	});

	// React's autoFocus: focus the input once it is mounted.
	const editor = () => {
		const input = Input({
			id: "label-inline-edit",
			value: () => s.value,
			oninput: e => s.value = e.target.value
		});

		queueMicrotask(() => input.focus());

		return input;
	};

	return Field({
		class: "w-full max-w-xs"
	}, Label({
		for: "label-inline-edit",
		class: "gap-2"
	}, "Project Name", Button({
		size: "icon-xs",
		variant: "ghost",
		onclick: () => s.isEditing = !s.isEditing
	}, () => s.isEditing ? lucideIcon("check", Check, {
		class: "size-3.5"
	}) : lucideIcon("pencil", Pencil, {
		class: "size-3.5"
	}))), () => s.isEditing ? editor() : FieldDescription(() => s.value));
}
