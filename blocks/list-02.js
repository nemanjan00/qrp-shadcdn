/**
 * @block list-02
 * @title Activity feed
 * @description A grouped activity feed (Today, Yesterday) of events with actor avatars, action text, a target link and relative time, plus a load-more button.
 * @categories list, activity, timeline
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Button } from "@nemanjan00/qrp-shadcdn";

const GROUPS = [
	{ label: "Today", events: [
		{ who: "Nora Lee", initials: "NL", action: "merged", target: "Fix pagination on invoices", time: "12 min ago" },
		{ who: "Sam Ortiz", initials: "SO", action: "commented on", target: "Q1 roadmap", time: "1 h ago" }
	] },
	{ label: "Yesterday", events: [
		{ who: "Ivy Chen", initials: "IC", action: "created", target: "Billing export v2", time: "17:40" },
		{ who: "Nora Lee", initials: "NL", action: "closed", target: "Dark mode flicker", time: "11:05" }
	] }
];
const OLDER = { label: "Earlier", events: [{ who: "Sam Ortiz", initials: "SO", action: "invited", target: "3 teammates", time: "Jan 12" }] };

const group = (entry) => el("div", { class: "flex flex-col gap-3" },
	el("h3", { class: "text-xs font-medium text-muted-foreground uppercase" }, entry.label),
	el("ul", { class: "flex flex-col gap-4" }, entry.events.map((event) => el("li", { class: "flex items-start gap-3" },
		Avatar({ size: "sm" }, AvatarFallback(event.initials)),
		el("p", { class: "flex-1 text-sm" }, el("span", { class: "font-medium" }, event.who), ` ${event.action} `, el("a", { href: "#", class: "font-medium underline-offset-4 hover:underline" }, event.target)),
		el("time", { class: "shrink-0 text-xs text-muted-foreground" }, event.time)))));

export default function List02() {
	const s = state({ more: false });
	return el("section", { class: "mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-8" },
		el("h2", { class: "text-lg font-semibold" }, "Activity"),
		GROUPS.map(group),
		() => (s.more ? group(OLDER) : Button({ variant: "outline", class: "w-full", onclick: () => {
			s.more = true;
		} }, "Load earlier activity")));
}
