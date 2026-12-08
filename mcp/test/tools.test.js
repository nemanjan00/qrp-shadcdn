import { test } from "node:test";
import assert from "node:assert/strict";
import helpers from "./helpers/index.js";

const tools = () => helpers.context().then((built) => built.tools);

test("search: ranks by the query, honours type and component hints, scores relative to the top", () => tools().then((t) => {
	const answer = t.search({ query: "kanban board", type: "example", limit: 3 });
	assert.equal(answer.results.length, 3);
	assert.ok(answer.results.every((row) => row.kind === "example" && row.family === "kanban"));
	assert.equal(answer.results[0].score, 100);
	assert.equal(answer.results[0].install, `npx shadcn@latest add @qrp/${answer.results[0].name} --yes`);
	assert.ok(answer.componentDigests.kanban.startsWith("Kanban("));
	const grids = t.search({ query: "pagination", component: "data-grid", limit: 5 });
	assert.ok(grids.results.every((row) => row.name === "data-grid" || (row.components || []).includes("data-grid") || row.family === "data-grid"));
	const blocks = t.search({ query: "pricing", type: "block", group: "marketing" });
	assert.deepEqual(blocks.results.slice(0, 2).map((row) => row.name).sort(), ["pricing-01", "pricing-02"]);
	assert.ok(blocks.results.every((row) => row.group === "marketing"));
}));

test("search: a weak match says so", () => tools().then((t) => {
	const answer = t.search({ query: "spaceship cockpit telemetry" });
	assert.equal(answer.weakMatch, true);
	assert.ok(answer.unmatchedTerms.includes("spaceship"));
	assert.ok(answer.results[0].missedTerms.includes("cockpit"));
}));

test("list_components and list_example_categories cover stock and ReUI", () => tools().then((t) => {
	const all = t.list_components({});
	assert.ok(all.count >= 90);
	assert.ok(all.components.some((component) => component.name === "button" && component.library === "shadcn"));
	assert.ok(all.components.some((component) => component.name === "data-grid" && component.entry === "@nemanjan00/qrp-shadcdn/reui/data-grid"));
	assert.ok(all.icons.includes("CheckIcon"));
	const reui = t.list_components({ library: "reui" });
	assert.ok(reui.components.every((component) => component.library === "reui"));
	const families = t.list_example_categories();
	assert.equal(families.examples, families.categories.reduce((sum, entry) => sum + entry.count, 0));
	assert.ok(families.categories.some((entry) => entry.family === "data-grid" && entry.component === "data-grid"));
}));

test("get_component: declarations and props from the .d.ts, by name, title or export", () => tools().then((t) => {
	const answer = t.get_component({ names: ["button", "DataGridTable", "reui-badge", "buton"] });
	const [button, grid, badge, missing] = answer.components;
	assert.equal(button.exports[0].name, "Button");
	assert.ok(button.exports[0].declaration.includes("export const Button: QsComponent<ButtonProps"));
	assert.deepEqual(button.exports[0].props.map((prop) => prop.name), ["variant", "size"]);
	assert.ok(button.exports[0].props[0].values.includes("outline"));
	assert.ok(button.types.some((text) => text.includes("ButtonVariant")));
	assert.equal(button.npm.import.includes("from \"@nemanjan00/qrp-shadcdn\""), true);
	assert.equal(grid.name, "data-grid");
	assert.equal(grid.exports[0].name, "DataGrid");
	assert.ok(grid.npm.install.includes("@tanstack/table-core"));
	assert.equal(badge.entry, "@nemanjan00/qrp-shadcdn/reui/badge");
	assert.ok(badge.exports[0].props.find((prop) => prop.name === "variant").values.includes("success-light"));
	assert.equal(missing.found, false);
	assert.ok(missing.suggestions.includes("button"));
	const only = t.get_component({ names: "dialog", exports: ["DialogContent"] });
	assert.deepEqual(only.components[0].exports.map((entry) => entry.name), ["DialogContent"]);
}));

test("get_examples / get_example: a family first, the source with its imports", () => tools().then((t) => {
	const list = t.get_examples({ component: "dialog", limit: 4 });
	assert.ok(list.examples.slice(0, 4).every((row) => row.family === "dialog"));
	assert.equal(list.examples[0].name, "c-dialog-1");
	assert.equal(t.get_examples({ component: "nope-nothing" }).found, false);
	return t.get_example({ name: "c-badge-1" }).then((example) => {
		assert.equal(example.found, true);
		assert.equal(example.files[0].path, "components/examples/c-badge-1.js");
		assert.ok(example.files[0].content.includes("from \"@nemanjan00/qrp-shadcdn/reui/badge\""));
		// Pinned to the release the registry was built from (tools/registry/src/pins).
		assert.ok(example.dependencies.some((name) => /^@nemanjan00\/qrp-shadcdn@\^\d/.test(name)), example.dependencies.join(" "));
		assert.ok(example.dependencies.some((name) => /^@nemanjan00\/qrp@/.test(name)), example.dependencies.join(" "));
	});
}));

test("blocks: groups, categories, get_block with source and siblings", () => tools().then((t) => {
	const groups = t.list_block_groups();
	["application", "marketing", "ecommerce", "data-grid", "chart", "ai-agents", "solutions"].forEach((group) => assert.ok(groups.groups.some((entry) => entry.group === group), group));
	assert.equal(groups.templates.length, 6);
	const marketing = t.list_block_categories({ group: "marketing" });
	assert.ok(marketing.categories.some((entry) => entry.category === "pricing" && entry.count === 2));
	assert.equal(t.list_block_categories({ group: "nope" }).found, false);
	return Promise.all([t.get_block({ name: "pricing-01" }), t.get_block({ name: "auth-flow" }), t.get_block({ name: "c-badge-1" })]).then(([block, template, wrong]) => {
		assert.equal(block.group, "marketing");
		assert.deepEqual(block.siblings, ["pricing-02"]);
		assert.ok(block.files[0].content.includes("export default function Pricing01"));
		assert.equal(template.name, "template-auth-flow");
		assert.equal(template.kind, "template");
		assert.equal(wrong.found, false);
	});
}));

test("get_install_command: validated names, every form, per style and package manager", () => tools().then((t) => {
	const answer = t.get_install_command({ items: ["@qrp/c-data-grid-1", "button", "datagrid"], style: "base-nova", packageManager: "pnpm" });
	assert.deepEqual(answer.items, ["c-data-grid-1", "button"]);
	assert.deepEqual(answer.unknown, [{ name: "datagrid", found: false, suggestions: ["data-grid"] }]);
	assert.equal(answer.commands.shadcn, "pnpm dlx shadcn@latest add @qrp/c-data-grid-1 @qrp/button --yes");
	assert.equal(answer.commands.fallback, "pnpm dlx @nemanjan00/qrp-shadcdn add c-data-grid-1 button --style base-nova");
	assert.ok(answer.commands.urls[0].endsWith("/r/base-nova/c-data-grid-1.json"));
	assert.equal(answer.npm[0].component, "button");
	assert.equal(answer.componentsJson.style, "base-nova");
	assert.throws(() => t.get_install_command({ items: ["button"], style: "fancy" }), /unknown style/);
}));

test("compose_page: an intent becomes sections with picks; items become main.js", () => tools().then((t) => {
	const plan = t.compose_page({ intent: "pricing page", sections: 3 });
	assert.equal(plan.archetype, "pricing");
	assert.equal(plan.sections.length, 3);
	assert.equal(plan.sections[0].pick.category, "pricing");
	assert.ok(plan.assembled.code.includes("mount(document.getElementById(\"app\")"));
	const page = t.compose_page({ items: ["hero-01", "c-accordion-1", "template-settings", "zzz"] });
	assert.deepEqual(page.assembled.items, ["hero-01", "c-accordion-1"]);
	assert.ok(page.assembled.code.includes("import Hero01 from \"./blocks/hero-01.js\";"));
	assert.ok(page.assembled.code.includes("import CAccordion1 from \"./components/examples/c-accordion-1.js\";"));
	assert.deepEqual(page.unknownItems, ["zzz"]);
	assert.deepEqual(page.notComposable, ["template-settings"]);
	const examples = t.compose_page({ intent: "settings", prefer: "examples", sections: 2 });
	assert.ok(examples.sections.every((section) => !section.pick || section.pick.kind === "example"));
	assert.equal(t.compose_page({}).error.startsWith("Pass"), true);
}));

test("get_agent_skill and get_audit_checklist", () => tools().then((t) => {
	const core = t.get_agent_skill({});
	assert.match(core.version, /^[0-9a-f]{10}$/);
	assert.ok(core.core.includes(`skill version \`${core.version}\``));
	["qrp", "components", "reui", "tailwind", "anti-patterns", "tools"].forEach((topic) => assert.ok(core.topics.some((entry) => entry.topic === topic), topic));
	assert.equal(core.install.recommended, "npx @nemanjan00/qrp-shadcdn-mcp install");
	const topic = t.get_agent_skill({ topic: "qrp" });
	assert.ok(topic.content.includes("thunks are live"));
	assert.equal(t.get_agent_skill({ topic: "nope" }).found, false);
	const checklist = t.get_audit_checklist();
	assert.ok(checklist.checklist.some((area) => area.area === "setup"));
	assert.equal(checklist.handBack.length, 5);
}));

test("get_thumbnail: unknown names come back with suggestions", () => tools().then((t) => t.get_thumbnail({ names: ["c-badge-01"] }).then((answer) => {
	assert.equal(answer.images.length, 0);
	assert.equal(answer.missing[0].found, false);
	assert.ok(answer.missing[0].suggestions.includes("c-badge-1"));
})));

test("get_install_command: a ReUI primitive's own entry and only the optional peers it uses", () => tools().then((t) => {
	const answer = t.get_install_command({ items: ["rating", "data-grid", "code-block", "phone-input"] });
	const byName = Object.fromEntries(answer.npm.map((entry) => [entry.component, entry]));
	assert.equal(byName.rating.import.endsWith("from \"@nemanjan00/qrp-shadcdn/reui/rating\";"), true);
	assert.equal(byName.rating.install.includes("date-fns") || byName.rating.install.includes("@tanstack"), false);
	assert.ok(byName["data-grid"].install.includes("@tanstack/table-core") && !byName["data-grid"].install.includes("date-fns"));
	assert.ok(byName["code-block"].install.includes("shiki"));
	assert.ok(byName["phone-input"].install.includes("libphonenumber-js") && !byName["phone-input"].install.includes("@tanstack"));
}));

test("get_install_command: the npm form pins qrp-shadcdn to the snapshot's release and qrp to its peer range", () => helpers.context().then((built) => {
	const answer = built.tools.get_install_command({ items: ["rating"] });
	const data = built.data;
	assert.ok(data.qrp.range, "the snapshot carries qrp's peer range");
	assert.ok(answer.npm[0].install.startsWith(`npm install @nemanjan00/qrp@${data.qrp.range} @nemanjan00/qrp-shadcdn@^${data.package.version}`), answer.npm[0].install);
}));
