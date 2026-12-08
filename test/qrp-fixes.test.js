import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state, list, when, mount } from "@nemanjan00/qrp";
import {
	Tooltip, TooltipTrigger, TooltipContent,
	DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
	Dialog, DialogContent, DialogTitle,
	Checkbox,
	Popover, PopoverTrigger, PopoverContent
} from "../index.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 5));

const tip = (label) => Tooltip(TooltipTrigger(el("button", { type: "button" }, label)), TooltipContent(label));

test("a popup root's fragment swaps cleanly in a when() branch", () => {
	const s = state({ on: true });
	const host = el("div");
	const { dispose } = mount(host, () => el("div", {}, when(() => s.on,
		() => tip("a"),
		() => DropdownMenu(DropdownMenuTrigger(el("button", { type: "button" }, "b")), DropdownMenuContent(DropdownMenuItem("x"))))));

	assert.equal(host.querySelectorAll("button").length, 1);
	s.on = false;
	assert.equal(host.querySelector("button").textContent, "b");
	s.on = true;
	assert.equal(host.querySelectorAll("button").length, 1);
	assert.equal(host.querySelector("button").textContent, "a");
	dispose();
	assert.equal(host.querySelectorAll("button").length, 0);
});

test("a thunk child returning a popup root's fragment re-renders in place", () => {
	const s = state({ label: "one" });
	const host = el("div", {}, () => tip(s.label));

	s.label = "two";
	s.label = "three";
	assert.equal(host.querySelectorAll("button").length, 1);
	assert.equal(host.querySelector("button").textContent, "three");
});

test("list() rows that are popup roots build, reorder and remove", () => {
	const s = state({ items: ["a", "b", "c"] });
	const host = el("div", {}, list(() => s.items, (x) => x, (x) => tip(x)));
	const labels = () => [...host.querySelectorAll("button")].map((b) => b.textContent).join("");

	assert.equal(labels(), "abc");
	s.items = ["c", "a"];
	assert.equal(labels(), "ca");
	s.items = [];
	assert.equal(host.querySelectorAll("button").length, 0);
});

test("Dialog returnFocus: false leaves focus alone on close; default returns it", async () => {
	const opener = el("button", { type: "button" }, "open");

	document.body.append(opener);

	const run = async (props) => {
		const s = state({ open: false });
		const root = el("div");

		document.body.append(root);

		const { dispose } = mount(root, () => Dialog(Object.assign({ open: () => s.open, onOpenChange: (v) => { s.open = v; } }, props),
			DialogContent(DialogTitle("t"), el("button", { type: "button" }, "inside"))));

		opener.focus();
		s.open = true;
		await tick();
		assert.ok(document.activeElement !== opener, "focus moved into the dialog");
		s.open = false;
		await tick();

		const back = document.activeElement === opener;

		dispose();
		root.remove();

		return back;
	};

	assert.ok(await run({}), "default: focus returns to the opener");
	assert.ok(!(await run({ returnFocus: false })), "returnFocus false: focus is not returned");
	opener.remove();
});

test("boolean aria-* props reach the DOM as \"true\"/\"false\" without ariaProps", () => {
	const s = state({ bad: true });
	const host = el("div", {}, Checkbox({ "aria-invalid": () => s.bad }));
	const box = host.querySelector("[data-slot=checkbox]");

	assert.equal(box.getAttribute("aria-invalid"), "true");
	s.bad = false;
	assert.equal(box.getAttribute("aria-invalid"), "false");
});

test("PopoverContent fallbackAxisSide reaches anchored(): a tall popup moves to the side", async () => {
	const rect = (x, y, w, h) => ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h });
	const run = async (props) => {
		const s = state({ open: false });
		const root = el("div");
		const content = PopoverContent(props, "tall");

		Object.defineProperty(content, "offsetWidth", { value: 300 });
		Object.defineProperty(content, "offsetHeight", { value: window.innerHeight - 100 });
		content.getBoundingClientRect = () => rect(0, 0, 300, window.innerHeight - 100);
		document.body.append(root);

		const { dispose } = mount(root, () => Popover({ open: () => s.open, onOpenChange: (v) => { s.open = v; } },
			PopoverTrigger(el("button", { type: "button" }, "t")), content));

		root.querySelector("button").getBoundingClientRect = () => rect(100, window.innerHeight / 2 - 15, 120, 30);
		s.open = true;
		await tick();

		const side = content.dataset.side;

		s.open = false;
		await tick();
		dispose();
		root.remove();

		return side;
	};

	assert.equal(await run({ side: "bottom" }), "bottom");
	assert.equal(await run({ side: "bottom", fallbackAxisSide: "end" }), "right");
});
