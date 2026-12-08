/**
 * @block settings-01
 * @title Settings page with section nav
 * @description A settings layout with a vertical section nav (horizontal on mobile) and panels for general, security and danger-zone settings.
 * @categories settings, app
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@nemanjan00/qrp-shadcdn";

const SECTIONS = [["general", "General"], ["security", "Security"], ["danger", "Danger zone"]];

export default function Settings01() {
	const s = state({ section: "general", name: "Acme Inc", timezone: "europe-lisbon", twoFactor: true, sessions: false });
	const panels = {
		general: () => Card(
			CardHeader(CardTitle("Workspace"), CardDescription("Name and region defaults.")),
			CardContent(FieldGroup(
				Field(FieldLabel({ for: "settings-01-name" }, "Workspace name"), Input({ id: "settings-01-name", bind: [s, "name"] })),
				Field(FieldLabel({ for: "settings-01-tz" }, "Time zone"), Select({ value: [s, "timezone"] },
					SelectTrigger({ id: "settings-01-tz", class: "w-full" }, SelectValue()),
					SelectContent(SelectItem({ value: "europe-lisbon" }, "Europe/Lisbon"), SelectItem({ value: "america-toronto" }, "America/Toronto"), SelectItem({ value: "asia-singapore" }, "Asia/Singapore")))))),
			CardFooter({ class: "justify-end" }, Button("Save changes"))),
		security: () => Card(
			CardHeader(CardTitle("Security"), CardDescription("Protect access to the workspace.")),
			CardContent({ class: "flex flex-col gap-4" },
				el("div", { class: "flex items-center justify-between gap-4" },
					el("div", {}, Label({ for: "settings-01-2fa" }, "Require two-factor"), el("p", { class: "text-sm text-muted-foreground" }, "Every member must enrol a second factor.")),
					Switch({ id: "settings-01-2fa", checked: [s, "twoFactor"] })),
				el("div", { class: "flex items-center justify-between gap-4" },
					el("div", {}, Label({ for: "settings-01-sessions" }, "Short sessions"), el("p", { class: "text-sm text-muted-foreground" }, "Sign people out after 8 hours idle.")),
					Switch({ id: "settings-01-sessions", checked: [s, "sessions"] })))),
		danger: () => Card({ class: "border-destructive/50" },
			CardHeader(CardTitle("Delete workspace"), CardDescription("Removes all projects and members. This cannot be undone.")),
			CardFooter(Button({ variant: "destructive" }, "Delete workspace")))
	};
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 md:grid-cols-[200px_1fr]" },
		el("nav", { class: "flex gap-1 overflow-x-auto md:flex-col", "aria-label": "Settings sections" }, SECTIONS.map(([id, label]) => Button({
			variant: () => (s.section === id ? "secondary" : "ghost"),
			class: "justify-start",
			"aria-current": () => (s.section === id ? "page" : null),
			onclick: () => {
				s.section = id;
			}
		}, label))),
		when(() => s.section, (section) => panels[section]()));
}
