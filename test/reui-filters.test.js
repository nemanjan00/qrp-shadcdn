import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import {
	Filters, createFilterQuery, createFilterRule, createFilterGroup, updateFilterRule, moveFilterNodeTo, wrapFilterNodeInGroup,
	unwrapFilterGroup, toggleFilterCombinator, countFilterRules, findFilterRule, coerceFilterValue, getFilterOperator,
	resolveFilterOperators, parseFilterDate, resolveFilterDate, formatFilterDate
} from "../reui/index.js";

const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const press = (key, options = {}) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key, bubbles: true, cancelable: true }, options)));

const fields = [
	{ id: "title", label: "Title", type: "text" },
	{ id: "estimate", label: "Estimate", type: "number" },
	{ id: "status", label: "Status", type: "select", options: [{ value: "todo", label: "To do" }, { value: "done", label: "Done" }] },
	{ id: "repo", label: "Repository", fields: [{ id: "stars", label: "Stars", type: "number" }] }
];

const seed = () => createFilterQuery([
	createFilterRule({ id: "a", path: ["title"], operator: "contains", value: "x" }),
	createFilterGroup({ id: "g", combinator: "or", rules: [
		createFilterRule({ id: "b", path: ["estimate"], operator: "gte", value: 3 }),
		createFilterRule({ id: "c", path: ["status"], operator: "is", value: "todo" })
	] }),
	createFilterRule({ id: "d", path: ["repo", "stars"], operator: "gte", value: 100 })
]);

test("the query model is immutable and keeps every node's identity it did not touch", () => {
	const query = seed();
	const next = updateFilterRule(query, "b", { value: 5 });

	assert.equal(findFilterRule(query, "b").value, 3);
	assert.equal(findFilterRule(next, "b").value, 5);
	assert.ok(next.rules[0] === query.rules[0], "untouched sibling is shared");
	assert.equal(countFilterRules(next), 4);

	const moved = moveFilterNodeTo(query, "a", "g", 0);

	assert.deepEqual(moved.rules.map((node) => node.id), ["g", "d"]);
	assert.deepEqual(moved.rules[0].rules.map((node) => node.id), ["a", "b", "c"]);

	const wrapped = wrapFilterNodeInGroup(query, "d", "w");

	assert.equal(wrapped.rules[2].id, "w");
	assert.deepEqual(unwrapFilterGroup(wrapped, "w").rules.map((node) => node.id), ["a", "g", "d"]);
	assert.equal(toggleFilterCombinator(query, "g").rules[1].combinator, "and");
});

test("operators coerce values across arities, and dates parse relative words", () => {
	const operators = resolveFilterOperators({ id: "n", label: "N", type: "number" });

	assert.deepEqual(coerceFilterValue(4, getFilterOperator(operators, "eq"), getFilterOperator(operators, "between")), [4, undefined]);

	const now = new Date(2026, 0, 15);
	const yesterday = parseFilterDate("yesterday", now);

	assert.equal(resolveFilterDate(yesterday, now).getDate(), 14);
	assert.equal(formatFilterDate({ date: "2026-01-15" }, now), "Jan 15, 2026");
});

test("the chip row draws one chip per rule and follows a controlled query", () => {
	const s = state({ query: createFilterQuery([createFilterRule({ id: "s1", path: ["status"], operator: "is", value: "todo" })]) });
	const node = Filters({ fields, query: () => s.query, onQueryChange: (next) => { s.query = next; }, showClear: true, idPrefix: "t" });

	document.body.append(node);

	const chips = () => Array.from(node.querySelectorAll("[data-slot=filter-chip]"));

	assert.equal(chips().length, 1);
	assert.equal(chips()[0].getAttribute("aria-label"), "Status is To do");

	s.query = updateFilterRule(s.query, "s1", { value: "done" });
	assert.equal(chips()[0].getAttribute("aria-label"), "Status is Done");

	Array.from(node.querySelectorAll("button")).find((button) => button.textContent === "Clear").click();
	assert.equal(countFilterRules(s.query), 0);
	assert.equal(chips().length, 0);
	node.remove();
});

test("the advanced builder draws the tree: where, toggle, echo, nested groups and inline values", () => {
	const node = Filters({ variant: "advanced", advancedMode: "inline", reorderable: true, fields, defaultQuery: seed(), idPrefix: "t" });

	document.body.append(node);

	const rows = Array.from(node.querySelectorAll("[data-slot=filter-row]"));

	assert.deepEqual(rows.map((row) => row.dataset.nodeId), ["a", "g", "b", "c", "d"]);
	assert.equal(rows[0].getAttribute("aria-label"), "Title contains, level 1");
	assert.equal(rows[2].dataset.depth, "2");
	assert.equal(rows[0].querySelector("span").textContent, "Where");
	assert.equal(rows[1].querySelector("[data-filter-cell=combinator]").getAttribute("aria-label"), "And, change combinator");
	assert.equal(rows[4].querySelector("span").textContent, "And", "the third row echoes the combinator");
	assert.equal(rows[0].querySelector("input[data-filter-cell=value]").value, "x", "free text is typed in the row");
	assert.equal(rows[0].querySelector("[data-filter-cell=field]").getAttribute("tabindex"), "0", "one tab stop: the first row's first cell");
	assert.equal(node.querySelectorAll("[tabindex='0'][data-filter-cell]").length, 1);
	assert.equal(node.getAttribute("aria-description"), "4 filters applied");
	node.remove();
});

test("the builder edits through one boundary: combinator, inline commit, remove, add", async () => {
	const s = state({ query: seed() });
	const reasons = [];
	const node = Filters({
		variant: "advanced",
		advancedMode: "inline",
		fields,
		query: () => s.query,
		onQueryChange: (next, details) => {
			reasons.push(details.reason);
			s.query = next;
		},
		idPrefix: "t"
	});

	document.body.append(node);

	node.querySelector("[data-node-id=g] [data-filter-cell=combinator]").click();
	assert.equal(s.query.combinator, "or");

	const input = node.querySelector("[data-node-id=a] input");

	input.focus();
	input.value = "migration";
	input.dispatchEvent(new Event("input", { bubbles: true }));
	press("Enter");
	assert.equal(findFilterRule(s.query, "a").value, "migration");

	const stars = node.querySelector("[data-node-id=d] input");

	stars.focus();
	stars.value = "not a number";
	stars.dispatchEvent(new Event("input", { bubbles: true }));
	press("Enter");
	assert.equal(findFilterRule(s.query, "d").value, 100, "an unparseable number snaps back");
	assert.equal(stars.value, "100");

	const field = node.querySelector("[data-node-id=d] [data-filter-cell=field]");

	field.focus();
	press("Delete");
	assert.equal(findFilterRule(s.query, "d"), null);

	const addFilter = Array.from(node.querySelectorAll("[data-slot=filters-advanced-footer] button")).find((button) => button.textContent === "Add filter");

	addFilter.click();
	await wait();
	assert.equal(countFilterRules(s.query), 4);
	assert.equal(s.query.rules[s.query.rules.length - 1].operator, "", "a new row waits for its condition");
	assert.ok(document.querySelector("[data-slot=popover-content] [data-slot=cascader-panel]"), "its attribute picker opens itself");
	assert.deepEqual(reasons, ["combinator", "update", "remove", "add"]);
	node.remove();
});

test("the builder walks cells with the arrows and reorders with Alt+arrows", () => {
	const s = state({ query: seed() });
	const node = Filters({ variant: "advanced", advancedMode: "inline", reorderable: true, fields, query: () => s.query, onQueryChange: (next) => { s.query = next; }, idPrefix: "t" });

	document.body.append(node);

	node.querySelector("[data-node-id=a] [data-filter-cell=field]").focus();
	press("ArrowRight");
	assert.equal(document.activeElement.getAttribute("data-filter-cell"), "operator");
	press("ArrowDown");
	assert.equal(document.activeElement.closest("[data-slot=filter-row]").dataset.nodeId, "g", "the group's combinator is the nearest content cell below");
	press("End");
	assert.equal(document.activeElement.getAttribute("data-filter-cell"), "menu");
	assert.equal(node.querySelectorAll("[tabindex='0'][data-filter-cell]").length, 1, "the tab stop follows focus");

	node.querySelector("[data-node-id=a] [data-filter-cell=drag]").focus();
	press("ArrowDown", { altKey: true });
	assert.deepEqual(s.query.rules.map((rule) => rule.id), ["g", "a", "d"]);
	node.remove();
});

test("a locked builder refuses every edit but keeps its tab stops", () => {
	const s = state({ query: seed() });
	const node = Filters({ variant: "advanced", advancedMode: "inline", fields, readOnly: true, query: () => s.query, onQueryChange: (next) => { s.query = next; }, idPrefix: "t" });

	document.body.append(node);

	const before = s.query;

	node.querySelector("[data-node-id=g] [data-filter-cell=combinator]").click();
	assert.ok(s.query === before);
	assert.equal(node.querySelector("[data-slot=filters-readonly]").textContent.length > 0, true);
	assert.equal(node.querySelector("[data-node-id=a] input").hasAttribute("readonly"), true);
	node.remove();
});

test("the advanced popover trigger carries the count and opens the panel", async () => {
	const node = Filters({ variant: "advanced", fields, defaultQuery: seed(), idPrefix: "t" });

	document.body.append(node);

	assert.equal(node.getAttribute("aria-label"), "Advanced filter, 4 filters applied");
	node.click();
	await wait();

	const panel = document.querySelector("[data-slot=popover-content] [data-slot=filters-advanced]");

	assert.ok(panel);
	assert.equal(panel.querySelectorAll("[data-slot=filter-row]").length, 5);
	node.remove();
});
