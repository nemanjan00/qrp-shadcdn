// Ported from ReUI's c-button-60 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { RiFacebookFill, RiGithubFill, RiGoogleFill, RiTwitterXFill } from "../lib/remixicon.js";
export default function Pattern() {
	return el("div", {
		class: "flex flex-wrap gap-2"
	}, Button({
		"aria-label": "Login with Google",
		class: "flex-1",
		size: "icon",
		variant: "outline"
	}, RiGoogleFill({
		"aria-hidden": "true",
		class: "dark:text-primary text-[#DB4437]",
		size: 16
	})), Button({
		"aria-label": "Login with Facebook",
		class: "flex-1",
		size: "icon",
		variant: "outline"
	}, RiFacebookFill({
		"aria-hidden": "true",
		class: "dark:text-primary text-[#1877f2]",
		size: 16
	})), Button({
		"aria-label": "Login with X",
		class: "flex-1",
		size: "icon",
		variant: "outline"
	}, RiTwitterXFill({
		"aria-hidden": "true",
		class: "dark:text-primary text-[#14171a]",
		size: 16
	})), Button({
		"aria-label": "Login with GitHub",
		class: "flex-1",
		size: "icon",
		variant: "outline"
	}, RiGithubFill({
		"aria-hidden": "true",
		class: "dark:text-primary text-black",
		size: 16
	})));
}
