// Ported from ReUI's c-gantt-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Label, Popover, PopoverContent, PopoverTrigger, RadioGroup, RadioGroupItem, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Gantt, GanttNav, GanttToolbar, GanttView } from "@nemanjan00/qrp-shadcdn/reui/gantt";
import { RotateCcw, Settings } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addDays, startOfDay, startOfWeek } from "date-fns";
import { ar, de, es, fr, ja } from "date-fns/locale";
/**
 * White-label task tree, tall enough that the panes scroll vertically. The
 * Launch group and "Release prep" ship UNSCHEDULED: hover their empty rows
 * and click the hint tile (or drag a range) to schedule them.
 */
const RESOURCES = [{
	id: "planning",
	title: "Planning",
	children: [{
		id: "brief",
		title: "Project brief"
	}, {
		id: "scope",
		title: "Scope review"
	}]
}, {
	id: "design",
	title: "Design",
	children: [{
		id: "wireframes",
		title: "Wireframes"
	}, {
		id: "visual-design",
		title: "Visual design"
	}]
}, {
	id: "build",
	title: "Build",
	children: [{
		id: "frontend",
		title: "Frontend"
	}, {
		id: "backend",
		title: "Backend"
	}, {
		id: "qa",
		title: "QA pass"
	}, {
		id: "release-prep",
		title: "Release prep"
	}]
}, {
	id: "launch",
	title: "Launch",
	children: [{
		id: "docs",
		title: "Docs"
	}, {
		id: "marketing-site",
		title: "Marketing site"
	}, {
		id: "announcement",
		title: "Announcement"
	}]
}];

/** Leaf id -> title, for naming bars scheduled from empty rows. */
const RESOURCE_TITLES = new Map(RESOURCES.flatMap(group => group.children ?? []).map(leaf => [leaf.id, leaf.title]));

/** Small white-label fixture built around the current week. */
function buildBars(anchor) {
	const week = startOfWeek(startOfDay(anchor), {
		weekStartsOn: 0
	});
	const day = dayOffset => addDays(week, dayOffset);
	const bar = (resourceId, title, startOffset, days, color, progress) => ({
		id: `bar-${resourceId}`,
		title,
		start: day(startOffset),
		end: day(startOffset + days),
		allDay: true,
		color,
		resourceId,
		progress
	});
	return [bar("brief", "Project brief", -9, 3, "var(--color-blue-500)", 100), bar("scope", "Scope review", -6, 2, "var(--color-sky-500)", 100), bar("wireframes", "Wireframes", -4, 4, "var(--color-violet-500)", 80), bar("visual-design", "Visual design", 0, 5, "var(--color-purple-500)", 35), bar("frontend", "Frontend", 3, 7, "var(--color-emerald-500)", 10), bar("backend", "Backend", 5, 6, "var(--color-teal-500)"), bar("qa", "QA pass", 12, 4, "var(--color-amber-500)")];
}

/**
 * i18n presets - each language ships a date-fns `locale` (localizes the axis
 * headers, the nav title, and bar date labels; it also drives the default
 * week start, so a German timeline starts Monday) plus an `i18n` override map
 * for the static strings the locale can't reach (Today, the scale names, the
 * schedule hint). Arabic also flips the chart to right-to-left. English is the
 * built-in default, so it leaves both undefined.
 */

const LOCALES = [{
	id: "en",
	label: "English",
	locale: undefined,
	dir: "ltr",
	i18n: undefined
}, {
	id: "de",
	label: "Deutsch",
	locale: de,
	dir: "ltr",
	i18n: {
		labels: {
			today: "Heute",
			scheduleHint: "Zum Planen klicken",
			reorder: "Neu anordnen",
			scales: {
				day: "Tag",
				week: "Woche",
				month: "Monat",
				quarter: "Quartal",
				year: "Jahr"
			}
		}
	}
}, {
	id: "fr",
	label: "Français",
	locale: fr,
	dir: "ltr",
	i18n: {
		labels: {
			today: "Aujourd'hui",
			scheduleHint: "Cliquer pour planifier",
			reorder: "Réorganiser",
			scales: {
				day: "Jour",
				week: "Semaine",
				month: "Mois",
				quarter: "Trimestre",
				year: "Année"
			}
		}
	}
}, {
	id: "es",
	label: "Español",
	locale: es,
	dir: "ltr",
	i18n: {
		labels: {
			today: "Hoy",
			scheduleHint: "Clic para programar",
			reorder: "Reordenar",
			scales: {
				day: "Día",
				week: "Semana",
				month: "Mes",
				quarter: "Trimestre",
				year: "Año"
			}
		}
	}
}, {
	id: "ja",
	label: "日本語",
	locale: ja,
	dir: "ltr",
	i18n: {
		labels: {
			today: "今日",
			scheduleHint: "クリックして予定を追加",
			reorder: "並べ替え",
			scales: {
				day: "日",
				week: "週",
				month: "月",
				quarter: "四半期",
				year: "年"
			}
		}
	}
}, {
	id: "ar",
	label: "العربية",
	locale: ar,
	dir: "rtl",
	i18n: {
		labels: {
			today: "اليوم",
			scheduleHint: "انقر لإضافة جدول",
			reorder: "إعادة ترتيب",
			scales: {
				day: "يوم",
				week: "أسبوع",
				month: "شهر",
				quarter: "ربع سنوي",
				year: "سنة"
			}
		}
	}
}];

/** Display time zones - all timeline math and rendering happen in the chosen
 *  zone, so switching it re-anchors every bar to that zone's calendar days. */
const TIME_ZONES = [{
	id: "local",
	label: "Browser"
}, {
	id: "ny",
	label: "New York",
	value: "America/New_York"
}, {
	id: "london",
	label: "London",
	value: "Europe/London"
}, {
	id: "tokyo",
	label: "Tokyo",
	value: "Asia/Tokyo"
}, {
	id: "kolkata",
	label: "Kolkata",
	value: "Asia/Kolkata"
}];

/** Every toggle's default; the Reset button returns the demo here. */
const SETTINGS_DEFAULTS = {
	rowCheckboxes: true,
	summaryBars: true,
	zoomControl: true,
	offscreenIndicators: true,
	infiniteScroll: true,
	nowIndicator: true,
	offDays: false,
	dragCreate: true,
	displayScheduleHint: true,
	barLabel: "inside",
	timelineLines: "vertical",
	interactions: {
		drag: true,
		resize: true,
		selectSlot: true
	},
	localeId: "en",
	timeZoneId: "local"
};

/** One labeled switch row inside a settings tab. */
function SettingSwitch({
	id,
	label,
	checked,
	onCheckedChange
}) {
	return el("div", {
		class: "flex items-center justify-between gap-4 py-1"
	}, Label({
		for: id,
		class: "font-normal"
	}, label), Switch({
		id: id,
		checked: checked,
		onCheckedChange: onCheckedChange
	}));
}

/** One labeled radio row inside a settings tab. */
function SettingRadio({
	id,
	value,
	label
}) {
	return el("div", {
		class: "flex items-center gap-2 py-0.5"
	}, RadioGroupItem({
		value: value,
		id: id
	}), Label({
		for: id,
		class: "font-normal"
	}, label));
}

/** One labeled select row - the language and time-zone pickers. */
function SettingSelect({
	id,
	label,
	value,
	options,
	onValueChange
}) {
	// TODO(qrp-shadcdn): SelectTrigger names itself by its value when no
	// <label for> points at it, but checks while this popover content is
	// still detached, where `labels` is empty. The label below does name it;
	// drop the fallback once the trigger is checked after it connects.
	const row = el("div", {
		class: "flex items-center justify-between gap-4 py-1"
	}, Label({
		for: id,
		class: "font-normal"
	}, label), Select({
		value: value,
		onValueChange: onValueChange
	}, SelectTrigger({
		id: id,
		size: "sm",
		class: "w-36"
	}, SelectValue(() => options.find(option => option.value === value())?.label)), SelectContent(options.map(option => SelectItem({
		value: option.value
	}, option.label)))));
	queueMicrotask(() => {
		const trigger = row.querySelector("[data-slot=select-trigger]");
		const valueNode = trigger && trigger.querySelector("[data-slot=select-value]");
		if (valueNode && trigger.getAttribute("aria-labelledby") === valueNode.id) {
			trigger.removeAttribute("aria-labelledby");
		}
	});
	return row;
}
function SettingsMenu({
	rowCheckboxes,
	onRowCheckboxesChange,
	summaryBars,
	onSummaryBarsChange,
	zoomControl,
	onZoomControlChange,
	offscreenIndicators,
	onOffscreenIndicatorsChange,
	infiniteScroll,
	onInfiniteScrollChange,
	nowIndicator,
	onNowIndicatorChange,
	offDays,
	onOffDaysChange,
	dragCreate,
	onDragCreateChange,
	displayScheduleHint,
	onDisplayScheduleHintChange,
	barLabel,
	onBarLabelChange,
	timelineLines,
	onTimelineLinesChange,
	interactions,
	onInteractionsChange,
	localeId,
	onLocaleChange,
	timeZoneId,
	onTimeZoneChange,
	onReset
}) {
	// Base UI unmounts the popup on close, so the uncontrolled Tabs inside
	// reopen on "display"; qrp keeps the node, so reset the tab on open.
	const ui = state({
		tab: "display"
	});
	return Popover({
		onOpenChange: open => {
			if (open) ui.tab = "display";
		}
	}, PopoverTrigger({
		"data-slot": "popover-trigger"
	}, Button({
		variant: "outline",
		size: "sm"
	}, lucideIcon("settings", Settings, {
		class: "size-4",
		"aria-hidden": "true"
	}), "Settings")), PopoverContent({
		align: "end",
		class: "w-80 p-0"
	}, Tabs({
		value: [ui, "tab"]
	}, el("div", {
		class: "border-b p-2"
	}, TabsList({
		class: "grid w-full grid-cols-4"
	}, TabsTrigger({
		value: "display"
	}, "Display"), TabsTrigger({
		value: "behavior"
	}, "Behavior"), TabsTrigger({
		value: "style"
	}, "Style"), TabsTrigger({
		value: "region"
	}, "Region"))), TabsContent({
		value: "display",
		class: "space-y-0.5 p-3"
	}, SettingSwitch({
		id: "gantt1-row-checkboxes",
		label: "Row checkboxes",
		checked: rowCheckboxes,
		onCheckedChange: onRowCheckboxesChange
	}), SettingSwitch({
		id: "gantt1-summary-bars",
		label: "Summary bars",
		checked: summaryBars,
		onCheckedChange: onSummaryBarsChange
	}), SettingSwitch({
		id: "gantt1-zoom-control",
		label: "Zoom control",
		checked: zoomControl,
		onCheckedChange: onZoomControlChange
	}), SettingSwitch({
		id: "gantt1-offscreen-chips",
		label: "Off-screen chips",
		checked: offscreenIndicators,
		onCheckedChange: onOffscreenIndicatorsChange
	}), SettingSwitch({
		id: "gantt1-infinite-scroll",
		label: "Infinite scroll",
		checked: infiniteScroll,
		onCheckedChange: onInfiniteScrollChange
	}), SettingSwitch({
		id: "gantt1-now-indicator",
		label: "Now indicator",
		checked: nowIndicator,
		onCheckedChange: onNowIndicatorChange
	}), SettingSwitch({
		id: "gantt1-off-days",
		label: "Mark off days",
		checked: offDays,
		onCheckedChange: onOffDaysChange
	})), TabsContent({
		value: "behavior",
		class: "space-y-0.5 p-3"
	}, SettingSwitch({
		id: "gantt1-drag",
		label: "Drag to move",
		checked: () => interactions().drag,
		onCheckedChange: checked => onInteractionsChange({
			...interactions(),
			drag: checked
		})
	}), SettingSwitch({
		id: "gantt1-resize",
		label: "Resize",
		checked: () => interactions().resize,
		onCheckedChange: checked => onInteractionsChange({
			...interactions(),
			resize: checked
		})
	}), SettingSwitch({
		id: "gantt1-select-slot",
		label: "Select slot",
		checked: () => interactions().selectSlot,
		onCheckedChange: checked => onInteractionsChange({
			...interactions(),
			selectSlot: checked
		})
	}), SettingSwitch({
		id: "gantt1-drag-create",
		label: "Drag to create",
		checked: dragCreate,
		onCheckedChange: onDragCreateChange
	}), SettingSwitch({
		id: "gantt1-schedule-hint",
		label: "Schedule hint",
		checked: displayScheduleHint,
		onCheckedChange: onDisplayScheduleHintChange
	})), TabsContent({
		value: "style",
		class: "space-y-4 p-3"
	}, el("div", {
		class: "space-y-1.5"
	}, el("div", {
		class: "text-muted-foreground text-xs font-medium"
	}, "Bar label"), RadioGroup({
		value: barLabel,
		onValueChange: value => onBarLabelChange(value)
	}, SettingRadio({
		id: "gantt1-label-inside",
		value: "inside",
		label: "Inside"
	}), SettingRadio({
		id: "gantt1-label-outside",
		value: "outside",
		label: "Outside"
	}), SettingRadio({
		id: "gantt1-label-auto",
		value: "auto",
		label: "Auto"
	}))), el("div", {
		class: "space-y-1.5"
	}, el("div", {
		class: "text-muted-foreground text-xs font-medium"
	}, "Grid lines"), RadioGroup({
		value: timelineLines,
		onValueChange: value => onTimelineLinesChange(value)
	}, SettingRadio({
		id: "gantt1-lines-vertical",
		value: "vertical",
		label: "Vertical"
	}), SettingRadio({
		id: "gantt1-lines-both",
		value: "both",
		label: "Both"
	}), SettingRadio({
		id: "gantt1-lines-none",
		value: "none",
		label: "None"
	})))), TabsContent({
		value: "region",
		class: "space-y-2 p-3"
	}, SettingSelect({
		id: "gantt1-language",
		label: "Language",
		value: localeId,
		options: LOCALES.map(entry => ({
			value: entry.id,
			label: entry.label
		})),
		onValueChange: onLocaleChange
	}), SettingSelect({
		id: "gantt1-timezone",
		label: "Time zone",
		value: timeZoneId,
		options: TIME_ZONES.map(entry => ({
			value: entry.id,
			label: entry.label
		})),
		onValueChange: onTimeZoneChange
	}), el("p", {
		class: "text-muted-foreground text-xs leading-relaxed"
	}, "Language switches the date-fns locale, the scale names, and the week start. Time zone re-anchors every bar. Arabic also flips the chart to right-to-left."))), el("div", {
		class: "border-t p-2"
	}, Button({
		variant: "outline",
		size: "sm",
		class: "w-full",
		onclick: onReset
	}, lucideIcon("rotate-ccw", RotateCcw, {
		class: "size-3.5",
		"aria-hidden": "true"
	}), "Reset to defaults"))));
}
export default function Pattern() {
	const bars = buildBars(new Date());
	const gantt = { api: null };
	const s = state({
		rowCheckboxes: SETTINGS_DEFAULTS.rowCheckboxes,
		summaryBars: SETTINGS_DEFAULTS.summaryBars,
		zoomControl: SETTINGS_DEFAULTS.zoomControl,
		offscreenIndicators: SETTINGS_DEFAULTS.offscreenIndicators,
		infiniteScroll: SETTINGS_DEFAULTS.infiniteScroll,
		nowIndicator: SETTINGS_DEFAULTS.nowIndicator,
		offDays: SETTINGS_DEFAULTS.offDays,
		dragCreate: SETTINGS_DEFAULTS.dragCreate,
		displayScheduleHint: SETTINGS_DEFAULTS.displayScheduleHint,
		barLabel: SETTINGS_DEFAULTS.barLabel,
		timelineLines: SETTINGS_DEFAULTS.timelineLines,
		interactions: SETTINGS_DEFAULTS.interactions,
		localeId: SETTINGS_DEFAULTS.localeId,
		timeZoneId: SETTINGS_DEFAULTS.timeZoneId
	});
	const activeLocale = () => LOCALES.find(entry => entry.id === s.localeId) ?? LOCALES[0];
	const activeTimeZone = () => TIME_ZONES.find(entry => entry.id === s.timeZoneId) ?? TIME_ZONES[0];
	const resetSettings = () => {
		s.rowCheckboxes = SETTINGS_DEFAULTS.rowCheckboxes;
		s.summaryBars = SETTINGS_DEFAULTS.summaryBars;
		s.zoomControl = SETTINGS_DEFAULTS.zoomControl;
		s.offscreenIndicators = SETTINGS_DEFAULTS.offscreenIndicators;
		s.infiniteScroll = SETTINGS_DEFAULTS.infiniteScroll;
		s.nowIndicator = SETTINGS_DEFAULTS.nowIndicator;
		s.offDays = SETTINGS_DEFAULTS.offDays;
		s.dragCreate = SETTINGS_DEFAULTS.dragCreate;
		s.displayScheduleHint = SETTINGS_DEFAULTS.displayScheduleHint;
		s.barLabel = SETTINGS_DEFAULTS.barLabel;
		s.timelineLines = SETTINGS_DEFAULTS.timelineLines;
		s.interactions = SETTINGS_DEFAULTS.interactions;
		s.localeId = SETTINGS_DEFAULTS.localeId;
		s.timeZoneId = SETTINGS_DEFAULTS.timeZoneId;
	};

	// Unscheduled rows accept ONE schedule: the hint tile (or a drag-create
	// range) proposes a slot, and the handler turns it into a real bar.
	const canSelectSlot = slot => !!slot.resourceId && !(gantt.api?.getEvents() ?? []).some(event => event.resourceId === slot.resourceId);
	const handleSelectSlot = slot => {
		const api = gantt.api;
		if (!api || !slot.resourceId) return;
		api.addEvent({
			id: `scheduled-${slot.resourceId}`,
			title: RESOURCE_TITLES.get(slot.resourceId) ?? "New schedule",
			start: slot.start,
			end: slot.end,
			allDay: true,
			color: "var(--color-indigo-500)",
			resourceId: slot.resourceId
		});
	};
	return el("div", {
		class: "w-full p-4",
		dir: () => activeLocale().dir
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		class: "p-0"
	}, Gantt({
		defaultEvents: bars,
		resources: RESOURCES,
		defaultScale: "month",
		setApi: (api) => {
			gantt.api = api;
		},
		locale: () => activeLocale().locale,
		i18n: () => activeLocale().i18n,
		timeZone: () => activeTimeZone().value,
		treePanel: {
			width: 200
		},
		rowCheckboxes: () => s.rowCheckboxes,
		summaryBars: () => s.summaryBars,
		zoomControl: () => s.zoomControl,
		offscreenIndicators: () => s.offscreenIndicators,
		infiniteScroll: () => s.infiniteScroll,
		nowIndicator: () => s.nowIndicator,
		offDays: () => s.offDays,
		dragCreate: () => s.dragCreate,
		displayScheduleHint: () => s.displayScheduleHint,
		barLabel: () => s.barLabel,
		timelineLines: () => s.timelineLines,
		interactions: () => s.interactions,
		onInteractionsChange: value => {
			s.interactions = value;
		},
		canSelectSlot: canSelectSlot,
		onSelectSlot: handleSelectSlot,
		class: "h-[520px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 border-b pe-3"
	}, GanttNav({
		class: "min-w-0 flex-1 border-b-0"
	}), GanttToolbar(SettingsMenu({
		rowCheckboxes: () => s.rowCheckboxes,
		onRowCheckboxesChange: value => {
			s.rowCheckboxes = value;
		},
		summaryBars: () => s.summaryBars,
		onSummaryBarsChange: value => {
			s.summaryBars = value;
		},
		zoomControl: () => s.zoomControl,
		onZoomControlChange: value => {
			s.zoomControl = value;
		},
		offscreenIndicators: () => s.offscreenIndicators,
		onOffscreenIndicatorsChange: value => {
			s.offscreenIndicators = value;
		},
		infiniteScroll: () => s.infiniteScroll,
		onInfiniteScrollChange: value => {
			s.infiniteScroll = value;
		},
		nowIndicator: () => s.nowIndicator,
		onNowIndicatorChange: value => {
			s.nowIndicator = value;
		},
		offDays: () => s.offDays,
		onOffDaysChange: value => {
			s.offDays = value;
		},
		dragCreate: () => s.dragCreate,
		onDragCreateChange: value => {
			s.dragCreate = value;
		},
		displayScheduleHint: () => s.displayScheduleHint,
		onDisplayScheduleHintChange: value => {
			s.displayScheduleHint = value;
		},
		barLabel: () => s.barLabel,
		onBarLabelChange: value => {
			s.barLabel = value;
		},
		timelineLines: () => s.timelineLines,
		onTimelineLinesChange: value => {
			s.timelineLines = value;
		},
		interactions: () => s.interactions,
		onInteractionsChange: value => {
			s.interactions = value;
		},
		localeId: () => s.localeId,
		onLocaleChange: value => {
			s.localeId = value;
		},
		timeZoneId: () => s.timeZoneId,
		onTimeZoneChange: value => {
			s.timeZoneId = value;
		},
		onReset: resetSettings
	}))), GanttView()))));
}
