/**
 * @block contact-01
 * @title Contact form with channels
 * @description A validated contact form (name, email, topic, message) beside a list of other ways to reach the team; confirms on submit.
 * @categories contact, form, marketing
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Field, FieldError, FieldGroup, FieldLabel, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from "@nemanjan00/qrp-shadcdn";
import { Mail, MessageSquare, Phone, CircleCheck } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Mail, MessageSquare, Phone, CircleCheck });
const CHANNELS = [
	{ icon: I.Mail, title: "Email", detail: "hello@example.com" },
	{ icon: I.Phone, title: "Phone", detail: "+1 (555) 010-0199, weekdays 9–5" },
	{ icon: I.MessageSquare, title: "Community", detail: "Ask in the forum, answers within hours" }
];

export default function Contact01() {
	const s = state({ name: "", email: "", topic: "sales", message: "", tried: false, sent: false });
	const errors = () => ({
		name: s.name.trim() ? "" : "Tell us your name.",
		email: /.+@.+\..+/.test(s.email) ? "" : "Enter a valid email.",
		message: s.message.trim().length >= 10 ? "" : "A few more words, please."
	});
	const show = (key) => () => (s.tried ? errors()[key] : "");
	const submit = (event) => {
		event.preventDefault();
		s.tried = true;
		s.sent = Object.values(errors()).every((message) => !message);
	};
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 lg:grid-cols-[2fr_3fr]" },
		el("div", { class: "flex flex-col gap-6" },
			el("div", { class: "flex flex-col gap-2" },
				el("h2", { class: "text-3xl font-semibold tracking-tight" }, "Get in touch"),
				el("p", { class: "text-muted-foreground" }, "Questions about plans, a bug, or an idea? We read everything.")),
			el("ul", { class: "flex flex-col gap-4" }, CHANNELS.map((channel) => el("li", { class: "flex gap-3" },
				el("span", { class: "flex size-9 shrink-0 items-center justify-center rounded-md border" }, channel.icon({ class: "size-4" })),
				el("span", { class: "flex flex-col" },
					el("span", { class: "text-sm font-medium" }, channel.title),
					el("span", { class: "text-sm text-muted-foreground" }, channel.detail)))))),
		Card(CardContent(when(() => s.sent,
			() => el("div", { class: "flex flex-col items-center gap-3 py-10 text-center" },
				I.CircleCheck({ class: "size-10 text-primary" }),
				el("h3", { class: "text-lg font-semibold" }, "Message sent"),
				el("p", { class: "text-sm text-muted-foreground" }, () => `We will reply to ${s.email} soon.`)),
			() => el("form", { onsubmit: submit, novalidate: true },
				FieldGroup(
					el("div", { class: "grid gap-4 sm:grid-cols-2" },
						Field({ "data-invalid": () => Boolean(show("name")()) },
							FieldLabel({ for: "contact-01-name" }, "Name"),
							Input({ id: "contact-01-name", bind: [s, "name"], "aria-invalid": () => Boolean(show("name")()) }),
							FieldError(show("name"))),
						Field({ "data-invalid": () => Boolean(show("email")()) },
							FieldLabel({ for: "contact-01-email" }, "Email"),
							Input({ id: "contact-01-email", type: "email", bind: [s, "email"], "aria-invalid": () => Boolean(show("email")()) }),
							FieldError(show("email")))),
					Field(
						FieldLabel({ for: "contact-01-topic" }, "Topic"),
						Select({ value: [s, "topic"] },
							SelectTrigger({ id: "contact-01-topic", class: "w-full" }, SelectValue()),
							SelectContent(
								SelectItem({ value: "sales" }, "Sales"),
								SelectItem({ value: "support" }, "Support"),
								SelectItem({ value: "press" }, "Press")))),
					Field({ "data-invalid": () => Boolean(show("message")()) },
						FieldLabel({ for: "contact-01-message" }, "Message"),
						Textarea({ id: "contact-01-message", rows: 5, bind: [s, "message"], "aria-invalid": () => Boolean(show("message")()) }),
						FieldError(show("message"))),
					Button({ type: "submit", class: "w-full sm:w-fit" }, "Send message")))))));
}
