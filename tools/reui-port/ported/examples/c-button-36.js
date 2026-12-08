// Ported from ReUI's c-button-36 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { RiFacebookFill, RiGithubFill, RiGoogleFill, RiInstagramFill, RiLinkedinFill, RiTwitterXFill } from "../lib/remixicon.js";
export default function Pattern() {
	return el("div", {
		class: "flex flex-wrap items-center gap-2"
	}, Button({
		variant: "outline",
		size: "icon"
	}, RiGoogleFill({
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, RiFacebookFill({
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, RiTwitterXFill({
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, RiGithubFill({
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, RiLinkedinFill({
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, RiInstagramFill({
		"aria-hidden": "true"
	})));
}
