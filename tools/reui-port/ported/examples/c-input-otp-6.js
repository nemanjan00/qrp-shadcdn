// Ported from ReUI's c-input-otp-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldLabel, InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@nemanjan00/qrp-shadcdn";
import { RefreshCw as LucideRefreshCw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Card({
		class: "mx-auto w-full max-w-md"
	}, CardHeader(CardTitle("Verify your login"), CardDescription("Enter the verification code we sent to your email address:", " ", el("span", {
		class: "text-foreground font-medium"
	}, "m@example.com"), ".")), CardContent(el("form", {}, Field(el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "otp-verification"
	}, "Verification code"), Button({
		variant: "outline",
		size: "xs"
	}, lucideIcon("refresh-cw", LucideRefreshCw, {
		"data-icon": "inline-start"
	}), "Resend Code")), InputOTP({
		maxlength: 6,
		id: "otp-verification",
		required: true
	}, InputOTPGroup({
		class: "*:data-[slot=input-otp-slot]:h-9 *:data-[slot=input-otp-slot]:w-11 *:data-[slot=input-otp-slot]:text-xl"
	}, InputOTPSlot({
		index: 0
	}), InputOTPSlot({
		index: 1
	}), InputOTPSlot({
		index: 2
	})), InputOTPSeparator(), InputOTPGroup({
		class: "*:data-[slot=input-otp-slot]:h-9 *:data-[slot=input-otp-slot]:w-11 *:data-[slot=input-otp-slot]:text-xl"
	}, InputOTPSlot({
		index: 3
	}), InputOTPSlot({
		index: 4
	}), InputOTPSlot({
		index: 5
	})))))), CardFooter({
		class: "flex-col gap-2"
	}, Button({
		type: "submit",
		class: "w-full"
	}, "Verify"), el("div", {
		class: "text-muted-foreground"
	}, "Having trouble signing in?", " ", el("a", {
		href: "#",
		class: "text-primary underline-offset-4 transition-colors hover:underline"
	}, "Contact support")))));
}
