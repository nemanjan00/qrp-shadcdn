/**
 * reui/gantt.nav.js — the Gantt's navigation bar: Today, the scale switcher,
 * previous/next, the live title, a go-to-date picker, and a free toolbar slot.
 * `GanttNav()` composes the default bar; pass children to use it as a shell.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { el, state } from "@nemanjan00/qrp";
import { format } from "date-fns";
import { parseArgs, pick, cn, uid } from "../utils/index.js";
import { Button } from "../components/button.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuGroup, DropdownMenuLabel, DropdownMenuItem } from "../components/dropdown-menu.js";
import { Popover, PopoverTrigger, PopoverContent } from "../components/popover.js";
import { Calendar } from "../components/calendar.js";
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon, CalendarIcon } from "../icons/index.js";
import { ganttPart, ganttLazy, memo, dynamic } from "./gantt.core.js";
import { getGanttDateRange, toZoned, getRangeKey } from "./gantt.lib.js";

export const GANTT_SCALES = ["day", "week", "month", "quarter", "year"];

/** Tooltip delay of the nav buttons (ReUI's shared TooltipProvider). */
const NAV_TOOLTIP_DELAY = 600;

const navButton = (gantt) => {
	const config = gantt.viewConfig();

	return {
		variant: config.navButtonVariant,
		size: config.navButtonSize,
		iconSize: config.navButtonSize === "sm" ? "icon-sm" : "icon"
	};
};

/**
 * The title and "today" state of a gantt, as reactive getters.
 *
 * @param {object} gantt
 * @returns {{title: Function, isToday: Function}}
 */
export const ganttNavigation = (gantt) => {
	const slice = memo(() => {
		const current = gantt.getState();

		return { date: current.date, scale: current.scale, visibleRange: current.visibleRange, activeRange: current.activeRange, viewportCenter: current.viewportCenter };
	}, (a, b) => a.date.getTime() === b.date.getTime() && a.scale === b.scale &&
		(a.viewportCenter && a.viewportCenter.getTime()) === (b.viewportCenter && b.viewportCenter.getTime()) &&
		getRangeKey(a.visibleRange) === getRangeKey(b.visibleRange));
	const title = () => {
		const settings = gantt.settings();
		const current = slice();
		const titleDate = current.viewportCenter || current.date;
		const titleActive = current.viewportCenter
			? getGanttDateRange(current.scale, current.viewportCenter, { timeZone: settings.timeZone, weekStartsOn: settings.weekStartsOn }).activeRange
			: current.activeRange;

		return settings.i18n.functions.formatTitle(current.scale, {
			date: toZoned(titleDate, settings.timeZone),
			activeRange: titleActive,
			visibleRange: current.visibleRange,
			locale: settings.locale
		});
	};
	const isToday = () => {
		const now = new Date();
		const active = gantt.getState().activeRange;

		return now >= active.start && now < active.end;
	};

	return { title, isToday };
};

/** Hover/focus tooltip around a nav button; `content === null` renders the bare button. */
const navTooltip = (content, button) => {
	if(content === null) {
		return button;
	}

	button.id = button.id || uid("gantt-nav");

	// Base UI closes the tooltip on a press and keeps it shut until the
	// pointer leaves; the stock Tooltip would reopen on the pending hover.
	const ui = state({ open: false, pressed: false });

	button.addEventListener("pointerdown", () => {
		ui.open = false;
		ui.pressed = true;
	}, true);
	button.addEventListener("pointerleave", () => {
		ui.pressed = false;
	});

	return Tooltip({
		delayDuration: NAV_TOOLTIP_DELAY,
		open: () => ui.open,
		onOpenChange: (next) => {
			if(next && ui.pressed) {
				return;
			}

			ui.open = next;
		}
	}, TooltipTrigger(button), TooltipContent({ side: "bottom" }, content));
};

const NAV_OWN = ["class", "tooltip"];

const navPart = (args, build) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, NAV_OWN);

	return ganttLazy((gantt) => build(gantt, own, rest, children));
};

/**
 * Today button: jumps the anchor to now. `tooltip` overrides the hint
 * (default: today's date); `null` disables it.
 */
export const GanttNavToday = (...args) => navPart(args, (gantt, own, rest, children) => {
	const settings = () => gantt.settings();
	const nav = navButton(gantt);
	const { isToday } = ganttNavigation(gantt);
	const button = Button(Object.assign({
		variant: nav.variant,
		size: nav.size,
		"data-slot": "gantt-nav-today",
		"data-active": () => (isToday() ? "true" : null),
		class: cn(own.class),
		onclick: () => gantt.api.today()
	}, rest), ...(children.length ? children : [dynamic(() => settings().i18n.labels.today)]));
	const tip = own.tooltip === undefined
		? () => format(toZoned(new Date(), settings().timeZone), settings().i18n.formats.dayTitle, { locale: settings().locale })
		: own.tooltip;

	return navTooltip(tip, button);
});

const stepButton = (args, direction) => navPart(args, (gantt, own, rest, children) => {
	const settings = () => gantt.settings();
	const nav = navButton(gantt);
	const label = () => (direction > 0 ? settings().i18n.labels.next : settings().i18n.labels.previous);
	const button = Button(Object.assign({
		variant: nav.variant,
		size: nav.iconSize,
		"data-slot": direction > 0 ? "gantt-nav-next" : "gantt-nav-prev",
		"aria-label": label,
		class: cn(own.class),
		onclick: () => (direction > 0 ? gantt.api.next() : gantt.api.prev())
	}, rest), ...(children.length ? children : [(direction > 0 ? ChevronRightIcon : ChevronLeftIcon)({ class: "size-4", "aria-hidden": "true" })]));

	return navTooltip(own.tooltip === undefined ? label : own.tooltip, button);
});

/** Previous-period button. */
export const GanttNavPrev = (...args) => stepButton(args, -1);

/** Next-period button. */
export const GanttNavNext = (...args) => stepButton(args, 1);

/**
 * The live title (the period in view). `format({ title })` customizes it.
 */
export const GanttTitle = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "format"]);

	return ganttPart((marker) => el("div", Object.assign({
		"data-slot": "gantt-title",
		"aria-live": "polite"
	}, rest, {
		class: cn("min-w-0 truncate text-sm font-semibold", own.class)
	}), marker), (gantt) => {
		const { title } = ganttNavigation(gantt);

		return dynamic(() => (own.format ? own.format({ title: title() }) : title()));
	});
};

/**
 * Scale switcher ("Select view"): a dropdown of Day/Week/Month/Quarter/Year.
 * `scales` limits the offered scales; `tooltip` overrides (null disables)
 * the hover-only hint.
 */
export const GanttScaleSwitcher = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "tooltip", "scales"]);
	const scales = own.scales || GANTT_SCALES;

	return ganttLazy((gantt) => {
		const labels = () => gantt.settings().i18n.labels;
		const nav = navButton(gantt);
		const ui = state({ open: false, tip: false, hovering: false });
		const scale = () => gantt.getState().scale;
		const button = Button(Object.assign({
			variant: nav.variant,
			size: nav.size,
			id: uid("gantt-scale"),
			"data-slot": "gantt-scale-switcher",
			"aria-label": () => labels().selectView,
			class: cn("gap-1", own.class),
			onpointerenter: () => {
				ui.hovering = true;
			},
			onpointerleave: () => {
				ui.hovering = false;
			}
		}, rest), ...(children.length ? children : [
			dynamic(() => labels().scales[scale()]),
			ChevronDownIcon({ class: "size-4 opacity-60", "aria-hidden": "true" })
		]));

		if(own.tooltip !== null) {
			// hover-only and closed while the menu is up, so focus returning
			// to the trigger never flashes it
			Tooltip({
				delayDuration: NAV_TOOLTIP_DELAY,
				open: () => ui.tip && !ui.open,
				onOpenChange: (next) => {
					if(next && !ui.hovering) {
						return;
					}

					ui.tip = next;
				}
			}, TooltipTrigger(button), TooltipContent({ side: "bottom" }, () => (own.tooltip === undefined ? labels().selectView : own.tooltip)));
		}

		const selectScale = (next) => {
			ui.open = false;
			gantt.api.setScale(next);
		};

		// Base UI's Menu wires its own a11y: the popup is labelled by the
		// trigger, the group by its (aria-hidden) label, every item has an id
		// and there is no aria-orientation. Mirror that here.
		const labelId = uid("gantt-scale-label");
		const content = DropdownMenuContent({ align: "start", class: "min-w-36", "aria-labelledby": button.id },
			DropdownMenuGroup({ "aria-labelledby": labelId },
				DropdownMenuLabel({ id: labelId, "aria-hidden": "true", class: "text-muted-foreground font-normal" }, () => labels().selectView),
				...scales.map((value) => DropdownMenuItem({
					id: uid("gantt-scale-item"),
					"data-active": () => (scale() === value ? "true" : null),
					onSelect: () => selectScale(value)
				}, () => labels().scales[value]))
			));
		const menu = DropdownMenu({
			open: () => ui.open,
			onOpenChange: (next) => {
				ui.open = next;

				if(next) {
					ui.tip = false;
				}
			}
		}, DropdownMenuTrigger(button), content);

		content.removeAttribute("aria-orientation");

		return menu;
	});
};

/**
 * Compact go-to-date picker (Calendar in a popover). No tooltip: it opens an
 * overlay.
 */
export const GanttDatePicker = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["class"]);

	return ganttLazy((gantt) => {
		const settings = gantt.settings();
		const nav = navButton(gantt);
		const ui = state({ open: false });
		const zoned = toZoned(gantt.getState().date, settings.timeZone);

		return Popover({ open: () => ui.open, onOpenChange: (next) => {
			ui.open = next;
		} }, PopoverTrigger(Button({
			variant: nav.variant,
			size: nav.iconSize,
			"data-slot": "gantt-date-picker",
			"aria-label": settings.i18n.labels.goToDate,
			class: cn(own.class)
		}, CalendarIcon({ class: "size-4", "aria-hidden": "true" }))), PopoverContent({ align: "start", class: "w-auto p-0!" }, Calendar({
			mode: "single",
			selected: zoned,
			defaultMonth: zoned,
			locale: settings.locale,
			weekStartsOn: settings.weekStartsOn,
			onSelect: (next) => {
				if(next) {
					gantt.api.goTo(next);
					ui.open = false;
				}
			}
		})));
	});
};

/** Free slot for consumer toolbar buttons; a pure layout shell. */
export const GanttToolbar = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return ganttPart((marker, current) => el("div", Object.assign({ "data-slot": "gantt-toolbar" }, rest, {
		class: () => cn("flex items-center gap-2", current() && current().viewConfig().classNames && current().viewConfig().classNames.toolbar, own.class)
	}), ...children, marker), () => null);
};

/**
 * The default composed nav: Today, the scale switcher, prev/next, the title
 * and a spacer. Pass children to use it as a pure layout shell instead.
 */
export const GanttNav = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const defaults = children.length ? null : [
		GanttNavToday(),
		GanttScaleSwitcher(),
		el("div", { class: "flex items-center" }, GanttNavPrev(), GanttNavNext()),
		GanttTitle(),
		el("div", { class: "grow" })
	];

	return ganttPart((marker, current) => el("div", Object.assign({ "data-slot": "gantt-nav" }, rest, {
		class: () => {
			const config = current() ? current().viewConfig() : {};

			return cn("flex min-w-0 flex-wrap items-center gap-2 border-b px-3 py-2",
				config.stickyNav && "bg-background sticky top-0 z-30",
				config.classNames && config.classNames.nav,
				own.class);
		}
	}), ...(defaults || children), marker), () => null);
};
