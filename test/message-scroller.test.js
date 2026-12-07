import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state, list, mount } from "../index.js";
import {
	MessageScrollerProvider, MessageScroller, MessageScrollerViewport, MessageScrollerContent,
	MessageScrollerItem, MessageScrollerButton, useMessageScroller, useMessageScrollerScrollable,
	useMessageScrollerVisibility
} from "../index.js";

const frame = () => new Promise((resolve) => setTimeout(resolve, 30));

/** A mounted transcript; `turns` is reactive. */
const render = (props = {}, turns = [{ id: "q1", anchor: true }, { id: "a1", anchor: false }]) => {
	const s = state({ turns });
	const host = document.createElement("div");

	document.body.append(host);

	const mounted = mount(host, () => MessageScrollerProvider(props,
		MessageScroller(
			MessageScrollerViewport({ "aria-label": "Transcript" },
				MessageScrollerContent({ class: "gap-5" },
					list(() => s.turns, (turn) => turn.id, (turn) => MessageScrollerItem({ messageId: turn.id, scrollAnchor: turn.anchor }, turn.id)))),
			MessageScrollerButton())));

	const q = (selector) => host.querySelector(selector);

	return { s, host, q, dispose: () => { mounted.dispose(); host.remove(); } };
};

test("MessageScroller renders the primitive's slots, roles and defaults", async () => {
	const { q, dispose } = render();

	await frame();

	const root = q("[data-slot=message-scroller]");
	const viewport = q("[data-slot=message-scroller-viewport]");
	const content = q("[data-slot=message-scroller-content]");
	const items = [...content.querySelectorAll("[data-slot=message-scroller-item]")];

	assert.ok(root.className.includes("group/message-scroller"));
	assert.equal(viewport.getAttribute("role"), "region");
	assert.equal(viewport.getAttribute("aria-label"), "Transcript");
	assert.equal(viewport.getAttribute("tabindex"), "0");
	assert.equal(content.getAttribute("role"), "log");
	assert.equal(content.getAttribute("aria-relevant"), "additions");
	assert.ok(content.className.includes("gap-5"));
	assert.ok(!content.className.includes("gap-8"));
	assert.equal(items.length, 2);
	assert.equal(items[0].getAttribute("data-message-id"), "q1");
	assert.equal(items[0].getAttribute("data-scroll-anchor"), "true");
	assert.equal(items[1].getAttribute("data-scroll-anchor"), "false");

	// The trailing spacer stays last and hidden while nothing needs it.
	const spacer = content.lastElementChild;

	assert.ok(spacer.hasAttribute("data-message-scroller-spacer"));
	assert.equal(spacer.hidden, true);
	assert.equal(spacer.getAttribute("aria-hidden"), "true");
	dispose();
});

test("MessageScrollerButton is inert and out of the tab order with nowhere to go", async () => {
	const { q, dispose } = render();

	await frame();

	const button = q("[data-slot=message-scroller-button]");

	assert.equal(button.tagName, "BUTTON");
	assert.equal(button.getAttribute("type"), "button");
	assert.equal(button.getAttribute("data-direction"), "end");
	assert.equal(button.getAttribute("data-variant"), "secondary");
	assert.equal(button.getAttribute("data-size"), "icon-sm");
	assert.equal(button.getAttribute("data-active"), "false");
	assert.ok(button.hasAttribute("inert"));
	assert.equal(button.getAttribute("tabindex"), "-1");
	assert.equal(button.querySelector(".sr-only").textContent, "Scroll to end");
	dispose();
});

test("MessageScrollerButton turns active when there is more below, and jumps on click", async () => {
	const { q, dispose } = render({ defaultScrollPosition: "start" });
	const viewport = q("[data-slot=message-scroller-viewport]");
	const calls = [];

	// happy-dom has no layout: fake a viewport with 500px left to scroll.
	Object.defineProperty(viewport, "clientHeight", { value: 100, configurable: true });
	Object.defineProperty(viewport, "scrollHeight", { value: 600, configurable: true });
	viewport.scrollTo = (options) => {
		calls.push(options);
		viewport.scrollTop = options.top;
	};
	q("[data-slot=message-scroller-item]").getBoundingClientRect = () => ({ top: 0, bottom: 600, height: 600, left: 0, right: 0, width: 0 });

	await frame();
	viewport.dispatchEvent(new Event("scroll"));
	await frame();

	const button = q("[data-slot=message-scroller-button]");

	assert.equal(button.getAttribute("data-active"), "true");
	assert.ok(!button.hasAttribute("inert"));
	assert.ok(!button.hasAttribute("tabindex"));
	assert.equal(viewport.getAttribute("data-scrollable"), "end");

	button.click();
	assert.deepEqual(calls.at(-1), { top: 500, behavior: "smooth" });
	dispose();
});

test("useMessageScroller finds the provider around a node and scrolls to a message", async () => {
	const { q, dispose } = render({ scrollMargin: 12 });
	const viewport = q("[data-slot=message-scroller-viewport]");
	const calls = [];

	viewport.scrollTo = (options) => calls.push(options);
	await frame();

	const api = useMessageScroller(viewport);

	assert.equal(api.scrollToMessage("missing"), false);
	viewport.scrollTop = 40;
	assert.equal(api.scrollToMessage("a1", { align: "start", behavior: "smooth" }), true);
	assert.equal(calls.at(-1).behavior, "smooth");
	assert.equal(api.scrollToStart(), true);
	assert.equal(api.scrollToEnd(), true);
	dispose();
});

test("useMessageScrollerScrollable and useMessageScrollerVisibility read reactive state", async () => {
	const { q, s, dispose } = render();
	const viewport = q("[data-slot=message-scroller-viewport]");

	await frame();

	const edges = useMessageScrollerScrollable(viewport);
	const visibility = useMessageScrollerVisibility(viewport);

	assert.equal(edges.start, false);
	assert.equal(edges.end, false);
	assert.equal(visibility.currentAnchorId, null);
	assert.ok(Array.isArray(visibility.visibleMessageIds));

	// Rows added later register with the scroller (scrollToMessage finds them).
	s.turns = [...s.turns, { id: "q2", anchor: true }];
	await frame();
	assert.equal(useMessageScroller(viewport).scrollToMessage("q2"), true);
	dispose();
});

test("MessageScrollerProvider shares one scroller with parts outside the scroll frame", async () => {
	const footer = el("div", { "data-test": "footer" });
	const hostNode = document.createElement("div");

	document.body.append(hostNode);

	const mounted = mount(hostNode, () => el("div", MessageScrollerProvider(
		MessageScroller(MessageScrollerViewport(MessageScrollerContent(MessageScrollerItem({ messageId: "m1" }, "m1")))),
		footer
	)));

	await frame();
	assert.equal(useMessageScroller(footer).scrollToMessage("m1"), true);
	mounted.dispose();
	hostNode.remove();
});
