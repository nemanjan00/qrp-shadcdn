import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state } from "../index.js";
import {
	SignaturePad,
	SignaturePadArea,
	SignaturePadClear,
	SignaturePadControls,
	SignaturePadPlaceholder,
	SignaturePadPreview,
	SignaturePadRedo,
	SignaturePadUndo,
	getSignaturePadBounds,
	getSignaturePadStrokePath,
	serializeSignaturePad,
	signaturePadToSVG
} from "../reui/index.js";

const STROKE = Object.freeze({ points: [[10, 10, 2], [40, 20, 2], [80, 30, 2]] });

const mount = (props) => {
	const node = SignaturePad(props, SignaturePadArea(
		SignaturePadPlaceholder(),
		SignaturePadControls(SignaturePadUndo(), SignaturePadRedo(), SignaturePadClear())
	));
	const root = document.createElement("div");

	root.append(node);
	document.body.append(root);

	return {
		root,
		area: root.querySelector("[data-slot=signature-pad-area]"),
		undo: root.querySelector("[data-slot=signature-pad-undo]"),
		redo: root.querySelector("[data-slot=signature-pad-redo]"),
		clear: root.querySelector("[data-slot=signature-pad-clear]"),
		strokes: () => root.querySelectorAll("[data-slot=signature-pad-stroke]").length
	};
};

const pointer = (type, init) => new PointerEvent(type, Object.assign({
	bubbles: true,
	cancelable: true,
	pointerId: 1,
	pointerType: "mouse",
	isPrimary: true,
	button: 0,
	pressure: 0.5
}, init));

const draw = (area, from, to) => {
	area.dispatchEvent(pointer("pointerdown", { clientX: from[0], clientY: from[1] }));
	area.dispatchEvent(pointer("pointermove", { clientX: (from[0] + to[0]) / 2, clientY: (from[1] + to[1]) / 2 }));
	area.dispatchEvent(pointer("pointermove", { clientX: to[0], clientY: to[1] }));
	area.dispatchEvent(pointer("pointerup", { clientX: to[0], clientY: to[1] }));
};

const ctrl = (key, extra) => new KeyboardEvent("keydown", Object.assign({ key, ctrlKey: true, bubbles: true, cancelable: true }, extra));

test("SignaturePadArea is an empty, labelled application with a placeholder", () => {
	const pad = mount({});

	assert.equal(pad.area.getAttribute("role"), "application");
	assert.equal(pad.area.getAttribute("aria-roledescription"), "signature pad");
	assert.equal(pad.area.getAttribute("data-empty"), "true");
	assert.equal(pad.area.getAttribute("tabindex"), "0");
	assert.ok(pad.root.querySelector("[data-slot=signature-pad-placeholder]") !== null);
	assert.ok(pad.undo.disabled, "nothing to undo yet");
	assert.ok(pad.clear.disabled, "nothing to clear yet");
	pad.root.remove();
});

test("drawing a stroke commits it once, and undo, redo and clear walk the history", () => {
	const seen = [];
	const pad = mount({ onValueChange: (value) => seen.push(value.length) });

	draw(pad.area, [10, 10], [60, 40]);
	assert.equal(pad.strokes(), 1);
	assert.deepEqual(seen, [1], "one change per finished stroke, none per move");
	assert.equal(pad.area.hasAttribute("data-empty"), false);
	assert.equal(pad.root.querySelector("[data-slot=signature-pad-placeholder]"), null);

	draw(pad.area, [20, 50], [90, 50]);
	assert.equal(pad.strokes(), 2);

	pad.undo.click();
	assert.equal(pad.strokes(), 1);
	assert.equal(pad.redo.disabled, false);

	pad.area.dispatchEvent(ctrl("y"));
	assert.equal(pad.strokes(), 2, "Ctrl+Y redoes");

	pad.area.dispatchEvent(ctrl("z"));
	assert.equal(pad.strokes(), 1, "Ctrl+Z undoes");

	pad.area.dispatchEvent(ctrl("z", { shiftKey: true }));
	assert.equal(pad.strokes(), 2, "Ctrl+Shift+Z redoes");

	pad.clear.click();
	assert.equal(pad.strokes(), 0);
	assert.deepEqual(seen, [1, 2, 1, 2, 1, 2, 0]);

	pad.undo.click();
	assert.equal(pad.strokes(), 2, "clear is undoable");
	pad.root.remove();
});

test("a controlled pad follows a [state, key] tuple both ways", () => {
	const s = state({ strokes: [] });
	const pad = mount({ value: [s, "strokes"] });

	draw(pad.area, [5, 5], [50, 50]);
	assert.equal(s.strokes.length, 1);

	s.strokes = [STROKE, STROKE];
	assert.equal(pad.strokes(), 2);
	pad.root.remove();
});

test("setApi hands back the API; apiRef stays as an alias", () => {
	const seen = {};
	const box = { current: null };
	const pad = mount({ defaultValue: [STROKE], setApi: (api) => {
		seen.api = api;
	}, apiRef: box });

	assert.ok(seen.api === box.current);
	assert.equal(seen.api.isEmpty, false);
	seen.api.clear();
	assert.equal(pad.strokes(), 0);
	assert.equal(seen.api.canUndo, true);
	seen.api.undo();
	assert.equal(pad.strokes(), 1);
	pad.root.remove();
});

test("a disabled or read-only pad ignores pointers and leaves the tab order", () => {
	const disabled = mount({ disabled: true });

	draw(disabled.area, [10, 10], [60, 40]);
	assert.equal(disabled.strokes(), 0);
	assert.equal(disabled.area.getAttribute("aria-disabled"), "true");
	assert.equal(disabled.area.getAttribute("tabindex"), "-1");
	disabled.root.remove();

	const readOnly = mount({ readOnly: true, defaultValue: [STROKE] });

	draw(readOnly.area, [10, 10], [60, 40]);
	assert.equal(readOnly.strokes(), 1);
	assert.equal(readOnly.area.getAttribute("data-readonly"), "true");
	readOnly.root.remove();
});

test("pointerTypes rejects other pointers, and a cancelled stroke is dropped", () => {
	const pad = mount({ pointerTypes: ["pen"] });

	draw(pad.area, [10, 10], [60, 40]);
	assert.equal(pad.strokes(), 0, "mouse is not a pen");

	pad.area.dispatchEvent(pointer("pointerdown", { pointerType: "pen", clientX: 10, clientY: 10 }));
	pad.area.dispatchEvent(pointer("pointermove", { pointerType: "pen", clientX: 50, clientY: 40 }));
	pad.area.dispatchEvent(pointer("pointercancel", { pointerType: "pen" }));
	assert.equal(pad.strokes(), 0, "pointercancel discards");
	pad.root.remove();
});

test("stroke helpers build a path, bounds and an SVG export", () => {
	const path = getSignaturePadStrokePath(STROKE);
	const bounds = getSignaturePadBounds([STROKE]);
	const svg = signaturePadToSVG([STROKE]);

	assert.ok(path.startsWith("M"));
	assert.ok(bounds.width > 70 && bounds.height > 20);
	assert.equal(getSignaturePadBounds([]), null);
	assert.ok(svg.startsWith("<svg"));
	assert.ok(svg.includes("<path"));
	assert.deepEqual(JSON.parse(serializeSignaturePad([STROKE], "json")), [{ points: STROKE.points }]);
});

test("SignaturePadPreview renders the strokes and nothing while empty", () => {
	const s = state({ strokes: [STROKE] });
	const root = el("div", {}, SignaturePadPreview({ strokes: () => s.strokes }));
	assert.ok(root.querySelector("svg path") !== null);

	s.strokes = [];
	assert.equal(root.querySelector("svg"), null);
});
