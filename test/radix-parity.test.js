import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el } from "@nemanjan00/qrp";
import {
	Button, Tooltip, TooltipTrigger, TooltipContent,
	Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
	Dialog, DialogTrigger, DialogContent, DialogTitle, Input
} from "../index.js";

const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));
const slot = (name) => document.querySelector(`[data-slot=${name}]`);

test("Tooltip: a click closes it and the focus the press gives doesn't reopen it; keyboard focus does", async () => {
	document.body.append(Tooltip(TooltipTrigger(Button("Hover")), TooltipContent("Tip")));

	const trigger = document.querySelector("button");

	trigger.dispatchEvent(new Event("pointerdown"));
	trigger.focus();
	trigger.dispatchEvent(new Event("click"));
	await tick();
	assert.equal(slot("tooltip-content"), null, "a press leaves it closed");

	document.dispatchEvent(new Event("pointerup"));
	trigger.blur();
	await tick();
	trigger.focus();
	await tick();
	assert.ok(slot("tooltip-content"), "keyboard focus opens it");
	document.body.replaceChildren();
});

test("Select: inside a <form> it carries a native select with one option per item, name or not", async () => {
	const form = el("form", {}, Select({ defaultValue: "uk" },
		SelectTrigger(SelectValue()),
		SelectContent(SelectItem({ value: "us" }, "United States"), SelectItem({ value: "uk" }, "United Kingdom"))
	));

	document.body.append(form);
	await tick();

	const native = form.querySelector("select");

	assert.ok(native, "a bubble select next to the trigger");
	assert.equal(native.getAttribute("aria-hidden"), "true");
	assert.deepEqual([...native.options].map((option) => [option.value, option.textContent]), [["us", "United States"], ["uk", "United Kingdom"]]);
	assert.equal(native.value, "uk");
	document.body.replaceChildren();

	document.body.append(Select(SelectTrigger(SelectValue()), SelectContent(SelectItem({ value: "a" }, "A"))));
	await tick();
	assert.equal(document.querySelector("select"), null, "outside a form, no name: none");
	document.body.replaceChildren();
});

test("Dialog: an autofocus input keeps its text unselected (typing appends, like React's autoFocus under Radix)", async () => {
	document.body.append(Dialog({ defaultOpen: true },
		DialogTrigger(Button("Open")),
		DialogContent(DialogTitle("Edit"), Input({ autofocus: true, value: "Design review" }))
	));
	await tick();

	const input = document.querySelector("input");

	input.focus();
	await tick();

	assert.ok(document.activeElement === input);
	assert.equal(input.selectionEnd - input.selectionStart === input.value.length && input.value.length > 0, false, "not select()ed");
	document.body.replaceChildren();
});
