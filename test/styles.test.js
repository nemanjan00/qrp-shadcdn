import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el } from "@nemanjan00/qrp";
import { Button, ButtonGroupText, Badge, Card, AlertTitle, Select, SelectTrigger, SelectValue, DropdownMenuContent, DropdownMenuItem, cn } from "../index.js";
import { placementOf } from "../utils/menu.js";
import { Badge as ReuiBadge, AlertTitle as ReuiAlertTitle } from "../reui/index.js";
import { setStyle, getStyle, applyStyle, lookClasses, LOOKS } from "../styles/index.js";
import base from "../styles/data/base.js";
import nova from "../styles/data/nova.js";
import lyra from "../styles/data/lyra.js";
import vega from "../styles/data/vega.js";
import sera from "../styles/data/sera.js";
import mira from "../styles/data/mira.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const classesOf = (node) => new Set(node.getAttribute("class").split(/\s+/));
const hasAll = (node, classes) => classes.split(/\s+/).every((name) => classesOf(node).has(name));

test("without a look, components keep new-york", () => {
	setStyle(null);

	assert.equal(getStyle(), null);
	assert.ok(hasAll(Button("x"), "h-9 px-4 py-2 bg-primary hover:bg-primary/90"));
});

test("a look restyles variants() parts by slot and variant", () => {
	setStyle(nova, base);

	assert.equal(getStyle(), "nova");
	assert.ok(hasAll(Button("x"), lookClasses(nova, base, "button")));
	assert.equal(Button({ variant: "outline", size: "sm" }, "x").getAttribute("class"),
		cn(lookClasses(nova, base, "button", { variant: "outline", size: "sm" })));
	assert.ok(!classesOf(Button("x")).has("px-4"));
	setStyle(null);
});

test("the caller's class still wins over the look's", () => {
	setStyle(nova, base);

	const node = Button({ class: "h-12" }, "x");

	assert.ok(classesOf(node).has("h-12"));
	assert.ok(!classesOf(node).has("h-8"));
	setStyle(null);
});

test("fixed-base parts take the look's classes", () => {
	setStyle(lyra, base);

	assert.ok(hasAll(Card("x"), lookClasses(lyra, base, "card")));
	setStyle(null);
});

test("ReUI's Badge and the stock Badge keep their own namespaces", () => {
	setStyle(vega, base);

	// vega is ReUI's reference look: its primitives are already vega.
	const reui = ReuiBadge("x");

	assert.ok(hasAll(reui, "rounded-sm h-5 min-w-5"));
	assert.ok(!classesOf(reui).has("group/badge"));
	assert.ok(hasAll(Badge("x"), lookClasses(vega, base, "badge")));
	setStyle(null);
});

test("a slot both define with the same classes goes by part()'s namespace", () => {
	setStyle(nova, base);

	// ReUI's AlertTitle has new-york's exact classes; nova changes only the stock one.
	assert.equal(ReuiAlertTitle("x").getAttribute("class"), cn(lookClasses(nova, base, "reui:alert-title")));
	assert.equal(AlertTitle("x").getAttribute("class"), cn(lookClasses(nova, base, "alert-title")));
	assert.notEqual(lookClasses(nova, base, "reui:alert-title"), lookClasses(nova, base, "alert-title"));
	setStyle(null);
});

test("elements that set their own classes are patched in the DOM", () => {
	setStyle(nova, base);

	const root = el("div", {},
		Select({}, SelectTrigger({ class: "font-mono" }, SelectValue({ placeholder: "Pick" }))),
		Select({}, SelectTrigger({ class: "w-40" }, SelectValue({ placeholder: "Pick" }))));

	document.body.append(root);

	return tick().then(() => {
		const [trigger, wide] = root.querySelectorAll("[data-slot=select-trigger]");

		assert.ok(hasAll(trigger, lookClasses(nova, base, "select-trigger")));
		assert.ok(classesOf(trigger).has("font-mono"), "the caller's own class is kept");
		assert.ok(classesOf(wide).has("w-40") && !classesOf(wide).has("w-fit"), "and wins conflicts with the look");
		assert.ok(!classesOf(trigger).has("data-[size=default]:h-9"), "new-york's height is gone");
		root.remove();
		setStyle(null);
	});
});

test("applyStyle patches a detached tree right away", () => {
	setStyle(nova, base);

	const root = el("div", {}, Select({}, SelectTrigger(SelectValue({ placeholder: "Pick" }))));

	applyStyle(root);
	assert.ok(hasAll(root.querySelector("[data-slot=select-trigger]"), lookClasses(nova, base, "select-trigger")));
	setStyle(null);
});

test("vega stock classes a ReUI port copies in are swapped for the look's", () => {
	setStyle(nova, base, vega);

	const vegaButton = lookClasses(vega, base, "button", { variant: "ghost", size: "icon-sm" });
	const node = el("button", { "data-slot": "code-block-copy", "data-variant": "ghost", "data-size": "icon-sm", class: `${vegaButton} shrink-0` });

	applyStyle(el("div", {}, node));
	assert.ok(hasAll(node, cn(lookClasses(nova, base, "button", { variant: "ghost", size: "icon-sm" }), "shrink-0")));
	setStyle(null);
});

test("ReUI strings a look changes are swapped on the item's slots", () => {
	setStyle(nova, base, vega);

	const item = nova.reui.swaps["cascader/cascader.tsx"];
	// A pair names its slot when it sits in one's className; else any of the file's.
	const [from, to, named] = item.pairs.find(([a, , slot]) => a.split(" ").length > 3 && slot !== "");
	const node = el("div", { "data-slot": named || item.slots[0], class: `${from} w-64` });

	applyStyle(node);
	assert.ok(hasAll(node, `${to} w-64`));
	setStyle(null);
});

test("unslotted children a slot wraps take the look's classes", () => {
	setStyle(nova, base, vega);

	const inner = el("div", { class: `${base.ui.slots["accordion-content"].inner[0]} font-mono` });
	const node = el("div", { "data-slot": "accordion-content", class: base.ui.slots["accordion-content"].base }, inner);

	applyStyle(node);
	assert.ok(hasAll(inner, `${nova.ui.slots["accordion-content"].inner[0]} font-mono`));
	setStyle(null);
});

test("a wrapped inner element (the tooltip arrow in its span) takes the look's classes", () => {
	setStyle(lyra, base, vega);

	const arrowNode = el("div", { class: base.ui.slots["tooltip-content"].inner[0] });
	const node = el("div", { "data-slot": "tooltip-content", class: base.ui.slots["tooltip-content"].base }, "tip", el("span", {}, arrowNode));

	applyStyle(node);
	assert.ok(classesOf(arrowNode).has("rounded-none"));
	setStyle(null);
});

test("unslotted vega stock parts in a ReUI slot (a filter chip's segments) take the look's", () => {
	setStyle(lyra, base, vega);

	const segment = el("div", { class: cn(vega.ui.slots["@ButtonGroupText"].base, "bg-background") });
	const chip = el("div", { "data-slot": "filter-chip", class: "flex w-fit" }, segment);

	applyStyle(chip);
	assert.ok(hasAll(segment, "rounded-none text-xs bg-background"));
	assert.ok(!classesOf(segment).has("rounded-md"));
	assert.ok(!classesOf(segment).has("bg-muted"));
	setStyle(null);
});

test("a stock part whose own classes override some of vega's is still found", () => {
	setStyle(nova, base, vega);

	// cn() drops bg-muted and gap-2 for the segment's own bg-background and gap-1.5.
	const segment = el("div", { class: cn(vega.ui.slots["@ButtonGroupText"].base, "bg-background cursor-default gap-1.5") });
	const chip = el("div", { "data-slot": "filter-chip", class: "flex w-fit" }, segment);

	applyStyle(chip);
	assert.ok(hasAll(segment, "rounded-lg bg-background gap-1.5 cursor-default"));
	assert.ok(!classesOf(segment).has("rounded-md"));
	assert.ok(!classesOf(segment).has("shadow-xs"));
	setStyle(null);
});

test("a ReUI slot drawn as a stock part takes the look's stock classes and its own", () => {
	setStyle(sera, base, vega);

	const vegaGroup = lookClasses(vega, base, "button-group");
	const chip = el("div", { "data-slot": "filter-chip", class: vegaGroup },
		el("div", { class: cn(vega.ui.slots["@ButtonGroupText"].base, "bg-background dark:bg-input/30 cursor-default gap-1.5") }));

	applyStyle(chip);
	assert.ok(hasAll(chip, lookClasses(sera, base, "button-group")));
	assert.ok(hasAll(chip, sera.reui.slots["filter-chip"].base));
	// sera's chip wraps its segments differently: they keep their own classes.
	assert.ok(hasAll(chip.firstChild, "bg-background dark:bg-input/30 uppercase"));
	setStyle(null);
});

test("a ReUI item's short strings are swapped on unslotted elements in its slots", () => {
	setStyle(sera, base, vega);

	// sera, like mira, draws a combobox surface's icons at 14px.
	const chevron = el("span", { class: "lucide text-muted-foreground size-4 shrink-0" });
	const trigger = el("button", { "data-slot": "cascader-trigger" }, chevron);
	const own = el("span", { class: "text-muted-foreground size-4" });
	const card = el("div", { "data-slot": "card" }, own);

	applyStyle(el("div", {}, trigger, card));
	assert.ok(hasAll(chevron, "text-muted-foreground size-3.5 shrink-0"));
	assert.ok(!classesOf(chevron).has("size-4"));
	assert.ok(classesOf(own).has("size-4"), "outside the item's slots, the example's own classes stay");
	setStyle(null);
});

test("a part's render-prop element counts as the slot's inner child (combobox item indicator)", () => {
	setStyle(mira, base, vega);

	const indicator = el("span", { class: vega.ui.slots["combobox-item"].inner[0] });
	const item = el("div", { "data-slot": "combobox-item", class: base.ui.slots["combobox-item"].base }, "Apple", indicator);

	applyStyle(item);
	assert.ok(hasAll(indicator, mira.ui.slots["combobox-item"].inner[0]));
	assert.ok(!classesOf(indicator).has("size-4"), "mira sizes the check by its icon");
	setStyle(null);
});

test("a combobox trigger drawn as an InputGroupButton restyles the trigger's chevron", () => {
	setStyle(mira, base, vega);

	const chevron = el("span", { class: vega.ui.slots["combobox-trigger"].inner[0] });
	const button = el("button", { "data-slot": "input-group-button", "data-combobox-trigger": "" }, chevron);

	applyStyle(el("div", {}, button));
	assert.ok(hasAll(chevron, mira.ui.slots["combobox-trigger"].inner[0]));
	assert.ok(!classesOf(chevron).has("size-4"));
	setStyle(null);
});

test("children a part() node gains before it is attached take the look's classes", () => {
	setStyle(mira, base, vega);

	const chevron = el("span", { class: "text-muted-foreground size-4 shrink-0" });
	// part()'s hook marks the node first; the child comes later, off-document.
	const trigger = Button({ "data-slot": "cascader-trigger" }, "Pick");

	trigger.append(chevron);
	applyStyle(el("div", {}, trigger));
	assert.ok(hasAll(chevron, "text-muted-foreground size-3.5 shrink-0"));
	setStyle(null);
});

test("long ReUI strings are swapped on unslotted elements in any slot (DateSelector in a card)", () => {
	setStyle(lyra, base, vega);

	const [from, to] = lyra.reui.swaps["date-selector"].pairs.find(([one]) => one.includes("rounded-xs absolute"));
	const button = el("button", { class: from });
	const card = el("div", { "data-slot": "card-content", class: base.ui.slots["card-content"].base }, el("div", {}, button));

	applyStyle(card);
	assert.ok(hasAll(button, to));
	setStyle(null);
});

test("a component already carrying vega's classes takes the look's, not its own", () => {
	setStyle(nova, base, vega);

	// The drawer handle ships vega's h-1.5 (new-york has h-2, nova h-1).
	const handle = el("div", { class: vega.ui.slots["drawer-content"].inner[0] });
	const node = el("div", { "data-slot": "drawer-content", class: base.ui.slots["drawer-content"].base }, handle);

	applyStyle(node);
	assert.ok(classesOf(handle).has("h-1"));
	assert.ok(!classesOf(handle).has("h-1.5"));
	setStyle(null);
});

test("a part shadcn writes without a data-slot is found by its component name", () => {
	setStyle(null);
	assert.ok(classesOf(ButtonGroupText("x")).has("px-4"));

	setStyle(nova, base, vega);

	const node = ButtonGroupText("x");

	assert.equal(node.getAttribute("class"), cn(lookClasses(nova, base, "@ButtonGroupText")));
	assert.ok(classesOf(node).has("px-2.5"));
	setStyle(null);
});

test("lookClasses reads every look's data, with variants and namespaces", () => {
	const looks = LOOKS.map((look) => look);

	assert.equal(looks.length, 8);
	assert.ok(lookClasses(nova, base, "button", { size: "lg" }).includes("h-9"));
	assert.ok(lookClasses(vega, base, "reui:badge").includes("rounded-sm"));
	assert.equal(lookClasses(nova, base, "no-such-slot"), null);
});

test("DropdownMenu aligns to the start under every look, centered in new-york", () => {
	const looks = [vega, nova, lyra, sera, mira];
	const alignOf = (props) => placementOf(DropdownMenuContent(props, DropdownMenuItem("x"))).align;

	setStyle(null);
	assert.equal(alignOf(), "center");

	looks.forEach((look) => {
		setStyle(look, base, vega);
		assert.equal(alignOf(), "start", look.look);
		// The caller's align still wins, and only what the look changes applies.
		assert.equal(alignOf({ align: "end" }), "end");
		assert.equal(placementOf(DropdownMenuContent(DropdownMenuItem("x"))).sideOffset, 4);
	});

	setStyle(null);
	assert.equal(alignOf(), "center");
});
