// Ported from ReUI's c-input-group-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, toast } from "@nemanjan00/qrp-shadcdn";
import { Copy as LucideCopy } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		class: "w-full max-w-xs"
	}, InputGroup(InputGroupInput({
		value: "https://reui.com/share",
		readonly: true
	}), InputGroupAddon({
		align: "inline-end"
	}, InputGroupButton({
		variant: "ghost",
		size: "icon-xs",
		onclick: () => toast.success("Copied to clipboard")
	}, lucideIcon("copy", LucideCopy, {
		class: "size-4"
	})))));
}
