import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Stepper, StepperNav, StepperItem, StepperTrigger, StepperIndicator, StepperSeparator, StepperTitle, StepperPanel, StepperContent } from "../reui/index.js";

const build = (props, stepCount = 3) => {
	const steps = Array.from({ length: stepCount }, (_, i) => i + 1);

	return Stepper(props,
		StepperNav(...steps.map((step) => StepperItem({ step, disabled: step === 3 && props.disableLast },
			StepperTrigger(StepperIndicator(String(step)), StepperTitle(`Step ${step}`)),
			step < stepCount ? StepperSeparator() : null))),
		StepperPanel(...steps.map((step) => StepperContent({ value: step }, `Content ${step}`))));
};

const triggers = (node) => Array.from(node.querySelectorAll("[data-slot=stepper-trigger]"));
const contents = (node) => Array.from(node.querySelectorAll("[data-slot=stepper-content]")).map((item) => item.textContent);
const states = (node) => Array.from(node.querySelectorAll("[data-slot=stepper-item]")).map((item) => item.getAttribute("data-state"));

test("Stepper marks steps before the active one completed and shows only its content", () => {
	const node = build({ defaultValue: 2 });

	assert.equal(node.getAttribute("role"), "tablist");
	assert.equal(node.getAttribute("aria-orientation"), "horizontal");
	assert.deepEqual(states(node), ["completed", "active", "inactive"]);
	assert.deepEqual(contents(node), ["Content 2"]);
	assert.equal(node.querySelector("[data-slot=stepper-nav]").getAttribute("data-state"), "2");

	const tabs = triggers(node);

	assert.equal(tabs[1].getAttribute("aria-selected"), "true");
	assert.equal(tabs[1].id, "stepper-tab-2");
	assert.equal(tabs[1].getAttribute("aria-controls"), "stepper-panel-2");
	assert.deepEqual(tabs.map((tab) => tab.tabIndex), [-1, 0, -1]);
	assert.equal(node.querySelector("[data-slot=stepper-separator]").getAttribute("data-state"), "completed");
});

test("clicking a trigger selects its step and writes a [state, key] value", () => {
	const s = state({ step: 1 });
	const seen = [];
	const node = build({ value: [s, "step"], onValueChange: (value) => seen.push(value) });

	document.body.append(node);
	triggers(node)[2].click();
	assert.equal(s.step, 3);
	assert.deepEqual(seen, [3]);
	assert.deepEqual(contents(node), ["Content 3"]);
	assert.deepEqual(states(node), ["completed", "completed", "active"]);

	s.step = 1;
	assert.deepEqual(contents(node), ["Content 1"]);
	node.remove();
});

test("arrow keys, Home and End move focus; Enter selects", () => {
	const node = build({});

	document.body.append(node);

	const tabs = triggers(node);
	const press = (key) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

	tabs[0].focus();
	press("ArrowRight");
	assert.ok(document.activeElement === tabs[1]);
	press("ArrowLeft");
	press("ArrowLeft");
	assert.ok(document.activeElement === tabs[2], "wraps around");
	press("Home");
	assert.ok(document.activeElement === tabs[0]);
	press("End");
	assert.ok(document.activeElement === tabs[2]);
	press("Enter");
	assert.deepEqual(contents(node), ["Content 3"]);
	node.remove();
});

test("a disabled item disables its trigger; indicators replace the badge content", () => {
	const node = Stepper({ defaultValue: 2, indicators: { completed: () => "done" } },
		StepperNav(
			StepperItem({ step: 1 }, StepperTrigger(StepperIndicator("1"))),
			StepperItem({ step: 2, disabled: true }, StepperTrigger(StepperIndicator("2")))));

	const badges = Array.from(node.querySelectorAll("[data-slot=stepper-indicator]"));

	assert.equal(badges[0].textContent, "done");
	assert.equal(badges[1].textContent, "2");
	assert.ok(triggers(node)[1].disabled);
});

test("forceMount keeps inactive content mounted but hidden", () => {
	const node = Stepper({ defaultValue: 1 },
		StepperPanel(StepperContent({ value: 1 }, "one"), StepperContent({ value: 2, forceMount: true }, "two")));

	const items = Array.from(node.querySelectorAll("[data-slot=stepper-content]"));

	assert.equal(items.length, 2);
	assert.ok(items[1].hidden);
	assert.ok(items[1].classList.contains("hidden"));
});

test("a list of indicator nodes is copied into every step it applies to", () => {
	const icon = document.createElement("svg");
	const label = document.createElement("span");

	label.textContent = "Completed";

	const node = Stepper({ defaultValue: 3, indicators: { completed: [icon, label] } },
		StepperNav(
			StepperItem({ step: 1 }, StepperTrigger(StepperIndicator("1"))),
			StepperItem({ step: 2 }, StepperTrigger(StepperIndicator("2"))),
			StepperItem({ step: 3 }, StepperTrigger(StepperIndicator("3")))));

	const inners = Array.from(node.querySelectorAll("[data-slot=stepper-indicator] > div"));

	assert.deepEqual(inners.map((inner) => inner.childNodes.length), [2, 2, 1]);
	assert.deepEqual(inners.map((inner) => inner.textContent), ["Completed", "Completed", "3"]);
	assert.ok(inners[0].firstChild !== inners[1].firstChild);
});

test("choosing the current step still reports it, as ReUI does", () => {
	const seen = [];
	const node = build({ defaultValue: 2, onValueChange: (step) => seen.push(step) });
	const tabs = triggers(node);

	tabs[1].click();
	tabs[0].click();

	assert.deepEqual(seen, [2, 1]);
	assert.deepEqual(states(node), ["active", "inactive", "inactive"]);
});

test("a trigger's own id and aria-controls replace the derived ones", () => {
	const node = Stepper({ defaultValue: 1 },
		StepperNav(StepperItem({ step: 1 }, StepperTrigger({ id: "phase-1", "aria-controls": "panel" }, "One"))));
	const tab = triggers(node)[0];

	assert.equal(tab.id, "phase-1");
	assert.equal(tab.getAttribute("aria-controls"), "panel");
});
