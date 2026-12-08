// Auth flow: sign in, sign up, password reset and email verification as
// hash routes (#/sign-in, #/sign-up, #/forgot, #/verify), then a first-run
// welcome. Replace the `submit` handlers with calls to your auth backend.
import { el, mount, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, Input, InputOTP, InputOTPGroup, InputOTPSlot, Toaster } from "@nemanjan00/qrp-shadcdn";
import { Hexagon } from "lucide";
import { icons } from "@blocks/lib/lucide.js";
import SignUp from "@blocks/form-01.js";
import Welcome from "@blocks/onboarding-02.js";
import "./style.css";

const I = icons({ Hexagon });
const ROUTES = ["sign-in", "sign-up", "forgot", "verify", "welcome"];
const routeOf = () => {
	const route = location.hash.replace(/^#\//, "");
	return ROUTES.includes(route) ? route : "sign-in";
};
const go = (route) => () => {
	location.hash = `#/${route}`;
};
const link = (route, text) => el("a", { href: `#/${route}`, class: "font-medium underline-offset-4 hover:underline" }, text);

const SignIn = () => {
	const s = state({ email: "", password: "", error: "" });
	const submit = (event) => {
		event.preventDefault();
		// Call your backend here; on success send the user on.
		s.error = s.email.includes("@") && s.password.length >= 8 ? "" : "Check your email and password.";
		if (!s.error) {
			go("verify")();
		}
	};
	return Card({ class: "w-full max-w-sm" },
		CardHeader(CardTitle("Welcome back"), CardDescription("Sign in to your workspace.")),
		CardContent(el("form", { onsubmit: submit }, FieldGroup(
			Field(FieldLabel({ for: "auth-email" }, "Email"), Input({ id: "auth-email", type: "email", autocomplete: "email", bind: [s, "email"] })),
			Field(el("div", { class: "flex items-center" }, FieldLabel({ for: "auth-password" }, "Password"), el("a", { href: "#/forgot", class: "ml-auto text-sm underline-offset-4 hover:underline" }, "Forgot?")),
				Input({ id: "auth-password", type: "password", autocomplete: "current-password", bind: [s, "password"] })),
			el("p", { class: "min-h-5 text-sm text-destructive", "aria-live": "polite" }, () => s.error),
			Button({ type: "submit", class: "w-full" }, "Sign in")))),
		CardFooter({ class: "justify-center gap-1 text-sm text-muted-foreground" }, "No account?", link("sign-up", "Create one")));
};

const Forgot = () => {
	const s = state({ email: "", sent: false });
	return Card({ class: "w-full max-w-sm" },
		CardHeader(CardTitle("Reset your password"), CardDescription("We'll email you a link.")),
		CardContent(when(() => s.sent,
			() => el("p", { class: "text-sm" }, () => `If ${s.email} has an account, a reset link is on its way.`),
			() => el("form", { onsubmit: (event) => {
				event.preventDefault();
				s.sent = true;
			} }, FieldGroup(
				Field(FieldLabel({ for: "auth-forgot" }, "Email"), Input({ id: "auth-forgot", type: "email", required: true, bind: [s, "email"] })),
				Button({ type: "submit", class: "w-full" }, "Send reset link"))))),
		CardFooter({ class: "justify-center text-sm" }, link("sign-in", "Back to sign in")));
};

const Verify = () => {
	const s = state({ code: "" });
	return Card({ class: "w-full max-w-sm" },
		CardHeader(CardTitle("Check your inbox"), CardDescription("Enter the 6-digit code we sent you.")),
		CardContent({ class: "flex flex-col items-center gap-4" },
			InputOTP({ maxLength: 6, value: [s, "code"], "aria-label": "Verification code" },
				InputOTPGroup(Array.from({ length: 6 }, (_, index) => InputOTPSlot({ index })))),
			Button({ class: "w-full", disabled: () => s.code.length < 6, onclick: go("welcome") }, "Verify")),
		CardFooter({ class: "justify-center gap-1 text-sm text-muted-foreground" }, "Didn't get it?", el("button", { type: "button", class: "font-medium underline-offset-4 hover:underline" }, "Resend")));
};

const VIEWS = { "sign-in": SignIn, "sign-up": () => el("div", { class: "w-full max-w-md [&>div]:p-0" }, SignUp()), forgot: Forgot, verify: Verify, welcome: Welcome };

const App = () => {
	const ui = state({ route: routeOf() });
	window.addEventListener("hashchange", () => {
		ui.route = routeOf();
	});
	return el("div", {}, Toaster(), el("div", { class: "grid min-h-svh bg-background text-foreground lg:grid-cols-2" },
		el("div", { class: "flex flex-col gap-6 p-6 md:p-10" },
			el("a", { href: "#/sign-in", class: "flex items-center gap-2 font-semibold" }, I.Hexagon({ class: "size-5" }), "Acme"),
			el("div", { class: "flex flex-1 items-center justify-center" }, when(() => ui.route, (route) => VIEWS[route]()))),
		el("div", { class: "relative hidden bg-gradient-to-br from-zinc-200 via-zinc-100 to-zinc-300 lg:block dark:from-zinc-900 dark:via-zinc-800 dark:to-zinc-950" },
			el("blockquote", { class: "absolute right-10 bottom-10 left-10 flex flex-col gap-2" },
				el("p", { class: "text-lg" }, "“We replaced four internal tools with one afternoon of blocks.”"),
				el("footer", { class: "text-sm text-muted-foreground" }, "Platform lead, a logistics company")))));
};

mount(document.getElementById("app"), App);
