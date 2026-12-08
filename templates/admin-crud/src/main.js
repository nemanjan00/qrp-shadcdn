// Admin CRUD: a top bar, a section switcher and the list/edit blocks for
// users, records and tasks. Create, read, update and delete all happen in
// the blocks' own state; wire them to your API where the comments say so.
import { el, mount, state, when } from "@nemanjan00/qrp";
import { Tabs, TabsList, TabsTrigger, Toaster } from "@nemanjan00/qrp-shadcdn";
import Navbar from "@blocks/navbar-02.js";
import Users from "@blocks/solution-users-01.js";
import Invite from "@blocks/dialog-01.js";
import Leads from "@blocks/sheet-01.js";
import Tasks from "@blocks/data-grid-editing-02.js";
import Prices from "@blocks/data-grid-editing-01.js";
import QuickCreate from "@blocks/sheet-02.js";
import Danger from "@blocks/dialog-02.js";
import Roles from "@blocks/solution-users-02.js";
import "./style.css";

const SECTIONS = {
	users: { label: "Users", render: () => [el("div", { class: "flex justify-end px-4" }, Invite()), Users(), Roles()] },
	leads: { label: "Leads", render: () => [Leads()] },
	tasks: { label: "Tasks", render: () => [QuickCreate(), Tasks()] },
	catalogue: { label: "Catalogue", render: () => [Prices()] },
	danger: { label: "Danger zone", render: () => [el("p", { class: "px-4 text-sm text-muted-foreground" }, "Irreversible actions for this workspace."), Danger()] }
};

const App = () => {
	const ui = state({ section: "users" });
	return el("div", { class: "min-h-svh bg-muted/30 text-foreground" },
		Navbar(),
		el("div", { class: "mx-auto flex max-w-6xl flex-col gap-2 py-6" },
			el("div", { class: "flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between" },
				el("h1", { class: "text-2xl font-semibold tracking-tight" }, "Administration"),
				el("div", { class: "overflow-x-auto" }, Tabs({ value: [ui, "section"] },
					TabsList(Object.entries(SECTIONS).map(([id, section]) => TabsTrigger({ value: id }, section.label)))))),
			when(() => ui.section, (section) => el("div", { class: "flex flex-col [&>section]:max-w-none" }, SECTIONS[section].render()))),
		Toaster());
};

mount(document.getElementById("app"), App);
