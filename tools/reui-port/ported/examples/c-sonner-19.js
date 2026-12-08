// Ported from ReUI's c-sonner-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
import { Bookmark as LucideBookmark, Download as LucideDownload, Send as LucideSend } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex flex-wrap items-center justify-center gap-2"
	}, Button({
		size: "sm",
		variant: "outline",
		class: "w-fit",
		onclick: () => toast("Message sent", {
			description: "Your message has been delivered.",
			icon: lucideIcon("send", LucideSend, {
				class: "size-4"
			})
		})
	}, "Send Icon"), Button({
		size: "sm",
		variant: "outline",
		class: "w-fit",
		onclick: () => toast("Download complete", {
			description: "design-assets.zip is ready.",
			icon: lucideIcon("download", LucideDownload, {
				class: "size-4"
			})
		})
	}, "Download Icon"), Button({
		size: "sm",
		variant: "outline",
		class: "w-fit",
		onclick: () => toast("Bookmark added", {
			description: "Saved to your collection.",
			icon: lucideIcon("bookmark", LucideBookmark, {
				class: "size-4"
			})
		})
	}, "Bookmark Icon"));
}
