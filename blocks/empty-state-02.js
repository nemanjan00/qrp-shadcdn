/**
 * @block empty-state-02
 * @title No search results
 * @description A search box over a list that falls back to an empty state with the query echoed, suggestions to broaden it and a clear-search action.
 * @categories empty-state, search
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Input } from "@nemanjan00/qrp-shadcdn";
import { SearchX } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ SearchX });
const DOCS = ["Getting started", "Billing and invoices", "Single sign-on", "Webhooks", "Exporting data", "Roles and permissions"];

export default function EmptyState02() {
	const s = state({ query: "webhook retries" });
	const hits = () => DOCS.filter((doc) => doc.toLowerCase().includes(s.query.trim().toLowerCase()));
	return el("section", { class: "mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-12" },
		Input({ type: "search", placeholder: "Search the docs", "aria-label": "Search the docs", bind: [s, "query"] }),
		when(() => hits().length > 0,
			() => el("ul", { class: "flex flex-col divide-y rounded-lg border" }, list(hits, (doc) => doc, (doc) => el("li", {}, el("a", { href: "#", class: "block px-4 py-3 text-sm hover:bg-muted" }, doc)))),
			() => Empty({ class: "border" },
				EmptyHeader(EmptyMedia({ variant: "icon" }, I.SearchX()), EmptyTitle("No results"), EmptyDescription(() => `Nothing matches “${s.query}”. Try fewer words or a broader term.`)),
				EmptyContent(Button({ variant: "outline", onclick: () => {
					s.query = "";
				} }, "Clear search")))));
}
