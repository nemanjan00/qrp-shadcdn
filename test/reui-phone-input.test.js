import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { PhoneInput } from "../reui/index.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

const mount = (props) => {
	const root = PhoneInput(props);

	document.body.append(root);

	return {
		root,
		trigger: root.querySelector("[data-slot=combobox-trigger]"),
		tel: root.querySelector("input[type=tel]"),
		hidden: root.querySelector("input[aria-hidden=true]"),
		label: () => root.querySelector(".sr-only").textContent,
		popup: () => document.querySelector("[data-slot=combobox-content]"),
		search: () => document.querySelector("[data-slot=combobox-content] input")
	};
};

const type = (node, text) => {
	node.value = text;
	node.dispatchEvent(new Event("input", { bubbles: true }));
};

const key = (node, name) => node.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

test("an E.164 value picks its country and shows international format", () => {
	const field = mount({ value: "+31612345678", defaultCountry: "NL", placeholder: "Enter phone number" });

	assert.equal(field.tel.value, "+31 6 12345678");
	assert.equal(field.hidden.value, "NL");
	assert.equal(field.label(), "Netherlands");
	assert.ok(field.root.classList.contains("PhoneInput"));
	assert.equal(field.tel.getAttribute("placeholder"), "Enter phone number");
	field.root.remove();
});

test("typing formats national digits and emits E.164; typing +44 switches country", () => {
	const seen = [];
	const field = mount({ defaultCountry: "FR", onChange: (value) => seen.push(value) });

	type(field.tel, "0612345678");
	assert.equal(field.tel.value, "06 12 34 56 78");
	assert.equal(seen[seen.length - 1], "+33612345678");
	type(field.tel, "+442079460958");
	assert.equal(field.tel.value, "+44 20 7946 0958");
	assert.equal(field.hidden.value, "GB");
	type(field.tel, "");
	assert.equal(seen[seen.length - 1], "");
	field.root.remove();
});

test("defaultValue seeds an uncontrolled input; onValueChange and onChange both fire", () => {
	const values = [];
	const aliased = [];
	const field = mount({ defaultValue: "+31612345678", onValueChange: (value) => values.push(value), onChange: (value) => aliased.push(value) });

	assert.equal(field.tel.value, "+31 6 12345678");
	assert.equal(field.hidden.value, "NL");
	type(field.tel, "+3161234567");
	assert.equal(values[values.length - 1], "+3161234567");
	assert.deepEqual(aliased, values);
	assert.equal(field.tel.value, "+31 6 1234567");
	field.root.remove();
});

test("a [state, key] value is written and an outside change resets the input", () => {
	const s = state({ phone: "+12125551234" });
	const field = mount({ value: [s, "phone"] });

	assert.equal(field.tel.value, "+1 212 555 1234");
	type(field.tel, "+1212555123");
	assert.equal(s.phone, "+1212555123");
	s.phone = "+4930123456";
	assert.equal(field.hidden.value, "DE");
	assert.equal(field.tel.value, "+49 30 123456");
	field.root.remove();
});

test("the country list filters, navigates with arrows and selects with Enter", async () => {
	const countries = [];
	const field = mount({ onCountryChange: (country) => countries.push(country) });

	field.trigger.click();
	await tick();
	assert.equal(field.trigger.getAttribute("aria-expanded"), "true");
	assert.ok(document.activeElement === field.search());
	assert.equal(field.popup().querySelectorAll("[data-slot=combobox-item]").length, 245);
	type(field.search(), "neth");
	await tick();
	const rows = field.popup().querySelectorAll("[data-slot=combobox-item]");

	assert.equal(rows.length, 1);
	key(field.search(), "ArrowDown");
	assert.ok(rows[0].hasAttribute("data-highlighted"));
	assert.equal(field.search().getAttribute("aria-activedescendant"), rows[0].id);
	key(field.search(), "Enter");
	await tick();
	assert.equal(field.trigger.getAttribute("aria-expanded"), "false");
	assert.equal(field.hidden.value, "NL");
	assert.deepEqual(countries, ["NL"]);
	assert.ok(document.activeElement === field.tel);
	type(field.tel, "612345678");
	assert.equal(field.tel.value, "612345678");
	field.root.remove();
});

test("an empty search shows the empty state", async () => {
	const field = mount({});

	field.trigger.click();
	await tick();
	type(field.search(), "zzz");
	await tick();
	assert.equal(field.popup().querySelector("[data-slot=combobox-empty]").textContent, "No country found.");
	assert.ok(field.popup().hasAttribute("data-empty"));
	field.trigger.click();
	field.root.remove();
});

test("disabled disables the trigger and the input", () => {
	const field = mount({ disabled: true });

	assert.ok(field.trigger.disabled);
	assert.ok(field.tel.disabled);
	assert.ok(field.root.classList.contains("PhoneInput--disabled"));
	field.root.remove();
});
