// Ported from ReUI's c-event-calendar-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Button, buttonVariants, Card, CardContent, Label, Popover, PopoverContent, PopoverTrigger, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { EventCalendar, EventCalendarContent, EventCalendarNav, EventCalendarToolbar } from "@nemanjan00/qrp-shadcdn/reui";
import { Plus, Settings2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addDays, addMinutes, setHours, startOfDay, startOfWeek } from "date-fns";
import { ar, de, es, fr, ja } from "date-fns/locale";
/** Team members - passing resources unlocks the resource day view, so the
 *  view switcher offers every view the calendar ships. */
const TEAM = [{
	id: "alex",
	title: "Alex",
	color: "var(--color-blue-500)"
}, {
	id: "mia",
	title: "Mia",
	color: "var(--color-violet-500)"
}, {
	id: "sam",
	title: "Sam",
	color: "var(--color-emerald-500)"
}];

/** Demo events: a balanced current week (timed, multi-day, all-day, two
 *  custom-rendered chips) plus a light scatter in the nearby weeks so the
 *  month view reads naturally without crowding any cell. */
function buildEvents(anchor) {
	const week = startOfWeek(startOfDay(anchor), {
		weekStartsOn: 0
	});
	const at = (dayOffset, hour, minute = 0) => addMinutes(setHours(addDays(week, dayOffset), hour), minute);
	const day = dayOffset => addDays(week, dayOffset);
	return [{
		id: "team-sync",
		title: "Team sync",
		start: at(1, 9, 0),
		end: at(1, 9, 30),
		resourceId: "alex"
	}, {
		id: "design-review",
		title: "Design review",
		start: at(2, 11, 0),
		end: at(2, 12, 0),
		resourceId: "mia",
		color: "var(--color-violet-500)"
	}, {
		id: "product-demo",
		title: "Product demo",
		start: at(3, 15, 0),
		end: at(3, 16, 0),
		resourceId: "sam",
		color: "var(--color-emerald-500)"
	}, {
		id: "roadmap-planning",
		title: "Roadmap planning",
		start: at(4, 10, 0),
		end: at(4, 11, 30),
		resourceId: "alex",
		color: "var(--color-indigo-500)"
	}, {
		id: "client-call",
		title: "Client call",
		start: at(5, 14, 0),
		end: at(5, 15, 0),
		resourceId: "mia",
		color: "var(--color-amber-500)"
	}, {
		id: "team-offsite",
		title: "Team offsite",
		start: day(4),
		end: day(6),
		allDay: true,
		color: "var(--color-rose-500)"
	}, {
		id: "sprint-planning",
		title: "Sprint planning",
		start: at(9, 9, 30),
		end: at(9, 10, 30),
		resourceId: "sam",
		color: "var(--color-blue-500)"
	}, {
		id: "quarterly-review",
		title: "Quarterly review",
		start: at(17, 13, 0),
		end: at(17, 14, 30),
		resourceId: "alex",
		color: "var(--color-cyan-500)"
	}];
}

/**
 * Custom chip content for a couple of events - proof that the chip is fully
 * yours to shape via `renderEvent`. Returning undefined for everything else
 * falls back to the built-in dot + title + time.
 */
function renderEventContent({
	occurrence
}) {
	const {
		event
	} = occurrence;

	// Attendee avatars (real shadcn Avatar + AvatarFallback) in place of the
	// leading color dot; a thin ring-1 keeps the overlap crisp at this size.
	if (event.id === "design-review") {
		return [el("span", {
			class: "flex shrink-0 -space-x-1"
		}, Avatar({
			class: "ring-background size-4 ring-1"
		}, AvatarFallback({
			class: "bg-violet-500 text-[8px] font-semibold text-white"
		}, "MJ")), Avatar({
			class: "ring-background size-4 ring-1"
		}, AvatarFallback({
			class: "bg-sky-500 text-[8px] font-semibold text-white"
		}, "AL"))), el("span", {
			class: "truncate font-medium"
		}, event.title)];
	}

	// Title with a trailing status pill. The dot, title and pill share one
	// flex row so the leading dot stays glued to the label - a stacked
	// (flex-col) timed-grid chip would otherwise drop the dot onto its own line.
	if (event.id === "client-call") {
		return el("span", {
			class: "flex w-full min-w-0 items-center gap-1.5"
		}, el("span", {
			"aria-hidden": "true",
			class: "-me-0.5 size-1.5 shrink-0 rounded-full bg-(--ec-event-color)"
		}), el("span", {
			class: "truncate font-medium"
		}, event.title), el("span", {
			class: "ms-auto shrink-0 rounded bg-(--ec-event-color)/25 px-1 text-[10px] font-semibold"
		}, "30m"));
	}
	return undefined;
}

/**
 * i18n presets - each language ships a date-fns `locale` (localizes every
 * formatted date: weekday headers, month title, time gutter) plus an `i18n`
 * override map for the static UI strings the locale can't reach (Today, view
 * names, "+N more"). Arabic also flips the whole calendar to right-to-left.
 * English is the built-in default, so it leaves both undefined.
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
			allDay: "Ganztägig",
			noEvents: "Keine Termine",
			more: count => `+${count} weitere`
		},
		viewNames: {
			month: "Monat",
			week: "Woche",
			day: "Tag",
			days: count => `${count} Tage`,
			agenda: "Agenda",
			resource: "Zeitraster"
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
			allDay: "Journée entière",
			noEvents: "Aucun événement",
			more: count => `+${count} autres`
		},
		viewNames: {
			month: "Mois",
			week: "Semaine",
			day: "Jour",
			days: count => `${count} jours`,
			agenda: "Agenda",
			resource: "Grille horaire"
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
			allDay: "Todo el día",
			noEvents: "Sin eventos",
			more: count => `+${count} más`
		},
		viewNames: {
			month: "Mes",
			week: "Semana",
			day: "Día",
			days: count => `${count} días`,
			agenda: "Agenda",
			resource: "Cuadrícula"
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
			allDay: "終日",
			noEvents: "予定なし",
			more: count => `他${count}件`
		},
		viewNames: {
			month: "月",
			week: "週",
			day: "日",
			days: count => `${count}日間`,
			agenda: "予定",
			resource: "タイムグリッド"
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
			allDay: "طوال اليوم",
			noEvents: "لا توجد أحداث",
			more: count => `+${count} المزيد`
		},
		viewNames: {
			month: "شهر",
			week: "أسبوع",
			day: "يوم",
			days: count => `${count} أيام`,
			agenda: "جدول الأعمال",
			resource: "شبكة زمنية"
		}
	}
}];

/** Display time zones - all event math and rendering happen in the chosen
 *  zone, so switching it visibly shifts every event's clock time. */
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

/** Everything the settings panel drives, as one resettable object. */

const DEFAULT_SETTINGS = {
	viewSettings: {
		weekends: true,
		weekNumbers: false,
		nowIndicator: true,
		offDays: false
	},
	interactions: {
		drag: true,
		resize: true,
		selectSlot: true
	},
	weekStartsOn: 0,
	dayStartHour: 0,
	dayEndHour: 24,
	interval: 60,
	snapDuration: 15,
	eventTooltip: false,
	showDayAddButton: false,
	localeId: "en",
	timeZoneId: "local"
};
function SettingsSwitch({
	id,
	label,
	checked,
	onCheckedChange
}) {
	return el("div", {
		class: "flex items-center justify-between gap-4"
	}, Label({
		for: id,
		class: "font-normal"
	}, label), Switch({
		id: id,
		checked: checked,
		onCheckedChange: onCheckedChange
	}));
}
function SettingsSelect({
	id,
	label,
	value,
	options,
	onValueChange
}) {
	return el("div", {
		class: "flex items-center justify-between gap-4"
	}, Label({
		for: id,
		class: "font-normal"
	}, label), Select({
		value: () => String(value()),
		onValueChange: next => onValueChange(Number(next))
	}, SelectTrigger({
		id: id,
		size: "sm",
		class: "w-28"
	}, SelectValue(() => options.find(option => option.value === value())?.label)), SelectContent(options.map(option => SelectItem({
		value: String(option.value)
	}, option.label)))));
}

/** String-keyed sibling of SettingsSelect, for the language/time-zone pickers. */
function SettingsTextSelect({
	id,
	label,
	value,
	options,
	onValueChange
}) {
	return el("div", {
		class: "flex items-center justify-between gap-4"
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
}
export default function Pattern() {
	const events = buildEvents(new Date());
	const apiRef = { current: null };
	const newEventCount = { current: 0 };
	// A fresh copy each time: state() may write into the object it is given.
	const defaults = () => JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
	const s = state({
		settings: defaults(),
		view: "month",
		settingsOpen: false,
		settingsBuilt: false,
		tab: "view"
	});
	// Mirror the active view so the settings panel can show the time-grid
	// internals tab only where those options are visible (week/day/N-days and
	// the resource time grid - month and agenda render no hour track).

	const isTimeGridView = () => s.view !== "month" && s.view !== "agenda";
	const activeLocale = () => LOCALES.find(entry => entry.id === s.settings.localeId) ?? LOCALES[0];
	const activeTimeZone = () => TIME_ZONES.find(entry => entry.id === s.settings.timeZoneId) ?? TIME_ZONES[0];
	const patch = partial => s.settings = (current => ({
		...current,
		...partial
	}))(s.settings);

	// Add a one-hour event at noon today and jump to it - a minimal stand-in for
	// a real "create event" dialog.
	const addEvent = () => {
		const api = apiRef.current;
		if (!api) return;
		const start = setHours(startOfDay(new Date()), 12);
		const end = addMinutes(start, 60);
		api.addEvent({
			id: `new-event-${newEventCount.current++}`,
			title: "New event",
			start,
			end,
			resourceId: "alex",
			color: "var(--color-blue-500)"
		});
		api.goTo(start);
	};
	return el("div", {
		class: "w-full p-4",
		dir: () => activeLocale().dir
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		class: "p-0"
	}, EventCalendar({
		defaultEvents: events,
		defaultView: "month",
		onViewChange: value => {
			s.view = value;
		},
		resources: TEAM,
		apiRef: apiRef,
		renderEvent: renderEventContent,
		locale: () => activeLocale().locale,
		i18n: () => activeLocale().i18n,
		timeZone: () => activeTimeZone().value,
		viewSettings: () => s.settings.viewSettings,
		onViewSettingsChange: viewSettings => patch({
			viewSettings
		}),
		interactions: () => s.settings.interactions,
		onInteractionsChange: interactions => patch({
			interactions
		}),
		weekStartsOn: () => s.settings.weekStartsOn,
		dayStartHour: () => s.settings.dayStartHour,
		dayEndHour: () => s.settings.dayEndHour,
		interval: () => s.settings.interval,
		snapDuration: () => s.settings.snapDuration,
		eventTooltip: () => s.settings.eventTooltip,
		showDayAddButton: () => s.settings.showDayAddButton,
		offDays: true,
		class: "h-[640px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 pe-2"
	}, EventCalendarNav({
		class: "min-w-0 flex-1"
	}), EventCalendarToolbar(Popover({
		open: () => s.settingsOpen,
		onOpenChange: (open) => {
			// Base UI remounts the popup on every open, so its Tabs start on
			// "View" again; the controlled tab does the same here.
			if (open) {
				s.tab = "view";
				s.settingsBuilt = true;
			}
			s.settingsOpen = open;
		}
	}, PopoverTrigger({
		// Base UI's `render={<Button …/>}` styles the trigger as a Button while
		// it keeps the popover-trigger slot; buttonVariants does the same here.
		class: buttonVariants({
			variant: "outline",
			size: "sm"
		})
	}, lucideIcon("settings-2", Settings2, {
		class: "size-4",
		"aria-hidden": "true"
	}), "Settings"), PopoverContent({
		align: "end",
		sideOffset: 8,
		class: "w-80"
	},
	// Built on first open, so each SelectTrigger is in the page when it looks
	// for the <label for> that names it (and kept, so closing can hand focus
	// back to the trigger).
	// TODO(qrp-shadcdn): SelectTrigger's nameByValue checks too early inside closed overlay content.
	when(() => s.settingsBuilt, () => [Tabs({
		value: [s, "tab"]
	}, TabsList({
		class: "w-full"
	}, TabsTrigger({
		value: "view",
		class: "flex-1"
	}, "View"), when(isTimeGridView, () => TabsTrigger({
		value: "time",
		class: "flex-1"
	}, "Time grid")), TabsTrigger({
		value: "behavior",
		class: "flex-1"
	}, "Behavior"), TabsTrigger({
		value: "region",
		class: "flex-1"
	}, "Region")), TabsContent({
		value: "view",
		class: "flex flex-col gap-3"
	}, SettingsSwitch({
		id: "ec-set-weekends",
		label: "Weekends",
		checked: () => s.settings.viewSettings.weekends ?? true,
		onCheckedChange: weekends => patch({
			viewSettings: {
				...s.settings.viewSettings,
				weekends
			}
		})
	}), SettingsSwitch({
		id: "ec-set-week-numbers",
		label: "Week numbers",
		checked: () => s.settings.viewSettings.weekNumbers ?? false,
		onCheckedChange: weekNumbers => patch({
			viewSettings: {
				...s.settings.viewSettings,
				weekNumbers
			}
		})
	}), SettingsSwitch({
		id: "ec-set-now",
		label: "Now indicator",
		checked: () => s.settings.viewSettings.nowIndicator ?? true,
		onCheckedChange: nowIndicator => patch({
			viewSettings: {
				...s.settings.viewSettings,
				nowIndicator
			}
		})
	}), SettingsSwitch({
		id: "ec-set-off-days",
		label: "Mark off days",
		checked: () => s.settings.viewSettings.offDays ?? false,
		onCheckedChange: offDays => patch({
			viewSettings: {
				...s.settings.viewSettings,
				offDays
			}
		})
	}), SettingsSwitch({
		id: "ec-set-day-add",
		label: "Day add button",
		checked: () => s.settings.showDayAddButton,
		onCheckedChange: showDayAddButton => patch({
			showDayAddButton
		})
	}), SettingsSelect({
		id: "ec-set-week-start",
		label: "Week starts",
		value: () => s.settings.weekStartsOn,
		options: [{
			value: 0,
			label: "Sunday"
		}, {
			value: 1,
			label: "Monday"
		}],
		onValueChange: weekStartsOn => patch({
			weekStartsOn: weekStartsOn
		})
	})), TabsContent({
		value: "time",
		class: "flex flex-col gap-3"
	}, SettingsSelect({
		id: "ec-set-day-start",
		label: "Day starts",
		value: () => s.settings.dayStartHour,
		options: [{
			value: 0,
			label: "00:00"
		}, {
			value: 6,
			label: "06:00"
		}, {
			value: 8,
			label: "08:00"
		}],
		onValueChange: dayStartHour => patch({
			dayStartHour
		})
	}), SettingsSelect({
		id: "ec-set-day-end",
		label: "Day ends",
		value: () => s.settings.dayEndHour,
		options: [{
			value: 18,
			label: "18:00"
		}, {
			value: 20,
			label: "20:00"
		}, {
			value: 24,
			label: "24:00"
		}],
		onValueChange: dayEndHour => patch({
			dayEndHour
		})
	}), SettingsSelect({
		id: "ec-set-interval",
		label: "Grid interval",
		value: () => s.settings.interval,
		options: [{
			value: 30,
			label: "30 min"
		}, {
			value: 60,
			label: "60 min"
		}],
		onValueChange: interval => patch({
			interval
		})
	}), SettingsSelect({
		id: "ec-set-snap",
		label: "Drag snap",
		value: () => s.settings.snapDuration,
		options: [{
			value: 5,
			label: "5 min"
		}, {
			value: 15,
			label: "15 min"
		}, {
			value: 30,
			label: "30 min"
		}],
		onValueChange: snapDuration => patch({
			snapDuration
		})
	})), TabsContent({
		value: "behavior",
		class: "flex flex-col gap-3"
	}, SettingsSwitch({
		id: "ec-set-drag",
		label: "Drag to move",
		checked: () => s.settings.interactions.drag,
		onCheckedChange: drag => patch({
			interactions: {
				...s.settings.interactions,
				drag
			}
		})
	}), SettingsSwitch({
		id: "ec-set-resize",
		label: "Drag to resize",
		checked: () => s.settings.interactions.resize,
		onCheckedChange: resize => patch({
			interactions: {
				...s.settings.interactions,
				resize
			}
		})
	}), SettingsSwitch({
		id: "ec-set-select-slot",
		label: "Drag to create",
		checked: () => s.settings.interactions.selectSlot,
		onCheckedChange: selectSlot => patch({
			interactions: {
				...s.settings.interactions,
				selectSlot
			}
		})
	}), SettingsSwitch({
		id: "ec-set-tooltip",
		label: "Event tooltips",
		checked: () => s.settings.eventTooltip,
		onCheckedChange: eventTooltip => patch({
			eventTooltip
		})
	})), TabsContent({
		value: "region",
		class: "flex flex-col gap-3"
	}, SettingsTextSelect({
		id: "ec-set-language",
		label: "Language",
		value: () => s.settings.localeId,
		options: LOCALES.map(entry => ({
			value: entry.id,
			label: entry.label
		})),
		onValueChange: localeId => patch({
			localeId
		})
	}), SettingsTextSelect({
		id: "ec-set-timezone",
		label: "Time zone",
		value: () => s.settings.timeZoneId,
		options: TIME_ZONES.map(entry => ({
			value: entry.id,
			label: entry.label
		})),
		onValueChange: timeZoneId => patch({
			timeZoneId
		})
	}), el("p", {
		class: "text-muted-foreground text-xs leading-relaxed"
	}, "Language switches the date-fns locale and every UI label. Time zone shifts all event times. Arabic also flips the calendar to right-to-left."))), Button({
		variant: "outline",
		size: "sm",
		class: "mt-4 w-full",
		onclick: () => {
			s.settings = defaults();
		}
	}, "Reset to defaults")]))), Button({
		size: "sm",
		onclick: addEvent
	}, lucideIcon("plus", Plus, {
		class: "size-4",
		"aria-hidden": "true"
	}), "New event"))), EventCalendarContent()))));
}
