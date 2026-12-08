import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state, el, when } from "@nemanjan00/qrp";
import {
	Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem, ComboboxChips, ComboboxChip,
	ComboboxChipsInput, ComboboxValue, ComboboxGroup, ComboboxLabel, ComboboxCollection, ComboboxSeparator
} from "../components/combobox.js";

const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
const keydown = (target, key) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const slot = (name) => document.querySelector(`[data-slot=${name}]`);
const slots = (name) => [...document.querySelectorAll(`[data-slot=${name}]`)];

const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];

test("Combobox: the input's trigger is shadcn's input-group-button, still a trigger", async () => {
	document.body.append(Combobox({ items: frameworks },
		ComboboxInput(),
		ComboboxContent(ComboboxList((item) => ComboboxItem({ value: item }, item)))
	));

	const trigger = document.querySelector("[data-combobox-trigger]");

	assert.equal(trigger.getAttribute("data-slot"), "input-group-button");
	trigger.click();
	await tick();
	assert.equal(slots("combobox-item").length, 5, "the trigger opens the list");
	trigger.click();
	await tick(20);
	document.body.replaceChildren();
});

test("Combobox: Escape on a closed combobox clears; the Escape that closes does not", async () => {
	const s = state({ value: "Remix" });

	document.body.append(Combobox({ items: frameworks, value: [s, "value"] },
		ComboboxInput(),
		ComboboxContent(ComboboxList((item) => ComboboxItem({ value: item }, item)))
	));

	const input = document.querySelector("[data-combobox-input]");

	input.focus();
	keydown(input, "ArrowDown");
	await tick();
	assert.ok(slot("combobox-content"), "open");
	keydown(input, "Escape");
	await tick(20);
	assert.equal(s.value, "Remix", "closing keeps the value");
	keydown(input, "Escape");
	assert.equal(s.value, null, "Escape while closed clears");
	assert.equal(input.value, "");
	document.body.replaceChildren();
});

test("Combobox: chips are a toolbar only while there are chips; removing one refocuses the input", async () => {
	const s = state({ values: ["Next.js"] });

	document.body.append(Combobox({ multiple: true, items: frameworks, value: [s, "values"] },
		ComboboxChips(
			ComboboxValue((values) => values.map((value) => ComboboxChip({ value }, value))),
			ComboboxChipsInput()
		),
		ComboboxContent(ComboboxList((item) => ComboboxItem({ value: item }, item)))
	));

	const chips = slot("combobox-chips");

	assert.equal(chips.getAttribute("role"), "toolbar");
	slot("combobox-chip-remove").click();
	assert.deepEqual(s.values, []);
	assert.ok(document.activeElement === slot("combobox-chip-input"), "focus back in the input");
	assert.equal(chips.getAttribute("role"), null);
	document.body.replaceChildren();
});

test("Combobox: a collection renders its items without a wrapper; separators have no role", async () => {
	const groups = [{ value: "A", items: ["Next.js", "Nuxt.js"] }, { value: "B", items: ["Remix"] }];

	document.body.append(Combobox({ items: groups },
		ComboboxInput(),
		ComboboxContent(ComboboxList((group) => ComboboxGroup({ items: group.items },
			ComboboxLabel(group.value),
			ComboboxCollection((item) => ComboboxItem({ value: item }, item)),
			ComboboxSeparator()
		)))
	));

	document.querySelector("[data-combobox-trigger]").click();
	await tick();
	assert.equal(slots("combobox-collection").length, 0);
	assert.ok(slots("combobox-item").every((item) => item.parentNode.matches("[data-slot=combobox-group]")));
	assert.equal(slot("combobox-separator").getAttribute("role"), null);
	assert.equal(slot("combobox-separator").getAttribute("data-orientation"), "horizontal");
	document.querySelector("[data-combobox-trigger]").click();
	await tick(20);
	document.body.replaceChildren();
});

test("Combobox: a trigger rendered later reflects the popup state", async () => {
	const s = state({ value: null });

	document.body.append(Combobox({ items: frameworks, value: [s, "value"] },
		ComboboxInput({ showTrigger: false },
			when(() => !s.value, () => el("button", { type: "button", "data-slot": "combobox-trigger", "data-combobox-trigger": "" }))),
		ComboboxContent(ComboboxList((item) => ComboboxItem({ value: item }, item)))
	));

	slot("combobox-trigger").click();
	await tick();
	slots("combobox-item")[1].click();
	await tick(20);
	assert.equal(s.value, "SvelteKit");
	assert.equal(slot("combobox-trigger"), null, "hidden while there is a value");
	s.value = null;
	await tick(20);
	assert.equal(slot("combobox-trigger").getAttribute("aria-expanded"), "false");
	document.body.replaceChildren();
});

test("Combobox: ComboboxContent anchor takes an element or a thunk", async () => {
	const target = el("div", { id: "anchor-target" });

	document.body.append(target, Combobox({ items: frameworks },
		ComboboxInput(),
		ComboboxContent({ anchor: () => target }, ComboboxList((item) => ComboboxItem({ value: item }, item)))
	));

	document.querySelector("[data-combobox-trigger]").click();
	await tick();
	assert.ok(slot("combobox-content").style.position === "fixed", "placed by anchored");
	document.querySelector("[data-combobox-trigger]").click();
	await tick(20);
	document.body.replaceChildren();
});
