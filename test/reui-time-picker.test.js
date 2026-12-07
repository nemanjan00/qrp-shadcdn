import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state } from "../index.js";
import {
	TimePicker,
	TimePickerColumns,
	TimePickerPanel,
	formatTimeValue,
	parseTimeInput,
	parseTimeValue
} from "../reui/index.js";

const mount = (...nodes) => {
	const root = el("div", {}, ...nodes);

	document.body.append(root);

	return root;
};

const lists = (root) => Array.from(root.querySelectorAll("[data-slot=time-picker-column-list]"));
const selected = (list) => {
	const option = list.querySelector("[aria-selected=true]");

	return option ? option.textContent : null;
};
const press = (target, key, extra) => target.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key, bubbles: true, cancelable: true }, extra)));

test("parseTimeValue, formatTimeValue and parseTimeInput round-trip times", () => {
	assert.deepEqual(parseTimeValue("14:05"), { hour: 14, minute: 5, second: 0 });
	assert.deepEqual(parseTimeValue("09:30:15"), { hour: 9, minute: 30, second: 15 });
	assert.equal(parseTimeValue("25:00"), null);
	assert.equal(parseTimeValue(null), null);
	assert.equal(formatTimeValue({ hour: 9, minute: 5, second: 7 }), "09:05");
	assert.equal(formatTimeValue({ hour: 9, minute: 5, second: 7 }, "second"), "09:05:07");
	assert.deepEqual(parseTimeInput("2:30 pm", { hourCycle: 12 }), { hour: 14, minute: 30, second: 0 });
	assert.deepEqual(parseTimeInput("0930"), { hour: 9, minute: 30, second: 0 });
	assert.equal(parseTimeInput("nonsense"), null);
});

test("an inline panel shows a column per unit with the value selected", () => {
	const root = mount(TimePicker({ defaultValue: "09:15", "aria-label": "Start" }, TimePickerPanel(TimePickerColumns())));
	const [hours, minutes] = lists(root);

	assert.equal(lists(root).length, 2, "minute granularity: hour and minute");
	assert.equal(hours.getAttribute("role"), "listbox");
	assert.equal(selected(hours), "09");
	assert.equal(selected(minutes), "15");
	root.remove();
});

test("arrow keys, Home, End and PageDown pick in a column and write a [state, key] tuple", () => {
	const s = state({ time: "09:15" });
	const seen = [];
	const root = mount(TimePicker({ value: [s, "time"], onValueChange: (value) => seen.push(value) }, TimePickerPanel(TimePickerColumns())));
	const [hours, minutes] = lists(root);

	press(hours, "ArrowDown");
	assert.equal(s.time, "10:15");
	press(hours, "ArrowUp");
	press(hours, "ArrowUp");
	assert.equal(s.time, "08:15");
	press(hours, "End");
	assert.equal(s.time, "23:15");
	press(hours, "Home");
	assert.equal(s.time, "00:15");
	press(hours, "PageDown");
	assert.equal(s.time, "05:15");
	press(minutes, "ArrowDown");
	assert.equal(s.time, "05:16");
	assert.equal(selected(minutes), "16");
	assert.deepEqual(seen, ["10:15", "09:15", "08:15", "23:15", "00:15", "05:15", "05:16"]);

	s.time = "18:40";
	assert.equal(selected(hours), "18", "follows the state from outside");
	root.remove();
});

test("typing digits jumps to the option, and two quick digits read as one number", () => {
	const s = state({ time: "09:00" });
	const root = mount(TimePicker({ value: [s, "time"], minuteStep: 15 }, TimePickerPanel(TimePickerColumns())));
	const [hours, minutes] = lists(root);

	press(hours, "1");
	assert.equal(s.time, "01:00");
	press(hours, "4");
	assert.equal(s.time, "14:00", "1 then 4 is 14");
	press(minutes, "3");
	assert.equal(s.time, "14:30", "3 on a 15 minute step reaches 30");
	root.remove();
});

test("a 12-hour picker adds an AM/PM column that a and p switch", () => {
	const s = state({ time: "14:45" });
	const root = mount(TimePicker({ value: [s, "time"], hourCycle: 12 }, TimePickerPanel(TimePickerColumns())));
	const columns = lists(root);

	assert.equal(columns.length, 3);
	assert.equal(selected(columns[0]), "02");
	press(columns[2], "a");
	assert.equal(s.time, "02:45");
	press(columns[2], "p");
	assert.equal(s.time, "14:45");
	root.remove();
});

test("min, max and a disabled picker keep the value where it is", () => {
	const s = state({ time: "10:00" });
	const root = mount(TimePicker({ value: [s, "time"], min: "09:00", max: "11:00" }, TimePickerPanel(TimePickerColumns())));
	const [hours] = lists(root);

	press(hours, "ArrowDown");
	assert.equal(s.time, "11:00");
	press(hours, "ArrowDown");
	assert.equal(s.time, "11:00", "12:00 is past max");
	root.remove();

	const locked = state({ time: "10:00" });
	const disabledRoot = mount(TimePicker({ value: [locked, "time"], disabled: true }, TimePickerPanel(TimePickerColumns())));

	press(lists(disabledRoot)[0], "ArrowDown");
	assert.equal(locked.time, "10:00");
	disabledRoot.remove();
});

test("the default picker is a trigger that opens a popover of columns", () => {
	const s = state({ open: false });
	const root = mount(TimePicker({ defaultValue: "08:30", open: [s, "open"], "aria-label": "Alarm" }));
	const trigger = root.querySelector("[data-slot=time-picker-trigger]");

	assert.ok(trigger !== null);
	assert.equal(root.querySelector("[data-slot=time-picker-value]").textContent, "08:30");
	assert.equal(document.querySelector("[data-slot=time-picker-columns]"), null);

	trigger.click();
	assert.equal(s.open, true);
	assert.ok(document.querySelector("[data-slot=time-picker-columns]") !== null);

	s.open = false;
	root.remove();
});
