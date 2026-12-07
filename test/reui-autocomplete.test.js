import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import {
	Autocomplete, AutocompleteInput, AutocompleteContent, AutocompleteEmpty, AutocompleteList, AutocompleteItem,
	AutocompleteGroup, AutocompleteGroupLabel, AutocompleteCollection, AutocompleteStatus, AutocompleteValue
} from "../reui/index.js";

const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
const keydown = (target, key) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const slot = (name) => document.querySelector(`[data-slot=${name}]`);
const slots = (name) => [...document.querySelectorAll(`[data-slot=${name}]`)];
const type = (input, text) => {
	input.value = text;
	input.dispatchEvent(new Event("input", { bubbles: true }));
};
const texts = (nodes) => nodes.map((node) => node.textContent);
const highlighted = () => slots("autocomplete-item").filter((node) => node.hasAttribute("data-highlighted"));

const items = [{ id: "1", value: "Feature" }, { id: "2", value: "Fix" }, { id: "3", value: "Bug" }, { id: "4", value: "component: Field" }];

const basic = (props = {}, inputProps = {}) => Autocomplete(Object.assign({ items }, props),
	AutocompleteInput(Object.assign({ placeholder: "Search items" }, inputProps)),
	AutocompleteContent(
		AutocompleteEmpty("No items found."),
		AutocompleteList((item) => AutocompleteItem({ value: item.value }, item.value))));

test("Autocomplete: typing opens a filtered list; arrows move, Enter fills the input and closes", async () => {
	const s = state({ text: "" });

	document.body.append(basic({ value: [s, "text"] }));

	const input = slot("autocomplete-input");

	assert.equal(input.getAttribute("role"), "combobox");
	assert.equal(input.getAttribute("aria-expanded"), "false");
	assert.ok(!slot("autocomplete-portal"), "closed: nothing portaled");

	type(input, "fi");
	await tick();
	assert.equal(s.text, "fi");
	assert.ok(slot("autocomplete-portal"), "typing opens the popup");
	assert.equal(input.getAttribute("aria-expanded"), "true");
	assert.equal(input.getAttribute("aria-controls"), slot("autocomplete-list").id);
	assert.deepEqual(texts(slots("autocomplete-item")), ["Fix", "component: Field"], "case-insensitive contains");
	assert.equal(slot("autocomplete-empty").textContent, "", "Empty stays empty while something matches");
	assert.equal(highlighted().length, 0, "no highlight without autoHighlight");

	keydown(input, "ArrowDown");
	keydown(input, "ArrowDown");
	assert.deepEqual(texts(highlighted()), ["component: Field"]);
	assert.equal(input.getAttribute("aria-activedescendant"), highlighted()[0].id);
	keydown(input, "ArrowDown");
	assert.equal(highlighted().length, 0, "past the end the highlight returns to the input");

	keydown(input, "ArrowUp");
	keydown(input, "Enter");
	assert.equal(s.text, "component: Field");
	assert.equal(input.value, "component: Field");
	await tick();
	assert.ok(!slot("autocomplete-portal"), "Enter closes");
	assert.equal(input.getAttribute("aria-expanded"), "false");
	document.body.replaceChildren();
});

test("Autocomplete: Empty shows when nothing matches; Escape closes, then clears", async () => {
	document.body.append(basic());

	const input = slot("autocomplete-input");

	type(input, "zzz");
	await tick();
	assert.equal(slots("autocomplete-item").length, 0);
	assert.ok(slot("autocomplete-empty").textContent.startsWith("No items found."));

	keydown(input, "Escape");
	await tick();
	assert.ok(!slot("autocomplete-portal"), "Escape closes the popup");
	assert.equal(input.value, "zzz", "…and keeps the text");

	keydown(input, "Escape");
	assert.equal(input.value, "", "a second Escape clears");
	document.body.replaceChildren();
});

test("Autocomplete: autoHighlight highlights the first match; the trigger toggles; clear empties", async () => {
	document.body.append(basic({ autoHighlight: true }, { showTrigger: true, showClear: true }));

	const input = slot("autocomplete-input");

	assert.ok(slot("autocomplete-trigger"));
	assert.ok(!slot("autocomplete-clear"), "no clear button without text");

	type(input, "b");
	await tick();
	assert.deepEqual(texts(highlighted()), ["Bug"]);
	assert.ok(slot("autocomplete-clear"), "clear appears with text");

	keydown(input, "Enter");
	assert.equal(input.value, "Bug");
	await tick();

	slot("autocomplete-trigger").click();
	await tick();
	assert.ok(slot("autocomplete-portal"), "trigger opens");
	assert.ok(document.activeElement === input, "focus goes to the input");
	slot("autocomplete-trigger").click();
	await tick();
	assert.ok(!slot("autocomplete-portal"), "trigger closes");

	slot("autocomplete-clear").click();
	assert.equal(input.value, "");
	assert.ok(!slot("autocomplete-clear"));
	document.body.replaceChildren();
});

test("Autocomplete: clicking an item picks it; object values use itemToStringValue", async () => {
	const s = state({ text: "" });
	const people = [{ id: "a", name: "Ada" }, { id: "b", name: "Alan" }, { id: "c", name: "Grace" }];

	document.body.append(Autocomplete({ items: people, value: [s, "text"], itemToStringValue: (item) => item.name },
		AutocompleteInput(),
		AutocompleteContent(AutocompleteList((item) => AutocompleteItem({ value: item }, item.name)))));

	type(slot("autocomplete-input"), "a");
	await tick();
	assert.deepEqual(texts(slots("autocomplete-item")), ["Ada", "Alan", "Grace"]);
	slots("autocomplete-item")[1].click();
	assert.equal(s.text, "Alan");
	document.body.replaceChildren();
});

test("Autocomplete: grouped items render through Group/Collection, filtered per group", async () => {
	const groups = [
		{ group: "Fruit", items: [{ id: "apple", value: "Apple" }, { id: "pear", value: "Pear" }] },
		{ group: "Veg", items: [{ id: "leek", value: "Leek" }] }
	];

	document.body.append(Autocomplete({ items: groups },
		AutocompleteInput(),
		AutocompleteContent(AutocompleteList((group) => AutocompleteGroup({ items: group.items },
			AutocompleteGroupLabel(group.group),
			AutocompleteCollection((item) => AutocompleteItem({ value: item.value }, item.value)))))));

	type(slot("autocomplete-input"), "e");
	await tick();
	assert.deepEqual(texts(slots("autocomplete-group-label")), ["Fruit", "Veg"]);
	assert.deepEqual(texts(slots("autocomplete-item")), ["Apple", "Pear", "Leek"]);

	type(slot("autocomplete-input"), "ee");
	await tick();
	assert.deepEqual(texts(slots("autocomplete-group-label")), ["Veg"], "a group with no match is dropped");

	const group = slot("autocomplete-group");

	assert.equal(group.getAttribute("role"), "group");
	assert.equal(group.getAttribute("aria-labelledby"), slot("autocomplete-group-label").id);
	document.body.replaceChildren();
});

test("Autocomplete: a thunk content follows its condition; filter null keeps items as given; disabled", async () => {
	const s = state({ text: "", results: ["One", "Two"] });

	document.body.append(Autocomplete({ items: () => s.results, value: [s, "text"], filter: null },
		AutocompleteInput(),
		() => s.text !== "" && AutocompleteContent(AutocompleteStatus(() => `${s.results.length} found`),
			AutocompleteList((item) => AutocompleteItem({ value: item }, item)))));

	type(slot("autocomplete-input"), "zz");
	await tick();
	assert.deepEqual(texts(slots("autocomplete-item")), ["One", "Two"], "filter null: no filtering");
	assert.ok(slot("autocomplete-status").textContent.startsWith("2 found"));
	document.body.replaceChildren();

	document.body.append(basic({ disabled: true }));
	assert.ok(slot("autocomplete-input").disabled);
	assert.ok(slot("autocomplete-input").hasAttribute("data-disabled"));
	document.body.replaceChildren();
});

test("AutocompleteValue: shows the input text", async () => {
	const s = state({ text: "Fix" });
	const root = document.createElement("div");

	root.append(Autocomplete({ items, value: [s, "text"] }, AutocompleteInput(), AutocompleteValue()));
	document.body.append(root);

	const valueNode = root.querySelector("[data-slot=autocomplete-value]");

	assert.equal(valueNode.textContent, "Fix");
	s.text = "Bug";
	await tick();
	assert.equal(valueNode.textContent, "Bug");
	root.remove();
});
