// Ported from ReUI's c-button-59 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { RiFacebookFill, RiGithubFill, RiGoogleFill, RiTwitterXFill } from "../lib/remixicon.js";
export default function Pattern() {
	return el("div", {
		class: "flex flex-col gap-2"
	}, Button({
		variant: "outline"
	}, RiGoogleFill({
		"data-icon": "inline-start",
		"aria-hidden": "true",
		class: "text-[#DB4437] dark:text-white/60",
		size: 16
	}), el("span", {
		class: "text-muted-foreground"
	}, "Login with"), " Google"), Button({
		variant: "outline"
	}, RiTwitterXFill({
		"data-icon": "inline-start",
		"aria-hidden": "true",
		class: "text-[#14171a] dark:text-white/60",
		size: 16
	}), el("span", {
		class: "text-muted-foreground"
	}, "Login with"), " X"), Button({
		variant: "outline"
	}, RiFacebookFill({
		"data-icon": "inline-start",
		"aria-hidden": "true",
		class: "text-[#1877f2] dark:text-white/60",
		size: 16
	}), el("span", {
		class: "text-muted-foreground"
	}, "Login with"), " Facebook"), Button({
		variant: "outline"
	}, RiGithubFill({
		"data-icon": "inline-start",
		"aria-hidden": "true",
		class: "text-[#333333] dark:text-white/60",
		size: 16
	}), el("span", {
		class: "text-muted-foreground"
	}, "Login with"), " GitHub"));
}
