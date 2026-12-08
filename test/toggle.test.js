import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Toggle } from "../components/toggle.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";

test("Toggle: as another part's trigger, that part owns data-state; aria-pressed still tracks", () => {
	document.body.append(Tooltip(TooltipTrigger({ asChild: true }, Toggle({ "aria-label": "Pin" }, "P")), TooltipContent("Pin")));

	const toggle = document.querySelector("[data-slot=tooltip-trigger]");

	assert.equal(toggle.getAttribute("data-state"), "closed");
	toggle.click();
	assert.equal(toggle.getAttribute("aria-pressed"), "true");
	assert.notEqual(toggle.getAttribute("data-state"), "on");
	document.body.replaceChildren();
});

test("Toggle: on its own it writes data-state on/off", () => {
	const toggle = Toggle("B");

	assert.equal(toggle.getAttribute("data-state"), "off");
	toggle.click();
	assert.equal(toggle.getAttribute("data-state"), "on");
});
