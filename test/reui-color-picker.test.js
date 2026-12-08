import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state, mount } from "../index.js";
import {
	ColorPicker, ColorPickerPanel, ColorPickerArea, ColorPickerSlider, ColorPickerFields, ColorPickerSwatches,
	ColorPickerSwatch, ColorPickerValue, ColorPickerChannelInput, ColorPickerTrigger, ColorPickerContent,
	ColorPickerInput, ColorPickerClear, useColorPicker,
	parseColor, formatColor, getContrastRatio, getForegroundColor, isColorInSrgb, mergeColorPickerI18n
} from "../reui/index.js";

const render = (build) => {
	const root = document.createElement("div");

	document.body.append(root);
	const handle = mount(root, () => el("div", {}, build()));

	return { root, dispose: () => {
		handle.dispose();
		root.remove();
	} };
};

const key = (node, name, extra = {}) => node.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key: name, bubbles: true, cancelable: true }, extra)));

const type = (input, text) => {
	input.value = text;
	input.dispatchEvent(new Event("input", { bubbles: true }));
};

test("parseColor reads hex, names, functions and alpha; formatColor writes each format", () => {
	assert.deepEqual(parseColor("#f00"), { space: "rgb", channels: [255, 0, 0], alpha: 1 });
	assert.equal(parseColor("tomato").channels.join(","), "255,99,71");
	assert.equal(parseColor("rgb(15 23 42 / 0.55)").alpha, 0.55);
	assert.equal(parseColor("hsl(120, 100%, 50%)").space, "hsl");
	assert.equal(parseColor("var(--x)"), null);
	assert.equal(parseColor("#zzz"), null);

	const indigo = parseColor("#6366f1");

	assert.equal(formatColor(indigo, "hex"), "#6366f1");
	assert.equal(formatColor(indigo, "rgb"), "rgb(99 102 241)");
	assert.equal(formatColor(indigo, "hsl"), "hsl(238.7 83.5% 66.7%)");
	assert.equal(formatColor(indigo, "hsb"), "hsb(238.7 58.9% 94.5%)");
	assert.equal(formatColor(indigo, "oklch"), "oklch(58.54% 0.20406 277.117)");
	assert.equal(formatColor(parseColor("#0f172a40"), "hex"), "#0f172a40");
	assert.equal(formatColor(parseColor(formatColor(indigo, "oklch")), "hex"), "#6366f1", "OKLCH round-trips to the same hex");
});

test("contrast, foreground and gamut helpers", () => {
	assert.equal(getContrastRatio("#000", "#fff").toFixed(2), "21.00");
	assert.equal(getContrastRatio("nope", "#fff"), null);
	assert.equal(getForegroundColor("#1e3a8a"), "#ffffff");
	assert.equal(getForegroundColor("#fef08a"), "#0a0a0a");
	assert.equal(isColorInSrgb(parseColor("oklch(62.3% 0.214 259.815)")), false);
	assert.equal(isColorInSrgb(parseColor("#3b82f6")), true);
	assert.equal(mergeColorPickerI18n({ labels: { hue: "Farbton" } }).labels.hue, "Farbton");
	assert.equal(mergeColorPickerI18n({ labels: { hue: "Farbton" } }).labels.area, "Color");
});

test("an inline panel renders the area, sliders, fields and swatches for the value", () => {
	const s = state({ value: "#6366f1" });
	const view = render(() => ColorPicker({ value: [s, "value"], alpha: true, swatches: ["#ef4444", "#6366f1"], "aria-label": "Fill color" }, ColorPickerPanel()));
	const panel = view.root.querySelector("[data-slot=color-picker-panel]");
	const area = view.root.querySelector("[data-slot=color-picker-area]");

	assert.equal(panel.getAttribute("role"), "group");
	assert.equal(panel.getAttribute("aria-label"), "Fill color");
	assert.equal(area.getAttribute("aria-valuenow"), "59");
	assert.equal(area.getAttribute("aria-valuetext"), "Saturation 59%, Brightness 95%, vibrant blue");
	assert.equal(view.root.querySelectorAll("[data-slot=color-picker-slider]").length, 2);
	assert.equal(view.root.querySelector("input[data-channel=hex]").value, "6366F1");
	assert.equal(view.root.querySelector("input[data-channel=alpha]").value, "100%");

	const options = view.root.querySelectorAll("[data-slot=color-picker-swatch-item]");

	assert.equal(options.length, 2);
	assert.equal(options[1].getAttribute("aria-selected"), "true");
	assert.equal(options[0].getAttribute("aria-label"), "vibrant red");

	options[0].click();
	assert.equal(s.value, "#ef4444");
	assert.equal(options[0].getAttribute("aria-selected"), "true");
	assert.equal(view.root.querySelector("input[data-channel=hex]").value, "EF4444");
	view.dispose();
});

test("keyboard moves the area and sliders, and onValueCommit fires once per key", () => {
	const s = state({ value: "#ff0000" });
	const commits = [];
	const view = render(() => ColorPicker({ value: [s, "value"], onValueCommit: (value) => commits.push(value) },
		ColorPickerArea(), ColorPickerSlider({ channel: "hue" })));
	const area = view.root.querySelector("[data-slot=color-picker-area]");
	const hue = view.root.querySelector("[data-slot=color-picker-slider]");

	key(area, "ArrowDown");
	assert.equal(area.getAttribute("aria-valuetext").startsWith("Saturation 100%, Brightness 99%"), true);
	key(area, "ArrowLeft", { shiftKey: true });
	assert.equal(area.getAttribute("aria-valuenow"), "90");
	key(hue, "End");
	assert.equal(hue.getAttribute("aria-valuenow"), "360");
	key(hue, "PageDown");
	assert.equal(hue.getAttribute("aria-valuenow"), "350");
	// Hue 360 is hue 0: the same red, so End moves the thumb but commits nothing.
	assert.equal(commits.length, 3);
	assert.equal(commits[2], s.value);
	view.dispose();
});

test("channel fields read typed text on Enter, step with arrows and revert on Escape", () => {
	const s = state({ value: "rgb(244 63 94 / 0.85)" });
	const view = render(() => ColorPicker({ value: [s, "value"], alpha: true, format: "rgb" },
		ColorPickerChannelInput({ channel: "green" }), ColorPickerChannelInput({ channel: "alpha" }), ColorPickerValue()));
	const green = view.root.querySelector("input[data-channel=green]");
	const alpha = view.root.querySelector("input[data-channel=alpha]");

	assert.equal(green.getAttribute("role"), "spinbutton");
	assert.equal(green.value, "63");
	type(green, "50%");
	key(green, "Enter");
	assert.equal(s.value, "rgb(244 128 94 / 0.85)");
	key(alpha, "ArrowDown", { shiftKey: true });
	assert.equal(s.value, "rgb(244 128 94 / 0.75)");
	assert.equal(view.root.querySelector("[data-slot=color-picker-value]").textContent, "rgb(244 128 94 / 0.75)");

	type(green, "zz");
	key(green, "Escape");
	assert.equal(green.value, "128");
	view.dispose();
});

test("the fields switch format through the menu and only change what they show", () => {
	const s = state({ value: "#6366f1" });
	const view = render(() => ColorPicker({ value: [s, "value"] }, ColorPickerFields({ formats: ["hex", "hsl"], defaultFormat: "hsl" })));
	const inputs = () => [...view.root.querySelectorAll("[data-slot=color-picker-fields] input")].map((input) => input.getAttribute("data-channel"));
	const trigger = view.root.querySelector("[data-slot=color-picker-format-trigger]");

	assert.deepEqual(inputs(), ["hue", "saturation", "lightness"]);
	assert.equal(trigger.getAttribute("aria-label"), "Color format, HSL");
	trigger.click();
	const items = [...document.querySelectorAll("[role=menuitemradio]")];

	assert.equal(items.length, 2);
	items[0].click();
	assert.deepEqual(inputs(), ["hex"]);
	assert.equal(s.value, "#6366f1");
	view.dispose();
});

test("the fields' format binds both ways through a [state, key] tuple", () => {
	const s = state({ value: "#6366f1", format: "hsl" });
	const view = render(() => ColorPicker({ value: [s, "value"] }, ColorPickerFields({ formats: ["hex", "hsl"], format: [s, "format"] })));
	const inputs = () => [...view.root.querySelectorAll("[data-slot=color-picker-fields] input")].map((input) => input.getAttribute("data-channel"));

	assert.deepEqual(inputs(), ["hue", "saturation", "lightness"]);
	s.format = "hex";
	assert.deepEqual(inputs(), ["hex"]);
	view.root.querySelector("[data-slot=color-picker-format-trigger]").click();
	[...document.querySelectorAll("[role=menuitemradio]")][1].click();
	assert.equal(s.format, "hsl");
	assert.deepEqual(inputs(), ["hue", "saturation", "lightness"]);
	view.dispose();
});

test("swatches are a listbox: arrows move the active option, Enter picks it", () => {
	const s = state({ value: null });
	const view = render(() => ColorPicker({ value: [s, "value"] }, ColorPickerSwatches({ colors: [{ value: "#ef4444", label: "Red" }, "#22c55e", "#3b82f6"], shape: "circle" })));
	const list = view.root.querySelector("[data-slot=color-picker-swatches]");
	const options = [...list.querySelectorAll("[role=option]")];

	assert.equal(list.getAttribute("data-empty"), "");
	assert.equal(options[0].getAttribute("aria-label"), "Red");
	assert.ok(options[0].className.includes("rounded-full"));
	key(list, "ArrowRight");
	assert.equal(list.getAttribute("aria-activedescendant"), options[0].id);
	key(list, "End");
	assert.equal(list.getAttribute("aria-activedescendant"), options[2].id);
	assert.equal(options[2].getAttribute("data-active"), "");
	key(list, "Enter");
	assert.equal(s.value, "#3b82f6");
	assert.ok(options[2].querySelector("svg") !== null, "the selected swatch draws a check");
	view.dispose();
});

test("with no children the picker draws a trigger that opens a popover panel", () => {
	const view = render(() => ColorPicker({ id: "accent", defaultValue: "#0ea5e9", "aria-labelledby": "accent-label" }));
	const trigger = view.root.querySelector("[data-slot=color-picker-trigger]");

	assert.equal(trigger.id, "accent");
	assert.equal(trigger.getAttribute("aria-labelledby"), "accent-label accent");
	assert.equal(trigger.getAttribute("aria-expanded"), "false");
	assert.equal(trigger.querySelector("[data-slot=color-picker-value]").textContent, "#0EA5E9");

	trigger.click();
	const content = document.querySelector("[data-slot=popover-content]");

	assert.ok(content !== null);
	assert.equal(trigger.getAttribute("aria-expanded"), "true");
	assert.equal(content.getAttribute("aria-labelledby"), "accent-label");
	assert.equal(content.querySelector("[data-slot=color-picker-panel]").getAttribute("role"), null, "a panel in the popover is no group of its own");
	assert.ok(content.querySelector("[data-slot=color-picker-area]") !== null);
	view.dispose();
});

test("a nested content part and a custom trigger with a swatch work anywhere inside", () => {
	const s = state({ value: "#8b5cf6", open: false });
	const view = render(() => ColorPicker({ value: [s, "value"], open: [s, "open"] },
		el("div", { class: "flex" },
			ColorPickerTrigger({ size: "icon-sm", "aria-label": "Custom color" }, ColorPickerSwatch({ shape: "circle" })),
			ColorPickerContent({ align: "end" }, ColorPickerClear()))));
	const trigger = view.root.querySelector("[data-slot=color-picker-trigger]");

	assert.equal(trigger.getAttribute("aria-label"), "Custom color");
	assert.equal(trigger.querySelector("[data-slot=color-picker-swatch]").style.background.length > 0, true);
	trigger.click();
	assert.equal(s.open, true);
	document.querySelector("[data-slot=color-picker-clear]").click();
	assert.equal(s.value, null);
	assert.equal(trigger.querySelector("[data-slot=color-picker-swatch]").getAttribute("data-empty"), "");
	view.dispose();
});

test("the input reads a typed color on Enter and keeps a hidden form field in step", () => {
	const seen = [];
	const view = render(() => el("form", {}, ColorPicker({ id: "brand", name: "brandColor", required: true, onValueChange: (value) => seen.push(value) },
		ColorPickerInput({ placeholder: "Type or pick a color" }), ColorPickerContent())));
	const input = view.root.querySelector("input[data-slot=input-group-control]");
	const field = view.root.querySelector("input[data-slot=color-picker-field]");

	assert.equal(input.id, "brand");
	assert.equal(input.placeholder, "Type or pick a color");
	assert.equal(field.value, "");
	type(input, "#10b981");
	key(input, "Enter");
	assert.deepEqual(seen, ["#10b981"]);
	assert.equal(input.value, "#10B981");
	assert.equal(field.value, "#10b981");
	assert.equal(new window.FormData(view.root.querySelector("form")).get("brandColor"), "#10b981");
	view.dispose();
});

test("a disabled picker ignores keys and clicks", () => {
	const s = state({ value: "#ff0000" });
	const view = render(() => ColorPicker({ value: [s, "value"], disabled: true }, ColorPickerArea(), ColorPickerSwatches({ colors: ["#00ff00"] })));
	const area = view.root.querySelector("[data-slot=color-picker-area]");

	assert.equal(area.getAttribute("aria-disabled"), "true");
	assert.equal(area.getAttribute("tabindex"), "-1");
	key(area, "ArrowLeft");
	view.root.querySelector("[role=option]").click();
	assert.equal(s.value, "#ff0000");
	view.dispose();
});

test("useColorPicker reads the picker above the node it is bound to", () => {
	const s = state({ value: "#14b8a6" });
	const view = render(() => {
		const picker = useColorPicker();

		return ColorPicker({ value: [s, "value"] }, picker.bind(el("code", {}, () => (picker.color ? formatColor(picker.color, "rgb") : "None"))));
	});

	assert.equal(view.root.querySelector("code").textContent, "rgb(20 184 166)");
	s.value = null;
	assert.equal(view.root.querySelector("code").textContent, "None");
	view.dispose();
});

test("a form reset restores the picker's default a task later", () => {
	const view = render(() => el("form", {}, ColorPicker({ name: "brandColor", defaultValue: "#ff0000" }, ColorPickerInput())));
	const input = view.root.querySelector("input[data-slot=input-group-control]");
	const form = view.root.querySelector("form");

	type(input, "blue");
	key(input, "Enter");
	assert.equal(view.root.querySelector("input[data-slot=color-picker-field]").value, "#0000ff");
	form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));

	return new Promise((resolve) => setTimeout(resolve, 10)).then(() => {
		assert.equal(view.root.querySelector("input[data-slot=color-picker-field]").value, "#ff0000");
		assert.equal(input.value, "#FF0000");
		view.dispose();
	});
});
