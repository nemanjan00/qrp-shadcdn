// Ported from ReUI's c-input-otp-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldDescription, FieldLabel, InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, REGEXP_ONLY_DIGITS_AND_CHARS } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Field(FieldLabel({
		for: "alphanumeric"
	}, "Alphanumeric OTP"), FieldDescription("Accepts both letters and numbers."), InputOTP({
		id: "alphanumeric",
		maxlength: 6,
		pattern: REGEXP_ONLY_DIGITS_AND_CHARS
	}, InputOTPGroup(InputOTPSlot({
		index: 0
	}), InputOTPSlot({
		index: 1
	}), InputOTPSlot({
		index: 2
	})), InputOTPSeparator(), InputOTPGroup(InputOTPSlot({
		index: 3
	}), InputOTPSlot({
		index: 4
	}), InputOTPSlot({
		index: 5
	})))));
}
