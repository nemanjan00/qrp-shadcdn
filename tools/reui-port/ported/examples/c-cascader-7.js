// Ported from ReUI's c-cascader-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderBreadcrumb, CascaderEmpty, CascaderInput, CascaderItems, CascaderList, CascaderNav, CascaderPanel, CascaderStatus } from "@nemanjan00/qrp-shadcdn/reui/cascader";
import { AppWindow, BadgeCheck, BookOpen, Bot, CalendarDays, ChartBar, ChevronsRight, CircleUserRound, ClipboardList, Download, GitMerge, Globe, Kanban, Layers, LayoutGrid, Moon, Music, Palette, Puzzle, RefreshCw, Rocket, Route, Settings, SlidersHorizontal, Sparkles, Star, Sun, Table, Tag, Terminal, Wrench, Zap } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/* -------------------------------------------------------------------------- */
/*                                Section icons                               */
/* -------------------------------------------------------------------------- */

/**
 * A table of contents is scanned, not read, and the icon column is the first
 * thing the eye lands on - so it has to be the thing that tells sections apart.
 * One book for every page and one stack for every section made the column a
 * ruled margin: eight identical marks above twenty-four identical marks.
 *
 * Every icon is declared once here and referenced from the tree below, so the
 * data stays a table of contents rather than a page of JSX.
 */
const gettingStartedIcon = lucideIcon("rocket", Rocket, {
	class: "size-4"
});
const componentsIcon = lucideIcon("layout-grid", LayoutGrid, {
	class: "size-4"
});
const primitivesIcon = lucideIcon("layers", Layers, {
	class: "size-4"
});
const guidesIcon = lucideIcon("book-open", BookOpen, {
	class: "size-4"
});
const stylesIcon = lucideIcon("palette", Palette, {
	class: "size-4"
});
const integrationsIcon = lucideIcon("puzzle", Puzzle, {
	class: "size-4"
});
const mcpIcon = lucideIcon("bot", Bot, {
	class: "size-4"
});
const changelogIcon = lucideIcon("tag", Tag, {
	class: "size-4"
});

/* -------------------------------------------------------------------------- */
/*                                 Page icons                                 */
/* -------------------------------------------------------------------------- */

const installIcon = lucideIcon("download", Download, {
	class: "size-4"
});
const themingIcon = lucideIcon("sliders-horizontal", SlidersHorizontal, {
	class: "size-4"
});
const cliIcon = lucideIcon("terminal", Terminal, {
	class: "size-4"
});
const upgradeIcon = lucideIcon("refresh-cw", RefreshCw, {
	class: "size-4"
});
const cascaderIcon = lucideIcon("chevrons-right", ChevronsRight, {
	class: "size-4"
});
const dataGridIcon = lucideIcon("table", Table, {
	class: "size-4"
});
const kanbanIcon = lucideIcon("kanban", Kanban, {
	class: "size-4"
});
const ganttIcon = lucideIcon("chart-bar", ChartBar, {
	class: "size-4"
});
const calendarIcon = lucideIcon("calendar-days", CalendarDays, {
	class: "size-4"
});
const frameIcon = lucideIcon("app-window", AppWindow, {
	class: "size-4"
});
const badgeIcon = lucideIcon("badge-check", BadgeCheck, {
	class: "size-4"
});
const stepperIcon = lucideIcon("route", Route, {
	class: "size-4"
});
const formsIcon = lucideIcon("clipboard-list", ClipboardList, {
	class: "size-4"
});
const accessibilityIcon = lucideIcon("circle-user-round", CircleUserRound, {
	class: "size-4"
});
const darkModeIcon = lucideIcon("moon", Moon, {
	class: "size-4"
});

/**
 * The four styles are the one run of pages with no natural iconography of their
 * own - they are named after constellations, so they get the sky rather than
 * four shades of the same swatch.
 */
const novaIcon = lucideIcon("sparkles", Sparkles, {
	class: "size-4"
});
const lyraIcon = lucideIcon("music", Music, {
	class: "size-4"
});
const maiaIcon = lucideIcon("star", Star, {
	class: "size-4"
});
const seraIcon = lucideIcon("sun", Sun, {
	class: "size-4"
});
const nextIcon = lucideIcon("globe", Globe, {
	class: "size-4"
});
const viteIcon = lucideIcon("zap", Zap, {
	class: "size-4"
});
const remixIcon = lucideIcon("git-merge", GitMerge, {
	class: "size-4"
});
const setupIcon = lucideIcon("settings", Settings, {
	class: "size-4"
});
const toolsIcon = lucideIcon("wrench", Wrench, {
	class: "size-4"
});
const docs = [{
	value: "getting-started",
	label: "Getting started",
	icon: gettingStartedIcon,
	children: [{
		value: "gs.install",
		label: "Installation",
		icon: installIcon
	}, {
		value: "gs.theming",
		label: "Theming",
		icon: themingIcon
	}, {
		value: "gs.cli",
		label: "CLI",
		icon: cliIcon
	}, {
		value: "gs.upgrade",
		label: "Upgrading",
		icon: upgradeIcon
	}]
}, {
	value: "components",
	label: "Components",
	icon: componentsIcon,
	children: [{
		value: "c.cascader",
		label: "Cascader",
		icon: cascaderIcon
	}, {
		value: "c.data-grid",
		label: "Data Grid",
		icon: dataGridIcon
	}, {
		value: "c.kanban",
		label: "Kanban",
		icon: kanbanIcon
	}, {
		value: "c.gantt",
		label: "Gantt",
		icon: ganttIcon
	}, {
		value: "c.calendar",
		label: "Event Calendar",
		icon: calendarIcon
	}]
}, {
	value: "primitives",
	label: "Primitives",
	icon: primitivesIcon,
	children: [{
		value: "p.frame",
		label: "Frame",
		icon: frameIcon
	}, {
		value: "p.badge",
		label: "Badge",
		icon: badgeIcon
	}, {
		value: "p.stepper",
		label: "Stepper",
		icon: stepperIcon
	}]
}, {
	value: "guides",
	label: "Guides",
	icon: guidesIcon,
	children: [{
		value: "g.forms",
		label: "Forms",
		icon: formsIcon
	}, {
		value: "g.a11y",
		label: "Accessibility",
		icon: accessibilityIcon
	}, {
		value: "g.dark-mode",
		label: "Dark mode",
		icon: darkModeIcon
	}]
}, {
	value: "styles",
	label: "Styles",
	icon: stylesIcon,
	children: [{
		value: "s.nova",
		label: "Nova",
		icon: novaIcon
	}, {
		value: "s.lyra",
		label: "Lyra",
		icon: lyraIcon
	}, {
		value: "s.maia",
		label: "Maia",
		icon: maiaIcon
	}, {
		value: "s.sera",
		label: "Sera",
		icon: seraIcon
	}]
}, {
	value: "integrations",
	label: "Integrations",
	icon: integrationsIcon,
	children: [{
		value: "i.next",
		label: "Next.js",
		icon: nextIcon
	}, {
		value: "i.vite",
		label: "Vite",
		icon: viteIcon
	}, {
		value: "i.remix",
		label: "Remix",
		icon: remixIcon
	}]
}, {
	value: "mcp",
	label: "MCP",
	icon: mcpIcon,
	children: [{
		value: "m.setup",
		label: "Setup",
		icon: setupIcon
	}, {
		value: "m.tools",
		label: "Tools",
		icon: toolsIcon
	}]
}, {
	value: "changelog",
	label: "Changelog",
	icon: changelogIcon
}];

/**
 * No trigger and no popover: `inline` drops the floating layer and
 * `CascaderPanel` renders the same nav, list and footer straight into the page.
 * Useful for sidebars, dialog bodies and settings screens, where a popover
 * inside a popover would be awkward.
 *
 * The surround is a shadcn `Card` rather than a hand-rolled `rounded-lg border`
 * div: radius is per style, and a literal is wrong in five of the eight.
 * `py-0` is the only override, so the panel sits flush inside it.
 *
 * The wrapper pins itself to the TOP of the preview surface (`self-start`,
 * plus `items-start` for the case where a host stretches it). Both the docs
 * frame and the catalog card centre their child vertically, and an embedded
 * panel changes height on every drill, so a centred demo slides up and down
 * under the reader's cursor. Anchored at the top it only grows downwards, and
 * `pt-6` keeps that top edge from sitting flush against the frame.
 */
export default function Pattern() {
	const s = state({
		value: ""
	});
	return el("div", {
		class: "flex w-full items-start justify-center self-start px-4 pt-6 pb-4"
	}, el("div", {
		class: "flex w-full max-w-md flex-col gap-3"
	}, Cascader({
		inline: true,
		items: docs,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		}
	}, Card({
		class: "py-0"
	}, CascaderPanel(CascaderNav(CascaderInput({
		placeholder: "Search documentation..."
	})), CascaderBreadcrumb(), CascaderEmpty(), CascaderList({
		maxHeight: 240
	}, CascaderItems()), CascaderStatus())))));
}
