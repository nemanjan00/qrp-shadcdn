// Gallery of every ported block: pick one on the left, see shadcn's React
// original and the qrp port side by side (adapted from tools/reui-port's). The reference app's origin comes
// from `?ref=` (bin/gallery.js sets it); without it only the qrp side shows.
import { el, state, list, when, effect } from "@nemanjan00/qrp";
import { Input, Badge, Button, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const familyOf = (name) => name.split("-").slice(0, name.startsWith("chart-") ? 2 : 1).join("-");
const numberOf = (name) => name.replace(/^(chart-[a-z]+|[a-z]+)-/, "");

const groupByFamily = (names) => {
	const groups = names.reduce((all, name) => {
		const family = familyOf(name);
		return { ...all, [family]: [...(all[family] || []), name] };
	}, {});
	return Object.keys(groups).sort().map((family) => ({
		family,
		names: groups[family].sort((a, b) => numberOf(a).localeCompare(numberOf(b), "en", { numeric: true }))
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
			el("div", { class: "mb-2 text-sm font-semibold" }, `shadcn blocks → qrp gallery`),
			el("div", { class: "mb-2 text-xs text-muted-foreground" }, `${names.length} blocks, ${groups.length} families`),
			Input({ placeholder: "Filter, e.g. sidebar", bind: [ui, "query"] })),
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
				ToggleGroupItem({ value: "reference" }, "shadcn (React)"),
				ToggleGroupItem({ value: "qrp" }, "qrp port"))
			: el("div", { class: "text-xs text-muted-foreground" }, "Run bin/gallery.js to see shadcn's original next to the port"));

	const frames = when(() => `${ui.selected}|${ui.view}`, () => {
		const name = encodeURIComponent(ui.selected);
		const panes = [
			ui.view !== "qrp" && referenceOrigin ? frame("shadcn (React, new-york-v4)", `${referenceOrigin}/?example=${name}`) : null,
			ui.view !== "reference" ? frame("qrp port", `${location.pathname}?example=${name}`) : null
		].filter(Boolean);
		return el("div", { class: "flex min-h-0 flex-1 divide-x" }, ...panes);
	});

	return el("div", { class: "flex h-svh bg-background text-foreground" },
		sidebar,
		el("main", { class: "flex min-w-0 flex-1 flex-col" }, header, frames));
};
