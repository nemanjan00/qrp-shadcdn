// The docs site builder (tools/docs): markdown, highlighting, the API
// reference from .d.ts, header comments, and the content model it builds.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { render, inline, slugify } from "../tools/docs/src/markdown/index.js";
import { highlight } from "../tools/docs/client/highlight/index.js";
import api from "../tools/docs/src/api/index.js";
import content from "../tools/docs/src/content/index.js";
import pages from "../tools/docs/src/pages/index.js";
import llms from "../tools/docs/src/llms/index.js";

const ROOT = path.resolve(".");

test("markdown: front matter, headings with ids, code, lists, tables", () => {
	const source = [
		"---",
		"title: Hello",
		"description: A page.",
		"---",
		"",
		"# Hello",
		"",
		"Some `code` and a [link](../README.md).",
		"",
		"## Install it",
		"",
		"- one",
		"- two",
		"  - nested",
		"",
		"```bash",
		"npm i x",
		"```",
		"",
		"| A | B |",
		"| :-- | :-- |",
		"| `a \\| b` | 2 |"
	].join("\n");
	const rendered = render(source, { link: (href) => `L:${href}` });

	assert.equal(rendered.title, "Hello");
	assert.equal(rendered.description, "A page.");
	assert.deepEqual(rendered.headings.map((heading) => heading.id), ["hello", "install-it"]);
	assert.match(rendered.html, /<a href="L:..\/README.md">link<\/a>/);
	assert.match(rendered.html, /<ul><li>one<\/li><li>two\s*<ul><li>nested<\/li><\/ul><\/li><\/ul>/);
	assert.match(rendered.html, /<span class="tok-f">npm<\/span>/);
	assert.match(rendered.html, /<td><code>a \| b<\/code><\/td>/);
});

test("markdown: inline escapes HTML outside and inside code", () => {
	assert.equal(inline("<b> `<i>`"), "&lt;b&gt; <code>&lt;i&gt;</code>");
	assert.equal(slugify("API <em>Reference</em>!"), "api-reference");
});

test("highlight: keywords, strings, comments and calls, escaped", () => {
	const html = highlight("const a = f(\"<x>\"); // note", "js");

	assert.match(html, /<span class="tok-k">const<\/span>/);
	assert.match(html, /<span class="tok-f">f<\/span>/);
	assert.match(html, /<span class="tok-s">&quot;&lt;x&gt;&quot;<\/span>/);
	assert.match(html, /<span class="tok-c">\/\/ note<\/span>/);
	assert.equal(highlight("<a>", "unknown"), "&lt;a&gt;");
});

test("api: a component's exports and the interfaces they reach", () => {
	const parsed = api.parse([
		"/** Size. */",
		"export type Size = \"sm\" | \"lg\";",
		"export interface ThingProps extends BaseProps {",
		"\t/** How big. */",
		"\tsize?: Size;",
		"\tonChange?: (value: number) => void;",
		"}",
		"export const Thing: QsComponent<ThingProps>;",
		"export function thingVariants(props?: { size?: Size }): string;"
	].join("\n"));
	const reference = api.reference(parsed, api.exportsOf("export const Thing = 1;\nexport function thingVariants() {}\nexport { other as Alias };"));

	assert.deepEqual(reference.declared, ["Thing", "thingVariants"]);
	assert.match(reference.markdown, /#### ThingProps/);
	assert.match(reference.markdown, /\| `size\?` \| `Size` \| How big\. \|/);
	assert.match(reference.markdown, /\| `onChange\?` \| `\(value: number\) => void` \| - \|/);
	assert.match(reference.dts, /export type Size/);
});

test("content: header comments become prose plus fenced code", () => {
	const doc = content.headerDoc([
		"/**",
		" * components/thing.js — Thing: a thing that does stuff.",
		" *",
		" *   Thing({ size: \"sm\" })",
		" *",
		" * - a list item",
		" *   continued",
		" * https://example.com/thing",
		" */"
	].join("\n"));

	assert.equal(doc.summary, "A thing that does stuff.");
	assert.match(doc.markdown, /```js\nThing\(\{ size: "sm" \}\)\n```/);
	assert.match(doc.markdown, /- a list item\n {2}continued/);
	assert.doesNotMatch(doc.markdown, /example\.com/);
});

test("content + pages: every component, pattern, block and template gets a page and a twin", () => content.load(ROOT).then((model) => {
	assert.ok(model.components.length > 90);
	assert.equal(model.examples.length, model.families.reduce((sum, family) => sum + family.examples.length, 0));
	assert.ok(model.examples.every((example) => example.component), "every example belongs to a component page");
	assert.ok(model.components.every((component) => component.description), "every component has a description");

	const list = pages.build(model, { homepage: "https://example.test" });
	const urls = new Set(list.map((page) => page.url));

	assert.equal(urls.size, list.length, "page urls are unique");
	model.examples.forEach((example) => assert.ok(urls.has(example.url), example.url));
	model.blocks.forEach((block) => assert.ok(urls.has(block.url), block.url));
	model.templates.forEach((template) => assert.ok(urls.has(template.url), template.url));
	assert.ok(list.filter((page) => !page.noIndex).every((page) => page.md && page.mdUrl.endsWith(".md")), "every page has a markdown twin");
	assert.ok(urls.has("/docs/mcp/"), "the MCP page exists (placeholder or docs/mcp.md)");

	const index = llms.index(model, "https://example.test");
	assert.match(index, /^# qrp-shadcdn/);
	assert.match(index, /npx shadcn@latest add @qrp\/<name>/);
	assert.match(llms.full(model, "https://example.test"), /\(https:\/\/example\.test\/patterns\/rating\/c-rating-1\/\)/);
}));
