// Ported from ReUI's c-input-otp-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: "123456"
	});
	return el("div", {
		class: "flex items-center justify-center"
	}, Field(FieldLabel({
		for: "multi-separator"
	}, "Multi-Separator"), InputOTP({
		id: "multi-separator",
		maxlength: 6,
		value: [s, "value"]
	}, InputOTPGroup(InputOTPSlot({
		index: 0
	}), InputOTPSlot({
		index: 1
	})), InputOTPSeparator(), InputOTPGroup(InputOTPSlot({
		index: 2
	}), InputOTPSlot({
		index: 3
	})), InputOTPSeparator(), InputOTPGroup(InputOTPSlot({
		index: 4
	}), InputOTPSlot({
		index: 5
	})))));
}
