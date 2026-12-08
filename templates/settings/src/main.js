// Settings: one page per settings area behind a side nav, composed from
// the settings, profile, billing and team blocks.
import { el, mount, state, when } from "@nemanjan00/qrp";
import { Button, Toaster } from "@nemanjan00/qrp-shadcdn";
import Navbar from "@blocks/navbar-02.js";
import Profile from "@blocks/profile-02.js";
import Workspace from "@blocks/settings-01.js";
import Appearance from "@blocks/settings-02.js";
import Notifications from "@blocks/card-02.js";
import Billing from "@blocks/solution-billing-01.js";
import Limits from "@blocks/ai-usage-02.js";
import Roles from "@blocks/solution-users-02.js";
import Hours from "@blocks/schedule-02.js";
import "./style.css";

const PAGES = {
	profile: ["Profile", () => [Profile()]],
	workspace: ["Workspace", () => [Workspace()]],
	appearance: ["Appearance", () => [Appearance()]],
	notifications: ["Notifications", () => [Notifications(), Hours()]],
	billing: ["Billing", () => [Billing(), Limits()]],
	team: ["Team & roles", () => [Roles()]]
};

const App = () => {
	const ui = state({ page: "profile" });
	return el("div", { class: "min-h-svh bg-background text-foreground" },
		Navbar(),
		el("div", { class: "mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[200px_1fr]" },
			el("aside", { class: "flex min-w-0 flex-col gap-4" },
				el("h1", { class: "text-2xl font-semibold tracking-tight" }, "Settings"),
				el("nav", { class: "flex gap-1 overflow-x-auto md:flex-col", "aria-label": "Settings" }, Object.entries(PAGES).map(([id, [label]]) => Button({
					variant: () => (ui.page === id ? "secondary" : "ghost"),
					class: "shrink-0 justify-start",
					"aria-current": () => (ui.page === id ? "page" : null),
					onclick: () => {
						ui.page = id;
					}
				}, label)))),
			el("main", { class: "min-w-0" }, when(() => ui.page, (page) => el("div", { class: "flex flex-col gap-2 [&>*]:mx-0 [&>*]:max-w-none [&>*]:justify-start [&>*]:px-0 [&>*]:py-0" }, PAGES[page][1]())))),
		Toaster());
};

mount(document.getElementById("app"), App);
