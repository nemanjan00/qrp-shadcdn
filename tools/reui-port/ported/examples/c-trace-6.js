// Ported from ReUI's c-trace-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, el, state } from "@nemanjan00/qrp";
import { Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ArrowUpRight, Globe, Search } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const QUERIES = [{
	query: "localStorage session token xss risk",
	results: 8
}, {
	query: "httponly cookie spa refresh token",
	results: 6
}];
const SOURCES = [{
	id: 1,
	title: "Session management cheat sheet",
	domain: "owasp.org",
	href: "#"
}, {
	id: 2,
	title: "Window: localStorage property",
	domain: "developer.mozilla.org",
	href: "#"
}, {
	id: 3,
	title: "Set-Cookie header",
	domain: "developer.mozilla.org",
	href: "#"
}, {
	id: 4,
	title: "OAuth 2.0 for browser-based apps",
	domain: "datatracker.ietf.org",
	href: "#"
}];

// A citation opens the sources and moves focus to the row it cites.
export default function Pattern() {
	const s = state({
		sourcesOpen: false,
		cited: null
	});
	const links = new Map();

	// The panel mounts its rows only once it is open, so focus waits a frame.
	function showSource(id) {
		batch(() => {
			s.sourcesOpen = true;
			s.cited = id;
		});
		window.requestAnimationFrame(() => links.get(id)?.focus());
	}
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceCollapsible(TraceCollapsibleTrigger(TraceLine(TraceIcon(lucideIcon("search", Search, {})), TraceTitle("Searched the web ", QUERIES.length, " times"))), TraceCollapsibleContent(Trace(QUERIES.map(item => TraceLine(TraceTitle(item.query), TraceDescription(item.results, " results")))))), TraceCollapsible({
		open: [s, "sourcesOpen"]
	}, TraceCollapsibleTrigger(TraceLine(TraceIcon(lucideIcon("globe", Globe, {})), TraceTitle("Read ", SOURCES.length, " sources"))), TraceCollapsibleContent(Trace(SOURCES.map(source => {
		const link = el("a", {
			href: source.href,
			target: "_blank",
			rel: "noreferrer",
			onblur: () => {
				s.cited = null;
			}
		}, TraceLine(TraceTitle(el("span", {
			class: () => cn(s.cited === source.id && "text-foreground")
		}, source.id, ". ", source.title), el("span", {
			class: "sr-only"
		}, " (opens in a new tab)")), TraceDescription(source.domain), TraceIcon(lucideIcon("arrow-up-right", ArrowUpRight, {}))));
		links.set(source.id, link);
		return link;
	}))))), el("p", {
		class: "leading-relaxed text-pretty"
	}, "No. Any XSS bug can read it", Cite({
		id: 1,
		onSelect: showSource
	}), Cite({
		id: 2,
		onSelect: showSource
	}), ". Use an HttpOnly cookie", Cite({
		id: 3,
		onSelect: showSource
	}), " and keep access tokens in memory", Cite({
		id: 4,
		onSelect: showSource
	}), "."));
}
function Cite({
	id,
	onSelect
}) {
	const source = SOURCES.find(item => item.id === id);
	return Badge({
		as: "button",
		type: "button",
		variant: "secondary",
		radius: "full",
		"aria-label": `Source ${id}: ${source?.title}`,
		onclick: () => onSelect(id),
		class: "ms-1 cursor-pointer align-middle"
	}, id);
}
