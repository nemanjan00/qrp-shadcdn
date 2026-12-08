// Ported from ReUI's c-input-group-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Field, InputGroup, InputGroupAddon, InputGroupText, InputGroupTextarea } from "@nemanjan00/qrp-shadcdn";
import { Info } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		value: ""
	});
	const maxLength = 140;
	return Field({
		class: "max-w-xs"
	}, InputGroup(InputGroupTextarea({
		placeholder: "Description...",
		value: () => s.value,
		oninput: e => s.value = e.target.value,
		maxlength: maxLength,
		class: "min-h-16 pb-12"
	}), InputGroupAddon({
		align: "block-end"
	}, InputGroupText({
		class: "text-muted-foreground text-xs"
	}, () => s.value.length, "/", maxLength, " characters"), lucideIcon("info", Info, {
		class: "text-muted-foreground ml-auto"
	}))));
}
