import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { DateSelector, createDateSelector, formatDateValue, DEFAULT_DATE_SELECTOR_I18N } from "../reui/index.js";

const tab = (root, label) => root.querySelector(`[data-slot=tabs-trigger][aria-label="${label}"]`);
const buttons = (root, text) => [...root.querySelectorAll("button")].filter((node) => node.textContent.trim() === text);
const field = (root) => root.querySelector("input[data-slot=input]");
const dayButton = (root, iso) => root.querySelector(`[data-date="${iso}"]`);
// A day of the month the calendar opens on (the current one).
const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const thisMonth = (day) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(day)}`;
const shown = (day) => `${pad(now.getMonth() + 1)}/${pad(day)}/${now.getFullYear()}`;

test("formatDateValue covers every period, single and range", () => {
	const may10 = new Date(2025, 4, 10);
	const may12 = new Date(2025, 4, 12);

	assert.equal(formatDateValue({ period: "day", operator: "is", startDate: may10 }), "05/10/2025");
	assert.equal(formatDateValue({ period: "day", operator: "between", startDate: may10, endDate: may12 }, DEFAULT_DATE_SELECTOR_I18N, "dd.MM.yyyy"), "10.05.2025 - 12.05.2025");
	assert.equal(formatDateValue({ period: "month", operator: "is", year: 2025, month: 2 }), "Mar 2025");
	assert.equal(formatDateValue({ period: "quarter", operator: "between", rangeStart: { year: 2024, value: 3 }, rangeEnd: { year: 2025, value: 0 } }), "Q4 2024 - Q1 2025");
	assert.equal(formatDateValue({ period: "half-year", operator: "is", year: 2025, halfYear: 1 }), "H2 2025");
	assert.equal(formatDateValue({ period: "year", operator: "is", year: 2025 }), "2025");
	assert.equal(formatDateValue({ period: "year", operator: "between", rangeStart: { year: 2020, value: 0 }, rangeEnd: { year: 2022, value: 0 } }), "2020 - 2022");
	assert.equal(formatDateValue({ period: "month", operator: "is" }), "");
});

test("createDateSelector: reports on mount, ranges order themselves, a preset operator is fixed", () => {
	const seen = [];
	const selector = createDateSelector({ onChange: (value) => seen.push(value), minYear: 2020, maxYear: 2022 });

	assert.deepEqual(seen.map((value) => [value.period, value.operator]), [["day", "is"]], "onChange once on mount");
	assert.deepEqual(selector.years(), [2020, 2021, 2022]);

	selector.setFilterType("between");
	selector.setPeriodType("month");
	selector.handlePeriodSelect(2022, 5);
	selector.handlePeriodSelect(2021, 1);
	assert.deepEqual(selector.currentValue().rangeStart, { year: 2021, value: 1 });
	assert.deepEqual(selector.currentValue().rangeEnd, { year: 2022, value: 5 });
	assert.ok(selector.isInRange(2021, 11));
	assert.ok(!selector.isInRange(2022, 6));

	selector.handleDayClick(new Date(2025, 0, 9));
	selector.handleDayClick(new Date(2025, 0, 3));
	assert.equal(selector.currentValue().startDate.getDate(), 3, "an earlier end swaps into the start");
	assert.equal(selector.currentValue().endDate.getDate(), 9);

	const preset = createDateSelector({ presetMode: "before" });

	preset.setFilterType("after");
	assert.equal(preset.currentValue().operator, "before");
});

test("DateSelector: operator and period tabs, the day calendar and the month grid", () => {
	const s = state({ value: undefined });
	const node = DateSelector({ value: () => s.value, onChange: (value) => { s.value = value; }, label: "Due date" });

	document.body.append(node);
	assert.equal(node.querySelector("[data-slot=data-selector-label]").textContent, "Due date");
	assert.equal(s.value.period, "day");
	assert.ok(node.querySelector("[data-slot=calendar]"), "day period shows the calendar");
	assert.equal(node.querySelectorAll("table[role=grid]").length, 2, "two months");
	assert.equal(field(node).readOnly, true, "without inputHint the field is read-only");

	dayButton(node, thisMonth(20)).click();
	assert.equal(s.value.startDate.getDate(), 20);
	assert.equal(field(node).value, shown(20));

	tab(node, "between").click();
	assert.equal(s.value.operator, "between");
	assert.equal(s.value.startDate, undefined, "changing the operator clears the selection");
	dayButton(node, thisMonth(5)).click();
	dayButton(node, thisMonth(12)).click();
	assert.equal(field(node).value, `${shown(5)} - ${shown(12)}`);

	tab(node, "Month").click();
	assert.ok(!node.querySelector("[data-slot=calendar]"));
	assert.ok(node.querySelector("[data-slot=scroll-area]"));
	buttons(node, "Mar")[0].click();
	buttons(node, "Jun")[1].click();
	assert.equal(field(node).value, "Mar 2015 - Jun 2016");
	assert.equal(buttons(node, "Mar")[0].getAttribute("data-variant"), "default", "range ends are filled");
	assert.ok(buttons(node, "Dec")[0].className.includes("bg-accent"), "months in between are tinted");

	node.querySelector(".relative > button").click();
	assert.equal(field(node).value, "", "the clear button empties the selection");
	document.body.replaceChildren();
});

test("DateSelector: typed input parses years and quarters; i18n relabels", () => {
	const s = state({ value: undefined });
	const node = DateSelector({
		value: () => s.value,
		onChange: (value) => { s.value = value; },
		inputHint: "Try: 2025, Q4",
		i18n: { periodTypes: { day: "Tag", month: "Monat", quarter: "Quartal", halfYear: "Halbjahr", year: "Jahr" } }
	});
	const input = field(node);

	document.body.append(node);
	assert.ok(tab(node, "Monat"), "period labels come from i18n");

	input.dispatchEvent(new Event("focus"));
	assert.equal(input.placeholder, "Try: 2025, Q4");
	input.value = "Q2 2024";
	input.dispatchEvent(new Event("input", { bubbles: true }));
	assert.equal(s.value.period, "quarter");
	assert.equal(s.value.quarter, 1);
	assert.equal(s.value.year, 2024);
	assert.equal(tab(node, "Quartal").getAttribute("aria-selected"), "true");

	input.value = "2023";
	input.dispatchEvent(new Event("input", { bubbles: true }));
	assert.equal(s.value.period, "year");
	assert.equal(s.value.year, 2023);

	input.value = "nonsense";
	input.dispatchEvent(new Event("input", { bubbles: true }));
	input.dispatchEvent(new Event("blur"));
	assert.equal(input.value, "2023", "an unparsable text falls back to the selection on blur");
	document.body.replaceChildren();
});

test("DateSelector: a [state, key] value binds both ways", () => {
	const s = state({ value: { period: "year", operator: "is", year: 2020 } });
	const node = DateSelector({ value: [s, "value"] });

	document.body.append(node);
	assert.equal(field(node).value, "2020", "the bound value is the initial selection");
	assert.equal(tab(node, "Year").getAttribute("aria-selected"), "true");

	buttons(node, "2022")[0].click();
	assert.equal(s.value.year, 2022, "a pick writes back into the state");

	s.value = { period: "quarter", operator: "is", year: 2021, quarter: 2 };
	assert.equal(field(node).value, "Q3 2021", "a state write replaces the selection");
	document.body.replaceChildren();
});

test("DateSelector: [state, key], defaultValue and onValueChange next to ReUI's onChange", () => {
	const s = state({ due: undefined });
	const bound = DateSelector({ value: [s, "due"] });

	document.body.append(bound);
	assert.equal(s.due.period, "day", "the mount value is written to the bound key");
	dayButton(bound, thisMonth(20)).click();
	assert.equal(s.due.startDate.getDate(), 20);
	document.body.replaceChildren();

	const seen = [];
	const old = [];
	const free = DateSelector({
		defaultValue: { period: "year", operator: "is", year: 2020 },
		onValueChange: (value) => seen.push(value),
		onChange: (value) => old.push(value)
	});

	document.body.append(free);
	assert.equal(field(free).value, "2020", "defaultValue seeds the selection");
	assert.equal(seen.length, 1, "onValueChange once on mount");
	buttons(free, "2021")[0].click();
	assert.equal(seen.at(-1).year, 2021);
	assert.equal(old.length, seen.length, "onChange still called");
	document.body.replaceChildren();
});
