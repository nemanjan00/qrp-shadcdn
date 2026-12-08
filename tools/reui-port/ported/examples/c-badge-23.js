// Ported from ReUI's c-badge-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// ReUI's `render={<a href="#" />}` is qrp-shadcdn's `as` + the anchor's props.
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
export default function Pattern() {
	return Badge({
		variant: "outline",
		as: "a",
		href: "#"
	}, "Badge");
}
