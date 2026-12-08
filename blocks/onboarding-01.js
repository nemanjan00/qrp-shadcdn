/**
 * @block onboarding-01
 * @title Getting-started checklist
 * @description A dismissible onboarding card with progress, a checklist of setup tasks that can be completed or skipped, and a celebration when all are done.
 * @categories onboarding, dashboard
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Progress } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck, Circle, X, PartyPopper } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ CircleCheck, Circle, X, PartyPopper });
const TASKS = [
	{ id: "profile", title: "Complete your profile", hint: "Add a photo and a short bio." },
	{ id: "data", title: "Connect a data source", hint: "Postgres, BigQuery or a CSV upload." },
	{ id: "invite", title: "Invite a teammate", hint: "Dashboards are better shared." },
	{ id: "share", title: "Share your first dashboard", hint: "Send a link or embed it." }
];

export default function Onboarding01() {
	const s = state({ done: ["profile"], hidden: false });
	const percent = () => Math.round((s.done.length / TASKS.length) * 100);
	return el("div", { class: "flex justify-center px-4 py-8" }, when(() => !s.hidden, () => Card({ class: "w-full max-w-lg" },
		CardHeader({ class: "flex flex-row items-start justify-between gap-4" },
			el("div", { class: "flex flex-col gap-1.5" }, CardTitle("Get set up"), CardDescription(() => `${s.done.length} of ${TASKS.length} done`)),
			Button({ variant: "ghost", size: "icon-sm", "aria-label": "Dismiss", onclick: () => {
				s.hidden = true;
			} }, I.X())),
		CardContent({ class: "flex flex-col gap-4" },
			Progress({ value: percent, "aria-label": "Setup progress" }),
			when(() => s.done.length === TASKS.length,
				() => el("div", { class: "flex items-center gap-3 rounded-lg bg-muted p-4 text-sm" }, I.PartyPopper({ class: "size-5" }), "All set — you're ready to go."),
				() => el("ul", { class: "flex flex-col gap-1" }, list(() => TASKS, (task) => task.id, (task) => el("li", {},
					el("button", {
						type: "button",
						class: "flex w-full items-start gap-3 rounded-md p-2 text-left hover:bg-muted",
						"aria-pressed": () => String(s.done.includes(task.id)),
						onclick: () => {
							s.done = s.done.includes(task.id) ? s.done.filter((id) => id !== task.id) : s.done.concat([task.id]);
						}
					},
					() => (s.done.includes(task.id) ? I.CircleCheck({ class: "mt-0.5 size-5 text-primary" }) : I.Circle({ class: "mt-0.5 size-5 text-muted-foreground" })),
					el("span", { class: "flex flex-col" },
						el("span", { class: () => `text-sm font-medium ${s.done.includes(task.id) ? "text-muted-foreground line-through" : ""}` }, task.title),
						el("span", { class: "text-xs text-muted-foreground" }, task.hint)))))))))));
}
