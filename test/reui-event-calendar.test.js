import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mount, state } from "../index.js";
import {
	EventCalendar,
	EventCalendarNav,
	EventCalendarContent,
	EventCalendarToolbar,
	createEventCalendar,
	parseRRuleString,
	formatRRuleString,
	expandRecurrence,
	buildEventIndex
} from "../reui/index.js";

const TZ = "UTC";
const at = (iso) => new Date(iso);

// Children are built inside mount (a thunk): parts built outside any scope
// would own effects (the now-line clock) that dispose() can't reach.
const render = (props, children) => {
	const host = document.createElement("div");

	document.body.append(host);

	const handle = mount(host, () => EventCalendar(Object.assign({ timeZone: TZ }, props), ...(children ? children() : [EventCalendarNav(), EventCalendarContent()])));

	return { host, dispose: () => {
		handle.dispose();
		host.remove();
	} };
};

const slots = (host, slot) => Array.from(host.querySelectorAll(`[data-slot=${slot}]`));

const EVENTS = [
	{ id: "a", title: "Standup", start: at("2026-01-15T09:00:00Z"), end: at("2026-01-15T09:30:00Z") },
	{ id: "b", title: "Offsite", start: at("2026-01-15T00:00:00Z"), end: at("2026-01-17T00:00:00Z"), allDay: true }
];

test("month view renders a 6-week grid, timed chips in cells and all-day bars in the overlay", () => {
	const { host, dispose } = render({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z") });

	assert.equal(slots(host, "event-calendar-month-cell").length, 42);
	assert.equal(slots(host, "event-calendar-title")[0].textContent, "January 2026");
	assert.equal(slots(host, "event-calendar-month-bar-overlay").length, 1);
	assert.deepEqual(slots(host, "event-calendar-event").map((chip) => chip.getAttribute("aria-label")), [
		"Standup, 9:00 AM - 9:30 AM",
		"Offsite, All day"
	]);
	dispose();
});

test("nav steps the period and the api switches views", () => {
	const handle = { api: null };
	const { host, dispose } = render({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z"), setApi: (api) => {
		handle.api = api;
	} });

	slots(host, "event-calendar-nav-next")[0].click();
	assert.equal(slots(host, "event-calendar-title")[0].textContent, "February 2026");
	slots(host, "event-calendar-nav-prev")[0].click();

	handle.api.setView("week");
	assert.equal(host.querySelector("[data-slot=event-calendar-content]").dataset.view, "week");
	assert.equal(slots(host, "event-calendar-day-column").length, 7);
	assert.equal(slots(host, "event-calendar-title")[0].textContent, "January 11 - 17, 2026");

	handle.api.setView("agenda");
	assert.equal(slots(host, "event-calendar-agenda-day").length, 2);
	dispose();
});

test("addEvent / updateEvent / removeEvent re-render, and onEventsChange reports", () => {
	const handle = { api: null };
	const seen = [];
	const { host, dispose } = render({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z"), setApi: (api) => {
		handle.api = api;
	}, onEventsChange: (events) => seen.push(events.length) });

	handle.api.addEvent({ id: "c", title: "Review", start: at("2026-01-20T10:00:00Z"), end: at("2026-01-20T11:00:00Z") });
	assert.ok(slots(host, "event-calendar-event").some((chip) => chip.textContent.includes("Review")));
	handle.api.updateEvent("c", { title: "Design review" });
	assert.ok(slots(host, "event-calendar-event").some((chip) => chip.textContent.includes("Design review")));
	handle.api.removeEvent("c");
	assert.ok(!slots(host, "event-calendar-event").some((chip) => chip.textContent.includes("review")));
	assert.deepEqual(seen, [3, 3, 2]);
	dispose();
});

test("clicking a chip selects it; onEventClick can prevent the selection", () => {
	const clicks = [];
	const { host, dispose } = render({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z") });
	const chip = slots(host, "event-calendar-event")[0];

	chip.click();
	assert.equal(slots(host, "event-calendar-event")[0].getAttribute("aria-pressed"), "true");
	assert.equal(slots(host, "event-calendar-event")[0].getAttribute("data-selected"), "true");
	dispose();

	const other = render({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z"), onEventClick: (occ, e) => {
		clicks.push(occ.event.id);
		e.preventDefault();
	} });

	slots(other.host, "event-calendar-event")[0].click();
	assert.deepEqual(clicks, ["a"]);
	assert.equal(slots(other.host, "event-calendar-event")[0].getAttribute("aria-pressed"), "false");
	other.dispose();
});

test("a thunk-controlled view follows outside state and reports changes", () => {
	const ui = state({ view: "day" });
	const { host, dispose } = render({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z"), view: () => ui.view, onViewChange: (view) => {
		ui.view = view;
	} });

	assert.equal(slots(host, "event-calendar-time-grid")[0].dataset.view, "day");
	assert.equal(slots(host, "event-calendar-title")[0].textContent, "Thursday, January 15, 2026");
	ui.view = "month";
	assert.equal(slots(host, "event-calendar-month-view").length, 1);
	dispose();
});

test("resource view renders one column per leaf resource", () => {
	const { host, dispose } = render({
		defaultEvents: [{ id: "r", title: "Booked", start: at("2026-01-15T10:00:00Z"), end: at("2026-01-15T11:00:00Z"), resourceId: "x" }],
		defaultDate: at("2026-01-15T12:00:00Z"),
		defaultView: "resource",
		resources: [{ id: "x", title: "Room X" }, { id: "g", title: "Group", children: [{ id: "y", title: "Room Y" }] }]
	}, () => [EventCalendarToolbar("tools"), EventCalendarContent()]);

	assert.deepEqual(slots(host, "event-calendar-resource-header").map((node) => node.textContent), ["Room X", "Room Y"]);
	assert.equal(slots(host, "event-calendar-event").length, 1);
	assert.equal(slots(host, "event-calendar-toolbar")[0].className, "flex items-center gap-2");
	dispose();
});

test("findOverlapping and the headless instance", () => {
	const cal = createEventCalendar({ defaultEvents: EVENTS, defaultDate: at("2026-01-15T12:00:00Z"), timeZone: TZ });

	assert.deepEqual(cal.api.findOverlapping({ start: at("2026-01-15T09:15:00Z"), end: at("2026-01-15T10:00:00Z") }).map((o) => o.eventId).sort(), ["a", "b"]);
	assert.equal(cal.api.getOccurrencesForDay(at("2026-01-16T05:00:00Z")).length, 1);
	cal.api.next();
	assert.equal(cal.api.getActiveRange().start.getTime(), at("2026-02-01T00:00:00Z").getTime());
});

test("recurrence: RRULE parsing, round trip and expansion", () => {
	const rule = parseRRuleString("RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;COUNT=4");

	assert.deepEqual(rule, { freq: "weekly", interval: 2, byWeekday: ["MO", "WE"], count: 4 });
	assert.equal(formatRRuleString(rule), "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=MO,WE");

	const event = { id: "r", title: "R", start: at("2026-01-05T09:00:00Z"), end: at("2026-01-05T10:00:00Z"), recurrence: rule };
	const occurrences = expandRecurrence(event, { start: at("2026-01-01T00:00:00Z"), end: at("2026-03-01T00:00:00Z") }, { timeZone: TZ });

	assert.deepEqual(occurrences.map((o) => o.start.toISOString().slice(0, 10)), ["2026-01-05", "2026-01-07", "2026-01-19", "2026-01-21"]);
	assert.throws(() => parseRRuleString("FREQ=HOURLY"), /Unsupported recurrence part/);
});

test("the index packs overlapping timed events into columns", () => {
	const events = [
		{ id: "1", title: "1", start: at("2026-01-15T09:00:00Z"), end: at("2026-01-15T10:00:00Z") },
		{ id: "2", title: "2", start: at("2026-01-15T09:30:00Z"), end: at("2026-01-15T10:30:00Z") }
	];
	const index = buildEventIndex(events, { start: at("2026-01-15T00:00:00Z"), end: at("2026-01-16T00:00:00Z") }, { timeZone: TZ, weekStartsOn: 0 });
	const timed = index.byDay.get("2026-01-15").timed;

	assert.deepEqual(timed.map((s) => [s.column, s.columnCount]), [[0, 2], [1, 2]]);
});

test("the now line renders in single-column views (day, resource) too", () => {
	const day = render({ defaultView: "day", defaultDate: new Date() });

	assert.equal(slots(day.host, "event-calendar-now-indicator").length, 1);
	day.dispose();

	const resource = render({ defaultView: "resource", defaultDate: new Date(), resources: [{ id: "x", title: "Room X" }] });

	assert.equal(slots(resource.host, "event-calendar-now-indicator").length, 1);
	resource.dispose();
});

test("the view switcher labels its menu by its trigger (Radix) and shows the active view", () => {
	const { host, dispose } = render({ defaultView: "week", defaultDate: at("2026-01-15T12:00:00Z") });
	const trigger = slots(host, "event-calendar-view-switcher")[0];

	assert.equal(trigger.textContent, "Week");
	trigger.click();

	const menu = document.querySelector("[data-slot=dropdown-menu-content]");

	assert.equal(menu.getAttribute("aria-labelledby"), trigger.id);
	assert.equal(menu.querySelector("[data-slot=dropdown-menu-label]").hasAttribute("aria-hidden"), false, "the label is not hidden");
	assert.ok(Array.from(menu.querySelectorAll("[role=menuitem]")).some((item) => item.dataset.active === "true" && item.textContent.startsWith("Week")));
	dispose();
});

test("state props follow controllable(): a plain value seeds, setApi receives the api", () => {
	const views = [];
	const received = [];
	const { host, dispose } = render({
		view: "month",
		onViewChange: (view) => views.push(view),
		defaultDate: at("2026-01-15T12:00:00Z"),
		setApi: (api) => received.push(api)
	});

	assert.equal(received.length, 1);
	received[0].setView("week");
	assert.deepEqual(views, ["week"]);
	assert.equal(host.querySelector("[data-slot=event-calendar-content]").getAttribute("data-view"), "week", "a plain value is only the start");
	received[0].setView("week");
	assert.deepEqual(views, ["week"], "an unchanged write is skipped");
	dispose();
});
