// Ported from ReUI's c-event-calendar-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, buttonVariants, Card, CardContent, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Field, FieldGroup, FieldLabel, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, cn } from "@nemanjan00/qrp-shadcdn";
import { EventCalendar, EventCalendarContent, EventCalendarNav, EventCalendarToolbar } from "@nemanjan00/qrp-shadcdn/reui";
import { Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addDays, addMinutes, differenceInMinutes, format, setHours, startOfDay, startOfWeek } from "date-fns";
const COLORS = [{
	value: "var(--color-blue-500)",
	label: "Blue"
}, {
	value: "var(--color-violet-500)",
	label: "Violet"
}, {
	value: "var(--color-emerald-500)",
	label: "Emerald"
}, {
	value: "var(--color-amber-500)",
	label: "Amber"
}, {
	value: "var(--color-rose-500)",
	label: "Rose"
}];
const START_HOURS = Array.from({
	length: 13
}, (_, i) => i + 7); // 7:00 - 19:00
const DURATIONS = [{
	value: 30,
	label: "30 min"
}, {
	value: 60,
	label: "1 hour"
}, {
	value: 90,
	label: "1.5 hours"
}, {
	value: 120,
	label: "2 hours"
}];

/** The one dialog is a create form when `id` is null and an edit form
 *  otherwise - a single working copy the calendar clicks seed. */

function buildEvents(anchor) {
	const week = startOfWeek(startOfDay(anchor), {
		weekStartsOn: 0
	});
	const at = (dayOffset, hour) => setHours(addDays(week, dayOffset), hour);
	return [{
		id: "kickoff",
		title: "Project kickoff",
		start: at(1, 10),
		end: at(1, 11),
		color: COLORS[0].value
	}, {
		id: "1on1",
		title: "1:1 with Mia",
		start: at(2, 14),
		end: at(2, 15),
		color: COLORS[1].value
	}, {
		id: "review",
		title: "Design review",
		start: at(4, 11),
		end: at(4, 12),
		color: COLORS[2].value
	}, {
		id: "standup",
		title: "Team standup",
		start: at(3, 9),
		end: addMinutes(at(3, 9), 30),
		color: COLORS[3].value
	}, {
		id: "interview",
		title: "Candidate interview",
		start: at(5, 13),
		end: at(5, 14),
		color: COLORS[4].value
	}, {
		id: "retro",
		title: "Sprint retro",
		start: at(5, 16),
		end: at(5, 17),
		color: COLORS[1].value
	}];
}
export default function Pattern() {
	const events = buildEvents(new Date());
	const apiRef = { current: null };
	const counter = { current: 0 };
	const s = state({
		open: false,
		draft: null
	});
	// Seed a blank create draft for a given day - shared by the empty-slot click
	// and the header "Add event" button.
	const seedCreate = date => {
		s.draft = {
			id: null,
			title: "",
			date: startOfDay(date),
			startHour: 9,
			duration: 60,
			allDay: false,
			color: COLORS[0].value
		};
		s.open = true;
	};

	// Empty slot → create draft. Month cells report allDay with no `end`, so the
	// form starts as a sensible timed event the user can adjust.
	const openCreate = slot => seedCreate(slot.date);

	// Event click → seed an edit draft from the event itself (source of truth).
	const openEdit = occurrence => {
		const event = occurrence.event;
		s.draft = {
			id: event.id,
			title: event.title,
			date: startOfDay(event.start),
			startHour: event.start.getHours(),
			duration: Math.max(30, differenceInMinutes(event.end, event.start)),
			allDay: event.allDay ?? false,
			color: event.color ?? COLORS[0].value
		};
		s.open = true;
	};
	const save = () => {
		const api = apiRef.current;
		if (!api || !s.draft || !s.draft.title.trim()) return;
		const start = s.draft.allDay ? s.draft.date : setHours(s.draft.date, s.draft.startHour);
		const end = s.draft.allDay ? addDays(s.draft.date, 1) : addMinutes(start, s.draft.duration);
		const patch = {
			title: s.draft.title.trim(),
			start,
			end,
			allDay: s.draft.allDay,
			color: s.draft.color
		};
		if (s.draft.id === null) {
			api.addEvent({
				id: `evt-${counter.current++}`,
				...patch
			});
		} else {
			api.updateEvent(s.draft.id, patch);
		}
		s.open = false;
	};
	const remove = () => {
		const api = apiRef.current;
		if (!api || !s.draft?.id) return;
		api.removeEvent(s.draft.id);
		s.open = false;
	};
	// The dialog's content is built once (a qrp Dialog moves its content node in
	// and out on open), so it reads the draft through thunks; BLANK stands in
	// before the first click seeds one.
	const BLANK = { id: null, title: "", date: startOfDay(new Date()), startHour: 9, duration: 60, allDay: false, color: COLORS[0].value };
	const draft = () => s.draft || BLANK;
	const isEdit = () => draft().id != null;
	const patchDraft = (patch) => {
		s.draft = { ...draft(), ...patch };
	};
	return el("div", {
		class: "w-full p-4"
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		class: "p-0"
	}, EventCalendar({
		defaultEvents: events,
		defaultView: "month",
		apiRef: apiRef,
		onSlotClick: openCreate,
		onEventClick: (occurrence, e) => {
			// open the editor instead of the built-in selection tint
			e.preventDefault();
			// blur: see the "Add event" button below
			e.currentTarget.blur();
			openEdit(occurrence);
		},
		interactions: {
			drag: true,
			resize: true,
			selectSlot: false
		},
		class: "h-[640px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 pe-2"
	}, EventCalendarNav({
		class: "min-w-0 flex-1"
	}), EventCalendarToolbar(Button({
		size: "sm",
		// Base UI's Dialog hands focus back only to its own DialogTrigger, and
		// this one opens without one; qrp-shadcdn's returns it to whatever was
		// focused before. Blur first so closing leaves focus where ReUI does.
		// TODO(qrp-shadcdn): Dialog option to skip focus return when opened without a trigger.
		onclick: (e) => {
			e.currentTarget.blur();
			seedCreate(new Date());
		}
	}, lucideIcon("plus", Plus, {
		class: "size-4",
		"aria-hidden": "true"
	}), "Add event"))), EventCalendarContent()))), Dialog({
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		}
	}, DialogContent({
		class: "sm:max-w-sm"
	}, DialogHeader(DialogTitle(() => (isEdit() ? "Edit event" : "New event")), DialogDescription(() => format(draft().date, "EEEE, MMMM d, yyyy"))), FieldGroup(Field(FieldLabel({
		for: "ec-crud-title"
	}, "Title"), Input({
		id: "ec-crud-title",
		placeholder: "Add a title",
		value: () => draft().title,
		autofocus: true,
		oninput: e => patchDraft({ title: e.target.value })
	})), Field(FieldLabel("Color"), el("div", {
		class: "flex gap-2"
	}, COLORS.map(color => el("button", {
		type: "button",
		"aria-label": color.label,
		"aria-pressed": () => String(draft().color === color.value),
		onclick: () => patchDraft({ color: color.value }),
		style: {
			backgroundColor: color.value
		},
		class: () => cn("ring-offset-background size-6 rounded-full transition", draft().color === color.value && "ring-ring ring-2 ring-offset-2")
	})))),
	// Built on open, not with the (still detached) content: SelectTrigger names
	// itself by its value unless a <label for> points at it, and it can only
	// see that label once it is in the page.
	// TODO(qrp-shadcdn): SelectTrigger's nameByValue checks too early inside closed overlay content.
	when(() => s.open && !draft().allDay, () => el("div", {
		class: "grid grid-cols-2 gap-3"
	}, Field(FieldLabel({
		for: "ec-crud-start"
	}, "Start"), Select({
		value: () => String(draft().startHour),
		onValueChange: value => patchDraft({ startHour: Number(value) })
	}, SelectTrigger({
		id: "ec-crud-start",
		size: "sm"
	}, SelectValue(() => `${String(draft().startHour).padStart(2, "0")}:00`)), SelectContent(START_HOURS.map(hour => SelectItem({
		value: String(hour)
	}, `${String(hour).padStart(2, "0")}:00`))))), Field(FieldLabel({
		for: "ec-crud-duration"
	}, "Duration"), Select({
		value: () => String(draft().duration),
		onValueChange: value => patchDraft({ duration: Number(value) })
	}, SelectTrigger({
		id: "ec-crud-duration",
		size: "sm"
	}, SelectValue(() => DURATIONS.find(d => d.value === draft().duration)?.label ?? `${draft().duration} min`)), SelectContent(DURATIONS.map(option => SelectItem({
		value: String(option.value)
	}, option.label))))))), Field({
		orientation: "horizontal"
	}, FieldLabel({
		for: "ec-crud-allday",
		class: "font-normal"
	}, "All day"), Switch({
		id: "ec-crud-allday",
		checked: () => draft().allDay,
		onCheckedChange: allDay => patchDraft({ allDay })
	}))), DialogFooter({
		class: "sm:justify-between"
	}, when(isEdit, () => Button({
		variant: "ghost",
		size: "sm",
		class: "text-destructive hover:text-destructive",
		onclick: remove
	}, "Delete"), () => el("span", {})), el("div", {
		class: "flex gap-2"
	// Base UI's `render={<Button …/>}` styles the close as a Button while it
	// keeps the dialog-close slot; buttonVariants does the same here.
	}, DialogClose({
		class: buttonVariants({
			variant: "outline",
			size: "sm"
		})
	}, "Cancel"), Button({
		size: "sm",
		onclick: save,
		disabled: () => !draft().title.trim()
	}, () => (isEdit() ? "Save changes" : "Create event")))))));
}
