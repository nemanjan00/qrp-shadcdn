/**
 * @block dialog-01
 * @title Invite teammates dialog
 * @description A dialog to invite people by email: multi-email entry as removable chips, role select, a copyable invite link and send action.
 * @categories dialog, team, form
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Separator } from "@nemanjan00/qrp-shadcdn";
import { UserPlus, X } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ UserPlus, X });

export default function Dialog01() {
	const s = state({ open: false, draft: "", emails: ["nora@example.com"], role: "member", sent: 0 });
	const add = () => {
		const parts = s.draft.split(/[\s,]+/).filter((part) => /.+@.+\..+/.test(part) && !s.emails.includes(part));
		s.emails = s.emails.concat(parts);
		s.draft = "";
	};
	return el("div", { class: "flex items-center gap-3 px-4 py-8" },
		Dialog({ open: [s, "open"] },
			DialogTrigger(Button(I.UserPlus(), "Invite")),
			DialogContent({ class: "sm:max-w-lg" },
				DialogHeader(DialogTitle("Invite teammates"), DialogDescription("They'll get an email with a link to join.")),
				el("div", { class: "flex flex-col gap-3" },
					Label({ for: "dialog-01-emails" }, "Email addresses"),
					el("div", { class: "flex flex-wrap gap-1.5" }, list(() => s.emails, (email) => email, (email) => Badge({ variant: "secondary", class: "gap-1" }, email,
						el("button", { type: "button", "aria-label": `Remove ${email}`, onclick: () => {
							s.emails = s.emails.filter((value) => value !== email);
						} }, I.X({ class: "size-3" }))))),
					el("div", { class: "flex gap-2" },
						Input({ id: "dialog-01-emails", placeholder: "name@company.com, …", bind: [s, "draft"], onkeydown: (event) => {
							if (event.key === "Enter" || event.key === ",") {
								event.preventDefault();
								add();
							}
						} }),
						Select({ value: [s, "role"] },
							SelectTrigger({ class: "w-32", "aria-label": "Role" }, SelectValue()),
							SelectContent(SelectItem({ value: "admin" }, "Admin"), SelectItem({ value: "member" }, "Member"), SelectItem({ value: "viewer" }, "Viewer"))))),
				Separator(),
				el("div", { class: "flex flex-col gap-2" },
					Label({ for: "dialog-01-link" }, "Or share a link"),
					el("div", { class: "flex gap-2" }, Input({ id: "dialog-01-link", readonly: true, value: "https://example.com/join/8f3k2" }), Button({ variant: "outline" }, "Copy"))),
				DialogFooter(
					Button({ variant: "outline", onclick: () => {
						s.open = false;
					} }, "Cancel"),
					Button({ disabled: () => s.emails.length === 0, onclick: () => {
						s.sent += s.emails.length;
						s.emails = [];
						s.open = false;
					} }, () => `Send ${s.emails.length} invite${s.emails.length === 1 ? "" : "s"}`)))),
		el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (s.sent ? `${s.sent} invites sent` : "")));
}
