/**
 * @block faq-02
 * @title Searchable FAQ grid
 * @description A help-center style FAQ with a live search field filtering question cards grouped by topic tabs.
 * @categories faq, support
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Card, CardContent, CardHeader, CardTitle, Empty, EmptyDescription, EmptyHeader, EmptyTitle, Input, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Search } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Search });
const ENTRIES = [
	{ topic: "billing", q: "When am I charged?", a: "On the first day of each billing period, for the seats active on that day." },
	{ topic: "billing", q: "Can I pay by invoice?", a: "Annual plans can be paid by bank transfer against an invoice." },
	{ topic: "account", q: "How do I rename my workspace?", a: "Open Settings, then General, and edit the name. Links keep working." },
	{ topic: "account", q: "Can I transfer ownership?", a: "Owners can promote another admin to owner from the Members page." },
	{ topic: "security", q: "Do you support single sign-on?", a: "SAML and OIDC are available on the Business plan." },
	{ topic: "security", q: "Where is my data stored?", a: "In the region you chose at signup; it never leaves that region." }
];

export default function Faq02() {
	const s = state({ query: "", topic: "all" });
	const visible = () => ENTRIES.filter((entry) => (s.topic === "all" || entry.topic === s.topic) &&
		`${entry.q} ${entry.a}`.toLowerCase().includes(s.query.trim().toLowerCase()));
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-16" },
		el("div", { class: "flex flex-col gap-2 text-center" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "How can we help?"),
			el("p", { class: "text-muted-foreground" }, "Search the answers people ask us most.")),
		el("div", { class: "relative mx-auto w-full max-w-md" },
			I.Search({ class: "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" }),
			Input({ type: "search", placeholder: "Search questions", "aria-label": "Search questions", bind: [s, "query"], class: "pl-9" })),
		Tabs({ value: [s, "topic"], class: "items-center" },
			TabsList({ class: "flex-wrap" },
				["all", "billing", "account", "security"].map((topic) => TabsTrigger({ value: topic, class: "capitalize" }, topic)))),
		when(() => visible().length > 0,
			() => el("div", { class: "grid gap-4 sm:grid-cols-2" },
				list(visible, (entry) => entry.q, (entry) => Card({ class: "gap-3" },
					CardHeader(CardTitle({ class: "text-base" }, entry.q)),
					CardContent({ class: "text-sm text-muted-foreground" }, entry.a)))),
			() => Empty(EmptyHeader(EmptyTitle("No matching answers"), EmptyDescription("Try another word, or ask us directly.")))));
}
