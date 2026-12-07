import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, list, state } from "../index.js";
import { Sortable, SortableItem, SortableItemHandle } from "../reui/index.js";

const ROW = 40;

// happy-dom has no layout: stack sortable items vertically by DOM position.
const original = HTMLElement.prototype.getBoundingClientRect;
const layout = () => {
	HTMLElement.prototype.getBoundingClientRect = function() {
		const items = Array.from(document.querySelectorAll("[data-slot=sortable] > [data-slot=sortable-item]"));
		const index = items.indexOf(this);
		const top = index === -1 ? 0 : index * ROW;

		return { left: 0, top, width: 200, height: index === -1 ? 0 : ROW - 4, right: 200, bottom: top + ROW - 4, x: 0, y: top };
	};
};
const restore = () => {
	HTMLElement.prototype.getBoundingClientRect = original;
};

const mount = (props) => {
	const s = state({ items: ["a", "b", "c", "d"] });
	const fragment = Sortable(Object.assign({ value: [s, "items"], getItemValue: (item) => item }, props || {}),
		list(() => s.items, (item) => item, (item) => SortableItem({ value: item }, SortableItemHandle(el("span", "grip")), item)));
	const host = el("div");

	host.append(fragment);
	document.body.append(host);

	return { s, host, cleanup: () => host.remove() };
};

const pointer = (target, type, x, y) => target.dispatchEvent(new PointerEvent(type, {
	bubbles: true, cancelable: true, button: 0, pointerType: "mouse", clientX: x, clientY: y
}));

test("Sortable renders the root, items with sortable attributes, and dnd-kit's hidden texts", () => {
	const { host, cleanup } = mount();
	const root = host.querySelector("[data-slot=sortable]");
	const items = host.querySelectorAll("[data-slot=sortable-item]");
	const live = host.querySelector("[aria-live=assertive]");

	assert.ok(root !== null);
	assert.equal(items.length, 4);
	assert.equal(items[0].getAttribute("data-value"), "a");
	assert.equal(items[0].getAttribute("role"), "button");
	assert.equal(items[0].getAttribute("tabindex"), "0");
	assert.ok(items[0].getAttribute("aria-describedby").startsWith("DndDescribedBy-"));
	assert.ok(document.getElementById(items[0].getAttribute("aria-describedby")) !== null);
	assert.ok(live !== null);
	assert.equal(live.getAttribute("role"), "status");
	cleanup();
});

test("a pointer drag past 10px reorders the [state, key] value and commits once", () => {
	layout();
	const commits = [];
	const { s, host, cleanup } = mount({ onValueCommit: (next) => commits.push(next) });

	try {
		const handle = host.querySelectorAll("[data-slot=sortable-item-handle]")[0];

		pointer(handle, "pointerdown", 10, 18);
		pointer(document, "pointermove", 10, 24);
		assert.equal(host.querySelector("[data-slot=sortable]").getAttribute("data-dragging"), "false", "5px: not yet");
		pointer(document, "pointermove", 10, 60);
		pointer(document, "pointermove", 10, 98);
		assert.equal(host.querySelector("[data-slot=sortable]").getAttribute("data-dragging"), "true");
		assert.equal(host.querySelector("[data-slot=sortable-item]").getAttribute("data-dragging"), "true");
		pointer(document, "pointerup", 10, 98);

		assert.deepEqual(s.items, ["b", "c", "a", "d"]);
		assert.equal(commits.length, 1);
		assert.match(host.querySelector("[aria-live=assertive]").textContent, /Draggable item a was dropped over droppable area c/);
	} finally {
		cleanup();
		restore();
	}
});

test("Escape cancels a pointer drag and leaves the order alone", () => {
	layout();
	const cancelled = [];
	const { s, host, cleanup } = mount({ onDragCancel: (event) => cancelled.push(event.active.id) });

	try {
		const handle = host.querySelectorAll("[data-slot=sortable-item-handle]")[1];

		pointer(handle, "pointerdown", 10, 58);
		pointer(document, "pointermove", 10, 140);
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
		pointer(document, "pointerup", 10, 140);

		assert.deepEqual(s.items, ["a", "b", "c", "d"]);
		assert.deepEqual(cancelled, ["b"]);
	} finally {
		cleanup();
		restore();
	}
});

test("onMove replaces the built-in reorder", () => {
	layout();
	const moves = [];
	const { s, host, cleanup } = mount({ onMove: (move) => moves.push([move.activeIndex, move.overIndex]) });

	try {
		const handle = host.querySelectorAll("[data-slot=sortable-item-handle]")[3];

		pointer(handle, "pointerdown", 10, 138);
		pointer(document, "pointermove", 10, 100);
		pointer(document, "pointermove", 10, 18);
		pointer(document, "pointerup", 10, 18);

		assert.deepEqual(moves, [[3, 0]]);
		assert.deepEqual(s.items, ["a", "b", "c", "d"]);
	} finally {
		cleanup();
		restore();
	}
});
