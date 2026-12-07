import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader } from "../index.js";

test("Message lays out avatar and content on the start side", () => {
	const node = Message(MessageAvatar("JW"), MessageContent(MessageHeader("Jonas"), "Hi", MessageFooter("Read")));

	assert.equal(node.getAttribute("data-slot"), "message");
	assert.equal(node.getAttribute("data-align"), "start");
	assert.ok(node.className.includes("data-[align=end]:flex-row-reverse"));
	assert.equal(node.children[0].getAttribute("data-slot"), "message-avatar");
	assert.equal(node.children[1].getAttribute("data-slot"), "message-content");

	const [header, , footer] = node.children[1].childNodes;

	assert.equal(header.getAttribute("data-slot"), "message-header");
	assert.equal(footer.getAttribute("data-slot"), "message-footer");
	assert.ok(footer.className.includes("group-data-[align=end]/message:justify-end"));
});

test("Message align follows a thunk", () => {
	const s = state({ align: "start" });
	const node = Message({ align: () => s.align });

	assert.equal(node.getAttribute("data-align"), "start");
	s.align = "end";
	assert.equal(node.getAttribute("data-align"), "end");
});

test("MessageGroup stacks turns and merges caller classes", () => {
	const group = MessageGroup({ class: "gap-4" }, Message(), Message({ align: "end" }));

	assert.equal(group.getAttribute("data-slot"), "message-group");
	assert.ok(group.className.includes("gap-4"));
	assert.ok(!group.className.includes("gap-2"));
	assert.equal(group.children.length, 2);
	assert.equal(group.children[1].getAttribute("data-align"), "end");
});
