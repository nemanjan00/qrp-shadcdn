/**
 * @block form-01
 * @title Validated sign-up form
 * @description A registration form using qrp-shadcdn Field parts with inline validation on blur and submit, a password strength meter and a terms checkbox.
 * @categories form, auth
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input, Label, Progress } from "@nemanjan00/qrp-shadcdn";

const strengthOf = (password) => [/.{8,}/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((rule) => rule.test(password)).length;
const LABELS = ["Too short", "Weak", "Fair", "Good", "Strong"];

export default function Form01() {
	const s = state({ name: "", email: "", password: "", terms: false, touched: {}, submitted: false, done: false });
	const errors = () => ({
		name: s.name.trim() ? "" : "Name is required.",
		email: /.+@.+\..+/.test(s.email) ? "" : "Use a valid email address.",
		password: strengthOf(s.password) >= 3 ? "" : "Use 8+ characters with a number and a capital.",
		terms: s.terms ? "" : "Please accept the terms."
	});
	const shown = (key) => () => (s.submitted || s.touched[key] ? errors()[key] : "");
	const touch = (key) => () => {
		s.touched = { ...s.touched, [key]: true };
	};
	const input = (key, label, props = {}) => Field({ "data-invalid": () => Boolean(shown(key)()) },
		FieldLabel({ for: `form-01-${key}` }, label),
		Input({ id: `form-01-${key}`, bind: [s, key], onblur: touch(key), "aria-invalid": () => Boolean(shown(key)()), ...props }),
		FieldError(shown(key)));
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-md" },
			CardHeader(CardTitle("Create your account"), CardDescription("Takes less than a minute.")),
			CardContent(when(() => s.done,
				() => el("p", { class: "text-sm" }, () => `Welcome aboard, ${s.name}! Check ${s.email} to verify.`),
				() => el("form", { novalidate: true, onsubmit: (event) => {
					event.preventDefault();
					s.submitted = true;
					s.done = Object.values(errors()).every((message) => !message);
				} }, FieldGroup(
					input("name", "Full name", { autocomplete: "name" }),
					input("email", "Email", { type: "email", autocomplete: "email" }),
					Field({ "data-invalid": () => Boolean(shown("password")()) },
						FieldLabel({ for: "form-01-password" }, "Password"),
						Input({ id: "form-01-password", type: "password", autocomplete: "new-password", bind: [s, "password"], onblur: touch("password"), "aria-invalid": () => Boolean(shown("password")()) }),
						Progress({ value: () => strengthOf(s.password) * 25, class: "h-1.5", "aria-label": "Password strength" }),
						FieldDescription(() => LABELS[strengthOf(s.password)]),
						FieldError(shown("password"))),
					Field({ orientation: "horizontal", "data-invalid": () => Boolean(shown("terms")()) },
						Checkbox({ id: "form-01-terms", checked: [s, "terms"] }),
						Label({ for: "form-01-terms", class: "font-normal" }, "I agree to the terms and privacy policy")),
					el("div", {}, FieldError(shown("terms"))),
					Button({ type: "submit", class: "w-full" }, "Create account")))))));
}
