import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Badge, badgeVariants } from "../reui/index.js";

test("Badge is a span with default variant, size and radius", () => {
	const node = Badge("New");

	assert.equal(node.tagName, "SPAN");
	assert.equal(node.dataset.slot, "badge");
	assert.equal(node.textContent, "New");
	["bg-primary", "h-5", "rounded-sm"].forEach((cls) => assert.ok(node.classList.contains(cls), cls));
});

test("Badge takes variant, size and radius, and the caller's class wins", () => {
	const node = Badge({ variant: "success-light", size: "xl", radius: "full", class: "rounded-none" }, "Ok");

	["bg-success/10", "h-6", "rounded-none"].forEach((cls) => assert.ok(node.classList.contains(cls), cls));
	assert.ok(!node.classList.contains("rounded-full"));
	assert.ok(badgeVariants({ variant: "focus-outline" }).includes("text-focus-foreground"));
});

test("Badge renders as another tag through `as`", () => {
	const node = Badge({ as: "a", href: "#", variant: "outline" }, "Link");

	assert.equal(node.tagName, "A");
	assert.equal(node.getAttribute("href"), "#");
	assert.ok(node.classList.contains("border-border"));
});
