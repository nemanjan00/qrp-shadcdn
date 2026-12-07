import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state } from "../index.js";
import {
	Cascader, CascaderTrigger, CascaderValue, CascaderContent, CascaderPanel, CascaderNav, CascaderInput,
	CascaderBreadcrumb, CascaderEmpty, CascaderList, CascaderItems, CascaderStatus,
	buildCascaderIndex, getCascaderPath, collapseCascaderPath, applyCascadeSelection, getCascaderCheckedValues
} from "../reui/index.js";

const items = [
	{ value: "fruit", label: "Fruit", children: [{ value: "apple", label: "Apple" }, { value: "pear", label: "Pear" }] },
	{ value: "veg", label: "Vegetables", children: [{ value: "leek", label: "Leek", keywords: ["allium"] }] },
	{ value: "bread", label: "Bread" }
];

const mount = (props = {}, panelProps = {}) => {
	const s = state({ value: props.multiple ? [] : "" });
	const seen = [];
	const root = el("div", {}, Cascader(Object.assign({
		items,
		value: () => s.value,
		onValueChange: (value) => {
			seen.push(value);
			s.value = value;
		}
	}, props),
	props.inline ? null : CascaderTrigger({ "aria-label": "Food" }, CascaderValue({ placeholder: "Pick" })),
	(props.inline ? (...parts) => parts : CascaderContent)(CascaderPanel(panelProps,
		CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderStatus()))));

	document.body.append(root);

	return { root, s, seen };
};

const trigger = (root) => root.querySelector("[data-slot=cascader-trigger]");
const input = () => document.querySelector("[data-slot=cascader-input]");
const rows = () => Array.from(document.querySelectorAll("[data-slot=cascader-item]"));
const labels = () => rows().map((row) => row.textContent.trim());
const highlighted = () => rows().find((row) => row.hasAttribute("data-highlighted")) || null;
const key = (target, name) => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
const press = (node) => node.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
const type = (text) => {
	input().value = text;
	input().dispatchEvent(new Event("input", { bubbles: true }));
};
const cleanup = () => {
	document.body.innerHTML = "";
};

test("the index helpers resolve paths, collapse them and cascade a selection", () => {
	const index = buildCascaderIndex(items);

	assert.deepEqual(getCascaderPath(index, "pear").map((node) => node.value), ["fruit", "pear"]);
	assert.ok(collapseCascaderPath(getCascaderPath(index, "pear"), { maxSegments: 1 }).some((segment) => segment.type === "ellipsis"));
	assert.equal(collapseCascaderPath(getCascaderPath(index, "pear"), { collapse: "none" }).length, 2);
	assert.deepEqual(applyCascadeSelection(index, [], "fruit", true).sort(), ["apple", "fruit", "pear"]);
	assert.deepEqual(getCascaderCheckedValues(index, ["fruit", "apple", "pear"], "parent"), ["fruit"]);
	assert.deepEqual(getCascaderCheckedValues(index, ["fruit", "apple", "pear"], "child").sort(), ["apple", "pear"]);
});

test("pressing the trigger opens the panel on the search field with the root level", () => {
	const { root } = mount();

	press(trigger(root));

	assert.equal(trigger(root).getAttribute("aria-expanded"), "true");
	assert.ok(document.activeElement === input());
	assert.deepEqual(labels().map((text) => text.split(",")[0].replace(/\d+$/, "")), ["Fruit", "Vegetables", "Bread"]);
	cleanup();
});

test("the arrow keys drill in and back, and Enter commits a leaf and closes", () => {
	const { root, seen } = mount();

	press(trigger(root));
	key(input(), "ArrowDown");
	assert.ok(highlighted().textContent.includes("Fruit"));
	key(input(), "ArrowRight");
	assert.deepEqual(labels(), ["Apple", "Pear"]);
	assert.ok(document.querySelector("[data-slot=cascader-breadcrumb]").textContent.includes("Fruit"));
	key(input(), "ArrowLeft");
	assert.ok(labels()[0].startsWith("Fruit"));
	assert.ok(highlighted() === null);
	key(input(), "ArrowDown");
	key(input(), "ArrowRight");
	key(input(), "ArrowDown");
	key(input(), "ArrowDown");
	key(input(), "Enter");

	assert.deepEqual(seen, ["pear"]);
	assert.equal(trigger(root).getAttribute("aria-expanded"), "false");
	assert.ok(trigger(root).textContent.includes("Pear"));
	cleanup();
});

test("Enter with nothing highlighted closes the popup and does not press the trigger again", () => {
	const { root } = mount();

	press(trigger(root));
	assert.ok(highlighted() === null);

	const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });

	input().dispatchEvent(event);

	assert.equal(event.defaultPrevented, true);
	assert.equal(trigger(root).getAttribute("aria-expanded"), "false");
	cleanup();
});

test("Home and End jump the highlight to either end of the level", () => {
	const { root } = mount();

	press(trigger(root));
	key(input(), "End");
	assert.ok(highlighted().textContent.includes("Bread"));
	key(input(), "Home");
	assert.ok(highlighted().textContent.includes("Fruit"));
	cleanup();
});

test("a deep search finds keywords, and a multiple pick keeps the picked row highlighted", () => {
	const { root, seen } = mount({ multiple: true, searchScope: "deep" });

	press(trigger(root));
	type("allium");
	assert.equal(rows().length, 1);
	key(input(), "ArrowDown");
	key(input(), "Enter");

	assert.deepEqual(seen, [["leek"]]);
	assert.equal(input().value, "");
	assert.equal(trigger(root).getAttribute("aria-expanded"), "true");
	cleanup();
});

test("max caps a multiple selection and the status says so", () => {
	const { root, seen } = mount({ multiple: true, max: 1 });

	press(trigger(root));
	key(input(), "ArrowDown");
	key(input(), "ArrowRight");
	key(input(), "ArrowDown");
	key(input(), "Enter");
	key(input(), "ArrowDown");
	key(input(), "Enter");

	assert.deepEqual(seen, [["apple"]]);
	assert.ok(document.querySelector("[data-slot=cascader-status]").textContent.includes("Selection limit of 1 reached"));
	cleanup();
});

test("an inline cascader opens on a press, closes on a pick and reopens on typing", () => {
	const { seen } = mount({ inline: true });

	assert.equal(input().hasAttribute("data-popup-open"), false);
	press(input());
	assert.equal(input().hasAttribute("data-popup-open"), true);
	key(input(), "End");
	key(input(), "Enter");
	assert.deepEqual(seen, ["bread"]);
	assert.equal(input().hasAttribute("data-popup-open"), false);
	type("a");
	assert.equal(input().hasAttribute("data-popup-open"), true);
	cleanup();
});
