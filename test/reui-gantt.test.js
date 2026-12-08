import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mount, state } from "../index.js";
import {
	Gantt,
	GanttNav,
	GanttView,
	ganttLib,
	getGanttDateRange,
	stepGanttDate,
	reorderResources,
	mergeGanttI18n,
	resolveTimelineLines,
	createGanttState
} from "../reui/gantt.js";

const TZ = "UTC";
const at = (iso) => new Date(iso);
const iso = (date) => new Date(date.getTime()).toISOString();

const RESOURCES = [
	{ id: "design", title: "Design", children: [{ id: "wireframes", title: "Wireframes" }, { id: "visual", title: "Visual design" }] },
	{ id: "qa", title: "QA" }
];

const EVENTS = [
	{ id: "a", title: "Wireframes", start: at("2026-01-05T00:00:00Z"), end: at("2026-01-08T00:00:00Z"), allDay: true, resourceId: "wireframes", progress: 50 },
	{ id: "b", title: "Visual", start: at("2026-01-12T00:00:00Z"), end: at("2026-01-15T00:00:00Z"), allDay: true, resourceId: "visual" }
];

// Parts are built inside mount (a thunk) so dispose() reaches their effects.
const render = (props, children) => {
	const host = document.createElement("div");

	document.body.append(host);

	const handle = mount(host, () => Gantt(Object.assign({
		timeZone: TZ,
		defaultDate: at("2026-01-15T12:00:00Z"),
		defaultScale: "month",
		resources: RESOURCES,
		defaultEvents: EVENTS
	}, props), ...(children ? children() : [GanttNav(), GanttView()])));

	return { host, dispose: () => {
		handle.dispose();
		host.remove();
	} };
};

const slots = (host, slot) => Array.from(host.querySelectorAll(`[data-slot=${slot}]`));
const title = (host) => slots(host, "gantt-title")[0].textContent;
const rowIds = (host) => slots(host, "gantt-tree-pane")[0] ? Array.from(slots(host, "gantt-tree-pane")[0].querySelectorAll("[data-slot=gantt-row-group]"))
	.map((row) => row.getAttribute("data-gantt-row-id")) : [];

test("Gantt renders the nav, the resource tree and one bar per event", () => {
	const { host, dispose } = render({});

	assert.equal(title(host), "January 2026");
	assert.deepEqual(rowIds(host), ["design", "wireframes", "visual", "qa"]);
	assert.equal(slots(host, "gantt-view")[0].getAttribute("data-scale"), "month");

	const labels = slots(host, "gantt-bar").map((bar) => bar.getAttribute("aria-label"));

	assert.ok(labels.some((label) => label.startsWith("Wireframes, Jan 5 - Jan 7, 2026") && label.includes("50% complete")));
	assert.ok(labels.some((label) => label.startsWith("Visual, Jan 12 - Jan 14, 2026")));
	dispose();
});

test("nav buttons step the period and the api changes scale and events", () => {
	const handle = { api: null };
	const { host, dispose } = render({ setApi: (api) => {
		handle.api = api;
	} });

	slots(host, "gantt-nav-next")[0].click();
	assert.equal(title(host), "February 2026");
	slots(host, "gantt-nav-prev")[0].click();
	slots(host, "gantt-nav-prev")[0].click();
	assert.equal(title(host), "December 2025");

	handle.api.today();
	handle.api.setScale("year");
	assert.equal(slots(host, "gantt-view")[0].getAttribute("data-scale"), "year");
	assert.equal(title(host), "2026");

	handle.api.addEvent({ id: "c", title: "Regression", start: at("2026-01-20T00:00:00Z"), end: at("2026-01-22T00:00:00Z"), allDay: true, resourceId: "qa" });
	assert.equal(handle.api.getEvents().length, 3);
	handle.api.removeEvent("a");
	assert.deepEqual(handle.api.getEvents().map((event) => event.id), ["b", "c"]);
	dispose();
});

test("a group row collapses and expands its children", () => {
	const collapsed = [];
	const { host, dispose } = render({ onCollapsedGroupsChange: (ids) => collapsed.push(ids) });
	const toggle = () => host.querySelector("[data-slot=gantt-tree-cell] button[aria-label=Design]");

	assert.equal(toggle().getAttribute("aria-expanded"), "true");
	toggle().click();
	assert.deepEqual(rowIds(host), ["design", "qa"]);
	assert.equal(toggle().getAttribute("aria-expanded"), "false");
	toggle().click();
	assert.deepEqual(rowIds(host), ["design", "wireframes", "visual", "qa"]);
	assert.deepEqual(collapsed, [["design"], []]);
	dispose();
});

test("clicking a bar selects it and a row checkbox toggles the row", () => {
	const selections = [];
	const rows = [];
	const { host, dispose } = render({
		onSelectionChange: (selection) => selections.push(selection.eventKeys.length),
		onSelectedRowsChange: (ids) => rows.push(ids)
	});
	const bar = () => slots(host, "gantt-bar").find((node) => node.getAttribute("aria-label").startsWith("Visual,"));

	bar().click();
	assert.equal(bar().getAttribute("data-selected"), "true");
	assert.deepEqual(selections, [1]);

	const checkbox = slots(host, "gantt-row-checkbox")[0];

	checkbox.click();
	assert.equal(checkbox.getAttribute("aria-checked"), "true");
	assert.deepEqual(rows, [["wireframes"]]);
	dispose();
});

test("onEventUpdate adjusts an api timing change", () => {
	const handle = { api: null };
	const seen = [];
	const { dispose } = render({
		setApi: (api) => {
			handle.api = api;
		},
		onEventUpdate: (update) => {
			seen.push(update.source);

			return { end: at("2026-01-20T00:00:00Z") };
		}
	});

	handle.api.updateEvent("b", { start: at("2026-01-13T00:00:00Z") });
	assert.deepEqual(seen, ["api"]);
	assert.equal(iso(handle.api.getEvent("b").start), "2026-01-13T00:00:00.000Z");
	assert.equal(iso(handle.api.getEvent("b").end), "2026-01-20T00:00:00.000Z");
	dispose();
});

test("controlled resources re-render the tree", async() => {
	const { state } = await import("../index.js");
	const s = state({ resources: RESOURCES });
	const { host, dispose } = render({ resources: () => s.resources });

	s.resources = reorderResources(s.resources, "qa", null, 0);
	assert.deepEqual(rowIds(host), ["qa", "design", "wireframes", "visual"]);
	dispose();
});

test("range, step and i18n helpers", () => {
	const range = getGanttDateRange("week", at("2026-01-15T12:00:00Z"), { timeZone: TZ, weekStartsOn: 1 });

	assert.equal(iso(range.activeRange.start), "2026-01-12T00:00:00.000Z");
	assert.equal(iso(range.activeRange.end), "2026-01-19T00:00:00.000Z");

	const quarter = getGanttDateRange("quarter", at("2026-02-10T00:00:00Z"), { timeZone: TZ, weekStartsOn: 0 });

	assert.equal(iso(quarter.activeRange.start), "2026-01-01T00:00:00.000Z");
	assert.equal(iso(quarter.visibleRange.start), "2025-12-28T00:00:00.000Z");
	assert.equal(iso(stepGanttDate("quarter", at("2026-01-15T00:00:00Z"), -1, { timeZone: TZ })), "2025-10-15T00:00:00.000Z");

	const i18n = mergeGanttI18n({ labels: { today: "Heute", scales: { month: "Monat" } } });

	assert.equal(i18n.labels.today, "Heute");
	assert.equal(i18n.labels.scales.month, "Monat");
	assert.equal(i18n.labels.scales.week, "Week");
	assert.deepEqual(resolveTimelineLines("vertical"), { vertical: "solid", horizontal: null });
	assert.deepEqual(resolveTimelineLines({ horizontal: "dashed" }), { vertical: "solid", horizontal: "dashed" });
});

test("reorderResources moves a node and refuses a move into itself", () => {
	const moved = reorderResources(RESOURCES, "visual", "design", 0);

	assert.deepEqual(moved[0].children.map((node) => node.id), ["visual", "wireframes"]);
	assert.equal(reorderResources(RESOURCES, "design", "wireframes", 0), null);
});

test("off days and recurrence through ganttLib", () => {
	assert.equal(ganttLib.resolveOffDay(at("2026-01-17T12:00:00Z"), TZ, true), true);
	assert.equal(ganttLib.resolveOffDay(at("2026-01-16T12:00:00Z"), TZ, { dates: [at("2026-01-16T00:00:00Z")] }), true);
	assert.equal(ganttLib.resolveOffDay(at("2026-01-15T12:00:00Z"), TZ, true), false);

	const rule = ganttLib.parseRRuleString("RRULE:FREQ=WEEKLY;COUNT=3");

	assert.equal(rule.freq, "weekly");
	assert.equal(rule.count, 3);

	const occurrences = ganttLib.expandRecurrence({ id: "r", title: "Sync", start: at("2026-01-05T09:00:00Z"), end: at("2026-01-05T10:00:00Z"), recurrence: rule },
		{ start: at("2026-01-01T00:00:00Z"), end: at("2026-02-01T00:00:00Z") }, { timeZone: TZ });

	assert.equal(occurrences.length, 3);
});

test("[state, key] bindings drive scale, collapsed groups and row selection both ways", () => {
	const s = state({ scale: "month", collapsed: [], rows: [] });
	const { host, dispose } = render({ scale: [s, "scale"], collapsedGroups: [s, "collapsed"], selectedRows: [s, "rows"] });

	try {
		assert.equal(slots(host, "gantt-view")[0].getAttribute("data-scale"), "month");
		s.scale = "year";
		assert.equal(slots(host, "gantt-view")[0].getAttribute("data-scale"), "year");

		host.querySelector("[data-slot=gantt-tree-cell] button[aria-label=Design]").click();
		assert.deepEqual([...s.collapsed], ["design"]);
		assert.deepEqual(rowIds(host), ["design", "qa"]);
		s.collapsed = [];
		assert.deepEqual(rowIds(host), ["design", "wireframes", "visual", "qa"]);

		slots(host, "gantt-row-checkbox")[0].click();
		assert.deepEqual([...s.rows], ["wireframes"]);
		s.rows = [];
		assert.equal(slots(host, "gantt-row-checkbox")[0].getAttribute("aria-checked"), "false");

		slots(host, "gantt-nav-next")[0].click();
		assert.equal(title(host), "2027");
	} finally {
		dispose();
	}
});

test("createGanttState works headless", () => {
	const gantt = createGanttState({ timeZone: TZ, defaultScale: "week", defaultDate: at("2026-01-15T00:00:00Z"), defaultEvents: EVENTS });

	gantt.api.next();
	assert.equal(iso(gantt.getState().activeRange.start), "2026-01-18T00:00:00.000Z");
	assert.equal(gantt.api.getOccurrences({ start: at("2026-01-01T00:00:00Z"), end: at("2026-01-31T00:00:00Z") }).length, 2);
});

test("the splitter resizes the tree panel from the keyboard", () => {
	const widths = [];
	const { host, dispose } = render({ treePanel: { width: 240, onWidthChange: (width) => widths.push(width) } });
	const splitter = slots(host, "gantt-splitter")[0];

	splitter.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
	splitter.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
	splitter.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
	assert.deepEqual(widths, [224, 240, 256]);
	dispose();
});
