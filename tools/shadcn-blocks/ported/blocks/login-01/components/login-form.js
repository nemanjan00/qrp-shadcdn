// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block login-01: login-01/components/login-form.tsx.
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldDescription, FieldGroup, FieldLabel, Input, cn } from "@nemanjan00/qrp-shadcdn";
export function LoginForm({
	className,
	...props
} = {}) {
	return el("div", {
		class: cn("flex flex-col gap-6", className),
		...props
	}, Card(CardHeader(CardTitle("Login to your account"), CardDescription("Enter your email below to login to your account")), CardContent(el("form", {}, FieldGroup(Field(FieldLabel({
		for: "email"
	}, "Email"), Input({
		id: "email",
		type: "email",
		placeholder: "m@example.com",
		required: true
	})), Field(el("div", {
		class: "flex items-center"
	}, FieldLabel({
		for: "password"
	}, "Password"), el("a", {
		href: "#",
		class: "ml-auto inline-block text-sm underline-offset-4 hover:underline"
	}, "Forgot your password?")), Input({
		id: "password",
		type: "password",
		required: true
	})), Field(Button({
		type: "submit"
	}, "Login"), Button({
		variant: "outline",
		type: "button"
	}, "Login with Google"), FieldDescription({
		class: "text-center"
	}, "Don't have an account? ", el("a", {
		href: "#"
	}, "Sign up"))))))));
}
