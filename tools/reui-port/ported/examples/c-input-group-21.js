// Ported from ReUI's c-input-group-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, toast } from "@nemanjan00/qrp-shadcdn";
import { Copy as LucideCopy, Star as LucideStar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, InputGroup(InputGroupInput({
		placeholder: "Component name..."
	}), InputGroupAddon({
		align: "inline-end"
	}, lucideIcon("star", LucideStar, {
		class: "text-muted-foreground size-4"
	}), InputGroupButton({
		size: "icon-xs",
		variant: "ghost",
		onclick: () => toast.success("Copied to clipboard")
	}, lucideIcon("copy", LucideCopy, {
		class: "size-4"
	})))));
}
