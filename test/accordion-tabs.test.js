import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
	Tabs, TabsList, TabsTrigger, TabsContent,
	Accordion, AccordionItem, AccordionTrigger, AccordionContent
} from "../index.js";

const slots = (root, name) => [...root.querySelectorAll(`[data-slot=${name}]`)];

test("Accordion: Radix's parts — both trigger icons, data-disabled on header and trigger", () => {
	const accordion = Accordion({ type: "single", collapsible: true, defaultValue: "one" },
		AccordionItem({ value: "one" }, AccordionTrigger("One"), AccordionContent("1")),
		AccordionItem({ value: "two", disabled: true }, AccordionTrigger("Two"), AccordionContent("2"))
	);
	const [one, two] = slots(accordion, "accordion-trigger");
	const icons = one.querySelectorAll("svg[data-slot=accordion-trigger-icon]");

	assert.equal(icons.length, 2, "a down and an up chevron");
	assert.ok(icons[1].classList.contains("hidden"), "this style rotates the down one; the up one stays hidden");
	assert.equal(one.hasAttribute("data-disabled"), false);
	assert.equal(two.hasAttribute("data-disabled"), true);
	assert.equal(two.parentElement.tagName, "H3");
	assert.equal(two.parentElement.hasAttribute("data-disabled"), true);
	assert.equal(one.getAttribute("aria-disabled"), "false", "collapsible: the open item can close");
});

test("Accordion: the measured height is only kept while the panel animates", () => {
	const accordion = Accordion({ type: "single", collapsible: true },
		AccordionItem({ value: "one" }, AccordionTrigger("One"), AccordionContent("1")));
	const [trigger] = slots(accordion, "accordion-trigger");
	const [content] = slots(accordion, "accordion-content");

	document.body.append(accordion);
	trigger.click();
	assert.ok(content.style.getPropertyValue("--radix-accordion-content-height"), "set for the open animation");
	assert.ok(content.firstElementChild.classList.contains("h-(--radix-accordion-content-height)"));

	content.dispatchEvent(new Event("animationend"));
	assert.equal(content.style.getPropertyValue("--radix-accordion-content-height"), "", "released once it ends");
	accordion.remove();
});

test("Tabs: the list carries data-orientation like Radix's roving group", () => {
	const tabs = Tabs({ defaultValue: "a", orientation: "vertical" },
		TabsList(TabsTrigger({ value: "a" }, "A")), TabsContent({ value: "a" }, "panel"));
	const [list] = slots(tabs, "tabs-list");

	assert.equal(list.dataset.orientation, "vertical");
	assert.equal(list.getAttribute("aria-orientation"), "vertical");
});
