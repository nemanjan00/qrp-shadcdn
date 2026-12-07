import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el } from "../index.js";
import { IconTile } from "../reui/index.js";

test("IconTile defaults to an outline span of the default size", () => {
	const node = IconTile(el("svg"));

	assert.equal(node.tagName, "SPAN");
	assert.equal(node.getAttribute("data-slot"), "icon-tile");
	assert.equal(node.getAttribute("data-variant"), "outline");
	assert.equal(node.getAttribute("data-size"), "default");
	assert.ok(node.className.includes("border-border bg-background"));
	assert.ok(node.className.includes("[--icon-tile-size:--spacing(10)]"));
});

test("IconTile takes variant, size, radius and a caller class that wins", () => {
	const node = IconTile({ variant: "elevated", size: "xl", radius: "full", class: "bg-indigo-500 text-white" });

	assert.equal(node.getAttribute("data-variant"), "elevated");
	assert.equal(node.getAttribute("data-size"), "xl");
	assert.ok(node.className.includes("[--icon-tile-radius:calc(infinity*1px)]"));
	assert.ok(node.className.includes("bg-indigo-500"));
	assert.ok(!node.className.includes("bg-muted"));
	assert.ok(!node.className.includes("text-accent-foreground"));
});

test("IconTile renders as another tag", () => {
	const node = IconTile({ as: "a", href: "#", "aria-label": "Open" });

	assert.equal(node.tagName, "A");
	assert.equal(node.getAttribute("href"), "#");
});
