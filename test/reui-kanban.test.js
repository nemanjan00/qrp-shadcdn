import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, list, state } from "../index.js";
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanColumnHandle, KanbanItem, KanbanItemHandle, KanbanOverlay } from "../reui/index.js";

const ROW = 40;
const COLUMN = 300;

// happy-dom has no layout: columns side by side, cards stacked inside them.
const original = HTMLElement.prototype.getBoundingClientRect;
const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top });
const layout = () => {
	HTMLElement.prototype.getBoundingClientRect = function() {
		const slot = this.getAttribute("data-slot");
		const columns = Array.from(document.querySelectorAll("[data-slot=kanban-board] > [data-slot=kanban-column]"));

		if(slot === "kanban-column" && columns.includes(this)) {
			return rect(columns.indexOf(this) * COLUMN, 0, COLUMN - 20, 400);
		}

		const column = this.closest("[data-slot=kanban-column]");

		if(slot === "kanban-item" && columns.includes(column)) {
			const index = Array.from(column.querySelectorAll("[data-slot=kanban-item]")).indexOf(this);

			return rect(columns.indexOf(column) * COLUMN, 40 + index * ROW, COLUMN - 20, ROW - 4);
		}

		return rect(0, 0, 0, 0);
	};
};
const restore = () => {
	HTMLElement.prototype.getBoundingClientRect = original;
};

const mount = (props) => {
	const s = state({ columns: { todo: ["a", "b"], doing: ["c"], done: [] } });
	const fragment = Kanban(Object.assign({ value: [s, "columns"], getItemValue: (item) => item }, props || {}),
		KanbanBoard(list(() => Object.keys(s.columns), (key) => key, (key) => KanbanColumn({ value: key },
			KanbanColumnHandle(key),
			KanbanColumnContent({ value: key }, list(() => s.columns[key], (item) => item, (item) =>
				KanbanItem({ value: item }, KanbanItemHandle(item))))))),
		KanbanOverlay({ class: "border-dashed" }));
	const host = el("div");

	host.append(fragment);
	document.body.append(host);

	return { s, host, cleanup: () => host.remove() };
};

const pointer = (target, type, x, y) => target.dispatchEvent(new PointerEvent(type, {
	bubbles: true, cancelable: true, button: 0, pointerType: "mouse", clientX: x, clientY: y
}));
const handleOf = (host, slot, value) => Array.from(host.querySelectorAll(`[data-slot=${slot}]`))
	.find((node) => node.closest(slot === "kanban-item-handle" ? "[data-slot=kanban-item]" : "[data-slot=kanban-column]").getAttribute("data-value") === value);
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("Kanban renders board, columns, items and the hidden dnd-kit texts", () => {
	const { host, cleanup } = mount();

	assert.equal(host.querySelectorAll("[data-slot=kanban-column]").length, 3);
	assert.equal(host.querySelectorAll("[data-slot=kanban-item]").length, 3);
	assert.equal(host.querySelector("[data-slot=kanban-column]").getAttribute("data-value"), "todo");
	assert.equal(host.querySelector("[data-slot=kanban-item]").getAttribute("data-value"), "a");
	assert.ok(host.querySelector("[aria-live=assertive]") !== null);
	cleanup();
});

test("dragging a card into another column previews live and commits once on drop", () => {
	layout();
	const changes = [];
	const commits = [];
	const { s, host, cleanup } = mount({
		onValueChange: (next) => {
			changes.push(next);
			s.columns = next;
		},
		onValueCommit: (next, meta) => commits.push([next, meta])
	});

	try {
		pointer(handleOf(host, "kanban-item-handle", "a"), "pointerdown", 100, 58);
		pointer(document, "pointermove", 200, 70);
		pointer(document, "pointermove", 450, 70);
		assert.ok(changes.length > 0, "the card moved while dragging");
		assert.deepEqual(s.columns.doing, ["a", "c"]);
		assert.ok(host.querySelector("[data-slot=kanban]").getAttribute("data-dragging") === "true");
		pointer(document, "pointermove", 750, 300);
		pointer(document, "pointerup", 750, 300);

		assert.deepEqual(s.columns, { todo: ["b"], doing: ["c"], done: ["a"] });
		assert.equal(commits.length, 1);
		assert.equal(commits[0][1].kind, "item");
		assert.equal(commits[0][1].activeContainer, "todo");
		assert.equal(commits[0][1].overContainer, "done");
		assert.ok(host.querySelector("[data-slot=kanban]").getAttribute("data-dragging") === "false");
	} finally {
		cleanup();
		restore();
	}
});

test("restoreOnCancel puts the board back on Escape", () => {
	layout();
	const { s, host, cleanup } = mount({ restoreOnCancel: true });

	try {
		pointer(handleOf(host, "kanban-item-handle", "a"), "pointerdown", 100, 58);
		pointer(document, "pointermove", 200, 70);
		pointer(document, "pointermove", 450, 70);
		assert.deepEqual(s.columns.todo, ["b"]);
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

		assert.deepEqual(s.columns, { todo: ["a", "b"], doing: ["c"], done: [] });
	} finally {
		cleanup();
		restore();
	}
});

test("a column handle drags columns with the keyboard", async () => {
	layout();
	const { s, host, cleanup } = mount();

	try {
		const handle = handleOf(host, "kanban-column-handle", "todo");

		handle.focus();
		handle.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));
		assert.equal(host.querySelector("[data-slot=kanban]").getAttribute("data-dragging"), "true");
		await tick();
		window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", code: "ArrowRight", bubbles: true, cancelable: true }));
		window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }));

		assert.deepEqual(Object.keys(s.columns), ["doing", "todo", "done"]);
	} finally {
		cleanup();
		restore();
	}
});
