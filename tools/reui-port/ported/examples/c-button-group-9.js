// Ported from ReUI's c-button-group-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, InputGroup, InputGroupAddon, InputGroupInput, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { AudioLines as LucideAudioLines, Send as LucideSend } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup(ButtonGroup(Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("send", LucideSend, {
		"aria-hidden": "true"
	}))), ButtonGroup(InputGroup(InputGroupInput({
		placeholder: "Send a message..."
	}), TooltipProvider(Tooltip(TooltipTrigger({
		"data-slot": "tooltip-trigger"
	}, InputGroupAddon({
		align: "inline-end"
	}, lucideIcon("audio-lines", LucideAudioLines, {
		"aria-hidden": "true"
	}))), TooltipContent("Voice Mode"))))));
}
