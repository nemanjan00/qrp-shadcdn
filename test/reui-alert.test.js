import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Alert, AlertTitle, AlertDescription, AlertAction, alertVariants } from "../reui/index.js";

test("Alert is role=alert with its slots and the default variant", () => {
	const node = Alert(AlertTitle("Saved"), AlertDescription("All good"), AlertAction("x"));

	assert.equal(node.getAttribute("role"), "alert");
	assert.equal(node.dataset.slot, "alert");
	assert.ok(node.className.includes("bg-card text-card-foreground"));
	assert.deepEqual(Array.from(node.children).map((child) => child.dataset.slot), ["alert-title", "alert-description", "alert-action"]);
	assert.ok(node.querySelector("[data-slot=alert-action]").className.includes("sm:col-start-3"));
});

test("Alert variants switch the tone and follow a thunk", () => {
	const s = state({ variant: "info" });
	const node = Alert({ variant: () => s.variant });

	assert.ok(node.className.includes("border-info/30"));
	s.variant = "invert";
	assert.ok(node.className.includes("bg-invert"));
	assert.ok(!node.className.includes("border-info/30"));
	assert.ok(alertVariants({ variant: "success" }).includes("[&>svg]:text-success"));
});

test("a caller's line-clamp on AlertDescription replaces its grid display", () => {
	const plain = AlertDescription("text");
	const clamped = AlertDescription({ class: "line-clamp-1" }, "text");

	assert.ok(plain.classList.contains("grid"));
	assert.ok(!clamped.classList.contains("grid"));
	assert.ok(clamped.classList.contains("line-clamp-1"));
});
