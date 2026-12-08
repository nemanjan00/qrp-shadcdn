// Gallery of every ported example: pick one on the left, see ReUI's React
// original and the qrp port side by side. The reference app's origin comes
// from `?ref=` (bin/gallery.js sets it); without it only the qrp side shows.
import { el, state, list, when, effect } from "@nemanjan00/qrp";
import { Input, Badge, Button, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

// A look picked with `?style=nova` carries over to the qrp frames.
const lookName = new URLSearchParams(location.search).get("style");
const lookParam = lookName ? `&style=${encodeURIComponent(lookName)}` : "";

const familyOf = (name) => name.replace(/^c-/, "").replace(/-\d+$/, "");
const numberOf = (name) => Number(name.match(/-(\d+)$/)[1]);

const groupByFamily = (names) => {
	const groups = names.reduce((all, name) => {
		const family = familyOf(name);
		return { ...all, [family]: [...(all[family] || []), name] };
	}, {});
	return Object.keys(groups).sort().map((family) => ({
		family,
		names: groups[family].sort((a, b) => numberOf(a) - numberOf(b))
	}));
};

const frame = (title, src) => el("div", { class: "flex min-w-0 flex-1 flex-col" },
	el("div", { class: "flex items-center justify-between border-b px-3 py-1.5 text-xs text-muted-foreground" },
		title,
		el("a", { href: src, target: "_blank", class: "underline-offset-4 hover:underline" }, "open ↗")),
	el("iframe", { src, class: "w-full flex-1 bg-background", title }));

/**
 * @param {string[]} names  every ported example
 * @param {string|null} referenceOrigin  e.g. "http://localhost:5310"
 */
export const gallery = (names, referenceOrigin) => {
	const groups = groupByFamily(names);
	const ui = state({
		query: "",
		selected: decodeURIComponent(location.hash.slice(1)) || names[0] || "",
		view: referenceOrigin ? "both" : "qrp"
	});

	effect(() => {
		history.replaceState(null, "", `${location.pathname}${location.search}#${ui.selected}`);
	});

	const visible = () => {
		const query = ui.query.trim().toLowerCase();
		return groups
			.map((group) => ({ ...group, names: group.names.filter((name) => !query || name.includes(query)) }))
			.filter((group) => group.names.length);
	};

	const sidebar = el("aside", { class: "flex w-72 shrink-0 flex-col border-r" },
		el("div", { class: "border-b p-3" },
			el("div", { class: "mb-2 text-sm font-semibold" }, `ReUI → qrp gallery`),
			el("div", { class: "mb-2 text-xs text-muted-foreground" }, `${names.length} examples, ${groups.length} families`),
			Input({ placeholder: "Filter, e.g. stepper", bind: [ui, "query"] })),
		el("nav", { class: "flex-1 overflow-y-auto p-2" },
			list(visible, (group) => group.family, (group) => el("div", { class: "mb-3" },
				el("div", { class: "flex items-center justify-between px-2 py-1 text-xs font-medium text-muted-foreground" },
					group.family, Badge({ variant: "secondary" }, () => String(group.names.length))),
				el("div", { class: "flex flex-wrap gap-1 px-1" },
					list(() => group.names, (name) => name, (name) => Button({
						size: "sm",
						variant: () => (ui.selected === name ? "default" : "ghost"),
						class: "h-7 px-2 text-xs",
						onclick: () => {
							ui.selected = name;
						}
					}, String(numberOf(name)))))))));

	const header = el("header", { class: "flex items-center justify-between gap-3 border-b px-4 py-2" },
		el("div", { class: "font-mono text-sm" }, () => ui.selected),
		referenceOrigin
			? ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [ui, "view"] },
				ToggleGroupItem({ value: "both" }, "Side by side"),
				ToggleGroupItem({ value: "reference" }, "ReUI (React)"),
				ToggleGroupItem({ value: "qrp" }, "qrp port"))
			: el("div", { class: "text-xs text-muted-foreground" }, "Run bin/gallery.js to see ReUI's original next to the port"));

	const frames = when(() => `${ui.selected}|${ui.view}`, () => {
		const name = encodeURIComponent(ui.selected);
		const panes = [
			ui.view !== "qrp" && referenceOrigin ? frame("ReUI (React, radix-vega)", `${referenceOrigin}/?example=${name}`) : null,
			ui.view !== "reference" ? frame("qrp port", `${location.pathname}?example=${name}${lookParam}`) : null
		].filter(Boolean);
		return el("div", { class: "flex min-h-0 flex-1 divide-x" }, ...panes);
	});

	return el("div", { class: "flex h-svh bg-background text-foreground" },
		sidebar,
		el("main", { class: "flex min-w-0 flex-1 flex-col" }, header, frames));
};
