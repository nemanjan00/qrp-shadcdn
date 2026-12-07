import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state } from "../index.js";
import { NumberField, NumberFieldGroup, NumberFieldInput, NumberFieldIncrement, NumberFieldDecrement, NumberFieldScrubArea, parseNumber } from "../reui/index.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

const build = (props) => {
	const host = el("div", {}, NumberField(props,
		NumberFieldScrubArea({ label: "Amount" }),
		NumberFieldGroup(NumberFieldDecrement(), NumberFieldInput(), NumberFieldIncrement())));

	document.body.append(host);

	return {
		host,
		input: host.querySelector("[data-slot=number-field-input]"),
		hidden: host.querySelector("input[type=number]"),
		inc: host.querySelector("[data-slot=number-field-increment]"),
		dec: host.querySelector("[data-slot=number-field-decrement]"),
		label: host.querySelector("label")
	};
};

const key = (node, name, extra = {}) => node.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key: name, bubbles: true, cancelable: true }, extra)));

const type = (node, text) => {
	node.value = text;
	node.dispatchEvent(new Event("input", { bubbles: true }));
};

test("NumberField wires ids, renders the value and a hidden number input", async () => {
	const field = build({ defaultValue: 5, min: 0, max: 100, id: "amount" });

	await tick();
	assert.equal(field.input.value, "5");
	assert.equal(field.input.id, "amount");
	assert.equal(field.label.getAttribute("for"), "amount");
	assert.equal(field.inc.getAttribute("aria-controls"), "amount");
	assert.equal(field.hidden.value, "5");
	assert.ok(field.hidden.previousElementSibling.matches("[data-slot=number-field]"));
	field.host.remove();
});

test("keys step by step / largeStep / smallStep and jump to min/max", async () => {
	const seen = [];
	const field = build({ defaultValue: 5, min: 0, max: 100, onValueChange: (value) => seen.push(value) });

	await tick();
	key(field.input, "ArrowUp");
	assert.equal(field.input.value, "6");
	key(field.input, "ArrowUp", { shiftKey: true });
	assert.equal(field.input.value, "16");
	key(field.input, "ArrowDown", { altKey: true });
	assert.equal(field.input.value, "15.9");
	key(field.input, "End");
	assert.equal(field.input.value, "100");
	assert.ok(field.inc.disabled, "increment disables at max");
	assert.equal(field.inc.getAttribute("aria-disabled"), "true");
	key(field.input, "Home");
	assert.equal(field.input.value, "0");
	assert.ok(field.dec.disabled);
	assert.deepEqual(seen, [6, 16, 15.9, 100, 0]);
	field.host.remove();
});

test("typing keeps the text, clamps the value, and blur commits the clamped text", async () => {
	const s = state({ amount: 5 });
	const committed = [];
	const field = build({ value: [s, "amount"], min: 0, max: 100, onValueCommitted: (value) => committed.push(value) });

	await tick();
	type(field.input, "142");
	assert.equal(field.input.value, "142");
	assert.equal(s.amount, 100);
	field.input.dispatchEvent(new FocusEvent("blur"));
	assert.equal(field.input.value, "100");
	assert.deepEqual(committed, [100]);
	type(field.input, "");
	assert.equal(s.amount, null);
	field.input.dispatchEvent(new FocusEvent("blur"));
	assert.equal(s.amount, null);
	s.amount = 7;
	assert.equal(field.input.value, "7", "an outside change shows once typing is done");
	assert.equal(field.hidden.value, "7");
	field.host.remove();
});

test("disallowed characters are blocked: minus when min >= 0, letters", async () => {
	const field = build({ defaultValue: 5, min: 0 });

	await tick();
	assert.equal(key(field.input, "-"), false, "minus prevented");
	assert.equal(key(field.input, "x"), false);
	assert.equal(key(field.input, "7"), true);
	field.host.remove();
});

test("buttons step on click (keyboard activation) and stop at the bounds", async () => {
	const field = build({ defaultValue: 99, max: 100 });

	await tick();
	field.inc.click();
	assert.equal(field.input.value, "100");
	assert.ok(field.inc.disabled);
	field.dec.click();
	assert.equal(field.input.value, "99");
	field.host.remove();
});

test("parseNumber reads grouped and localized numbers", () => {
	assert.equal(parseNumber("1,234.5"), 1234.5);
	assert.equal(parseNumber("1.234,5", "de-DE"), 1234.5);
	assert.equal(parseNumber("-7"), -7);
	assert.equal(parseNumber("abc"), null);
	assert.equal(parseNumber("50%", undefined, { style: "percent" }), 0.5);
});
