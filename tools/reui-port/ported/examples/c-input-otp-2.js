// Ported from ReUI's c-input-otp-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldLabel, InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Field(FieldLabel({
		for: "digits-only"
	}, "Digits Only"), InputOTP({
		id: "digits-only",
		maxlength: 6,
		pattern: REGEXP_ONLY_DIGITS
	}, InputOTPGroup(InputOTPSlot({
		index: 0
	}), InputOTPSlot({
		index: 1
	}), InputOTPSlot({
		index: 2
	}), InputOTPSlot({
		index: 3
	}), InputOTPSlot({
		index: 4
	}), InputOTPSlot({
		index: 5
	})))));
}
