import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, state, mount } from "../index.js";
import {
	CodeBlock,
	CodeBlockContent,
	CodeBlockCopyButton,
	CodeBlockExpandButton,
	CodeBlockHeader,
	CodeBlockLanguage,
	CodeBlockLineActions,
	CodeBlockTitle,
	CodeBlockWrapToggle,
	ansiToLines,
	highlightCode,
	markdownFences,
	parseLineSpec,
	parseUnifiedDiff,
	stripNotationComments,
	useCodeBlockConfig
} from "../reui/index.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const rows = (node) => Array.from(node.querySelectorAll("[data-slot=code-block-line]"));
const texts = (node) => rows(node).map((row) => row.querySelector("[data-slot=code-block-line-content]").textContent);

/** Mounts into the document, so context lookups and focus work. */
const render = (build) => {
	const host = document.createElement("div");

	document.body.append(host);
	mount(host, build);

	return host;
};

test("line specs, fences, notation, ANSI and patches parse like ReUI", () => {
	assert.deepEqual(Array.from(parseLineSpec("2-4,7, x, 5-3")), [2, 3, 4, 7]);
	assert.deepEqual(Array.from(parseLineSpec([1, -2, 3.5, 4])), [1, 4]);

	const parts = markdownFences("Hi\n```tsx\nconst a = 1\n```\nBye\n```js\nopen(");

	assert.deepEqual(parts.map((part) => [part.type, part.language, part.open]), [["text", undefined, false], ["code", "tsx", false], ["text", undefined, false], ["code", "js", true]]);
	assert.equal(parts[1].content, "const a = 1");
	assert.equal(stripNotationComments("a // [!code ++]\nb"), "a\nb");

	const [line] = ansiToLines("\u001b[1m$ \u001b[32mok\u001b[0m done");

	assert.equal(line.text, "$ ok done");
	assert.deepEqual(line.tokens.map((token) => [token.content, token.fontStyle || null]), [["$ ", "bold"], ["ok", "bold"], [" done", null]]);
	assert.ok(line.tokens[1].color.includes("--code-ansi-green"));

	const [file] = parseUnifiedDiff("diff --git a/x.ts b/x.ts\n--- a/x.ts\n+++ b/x.ts\n@@ -3,2 +3,2 @@ fn\n a\n-b\n+c");

	assert.equal(file.file, "x.ts");
	assert.deepEqual([file.added, file.removed], [1, 1]);
	assert.deepEqual(file.lines.map((entry) => [entry.text, entry.state && (entry.state.diff || entry.state.level), entry.gutter]), [
		["fn", "info", " ·  ·"],
		["a", undefined, " 3  3"],
		["b", "remove", " 4   "],
		["c", "add", "    4"]
	]);
});

test("a plain CodeBlock renders one row per line with a <br> for blanks", () => {
	const node = CodeBlock({ code: "one\n\nthree", showLineNumbers: true, startLine: 10, label: "Snippet" });

	assert.equal(node.getAttribute("data-slot"), "code-block");
	assert.deepEqual(rows(node).map((row) => row.getAttribute("data-code-line")), ["10", "11", "12"]);
	assert.deepEqual(texts(node), ["one", "", "three"]);
	assert.ok(rows(node)[1].querySelector("br"));
	assert.equal(node.querySelector("pre").getAttribute("data-code-line-numbers"), "true");
	assert.equal(node.querySelector("[data-slot=code-block-viewport]").getAttribute("aria-label"), "Snippet");
	assert.equal(node.hasAttribute("data-has-header"), false);
});

test("highlightCode tokenizes with shiki and merges prop line state", () => {
	return highlightCode("const a = 1\nconst b = 2", { language: "ts", highlightedLines: "2", diff: { added: [1] }, highlightedWords: ["b"] }).then((lines) => {
		assert.equal(lines.length, 2);
		assert.ok(lines[0].tokens.some((token) => token.color && token.colorDark));
		assert.deepEqual(lines[0].state, { diff: "add" });
		assert.deepEqual(lines[1].state, { highlighted: true });
		assert.ok(lines[1].tokens.some((token) => token.word && token.content === "b"));
	});
});

test("CodeBlock swaps plain text for highlighted tokens and tracks reactive specs", () => {
	const s = state({ focused: "1" });
	const node = CodeBlock({ code: "let x = 1\nlet y = 2", language: "javascript", focusedLines: () => s.focused });

	assert.equal(node.querySelectorAll("[data-slot=code-block-token]").length, 0, "plain text first");

	const until = (check) => tick().then(() => (check() ? null : until(check)));

	return until(() => node.querySelectorAll("[data-slot=code-block-token]").length > 0).then(() => {
		assert.equal(rows(node)[0].getAttribute("data-focused"), "true");
		assert.equal(rows(node)[1].getAttribute("data-blurred"), "true");
		s.focused = "2";
		return until(() => rows(node)[1].getAttribute("data-focused") === "true");
	}).then(() => {
		assert.equal(rows(node)[0].getAttribute("data-blurred"), "true");
	});
});

test("pre-built lines carry diff, level and gutter state onto rows", () => {
	const node = CodeBlock({
		showLineNumbers: true,
		lines: [
			{ number: 1, text: "a", tokens: [{ content: "a", color: "#f00" }], state: { diff: "add" }, gutter: " 1" },
			{ number: 2, text: "b", tokens: [{ content: "b" }], state: { level: "error", highlighted: true } }
		]
	});
	const [first, second] = rows(node);

	assert.equal(node.getAttribute("data-has-diff"), "true");
	assert.equal(first.getAttribute("data-diff"), "add");
	assert.equal(first.getAttribute("data-gutter"), " 1");
	assert.equal(first.querySelector("[data-slot=code-block-token]").style.getPropertyValue("--cb-c"), "#f00");
	assert.equal(second.getAttribute("data-level"), "error");
	assert.equal(second.getAttribute("data-highlighted"), "true");
	assert.equal(second.querySelector("[data-slot=code-block-token]"), null, "an unstyled token is a bare span");
});

test("selection: click toggles, shift-click extends, keyboard moves and toggles", () => {
	const s = state({ selected: [] });
	const seen = [];
	const host = render(() => CodeBlock({
		code: "a\nb\nc\nd",
		selectable: true,
		selectedLines: [s, "selected"],
		onSelectedLinesChange: (lines) => seen.push(lines)
	}));
	const viewport = host.querySelector("[data-slot=code-block-viewport]");

	assert.equal(host.querySelector("pre").getAttribute("role"), "listbox");
	rows(host)[1].click();
	assert.deepEqual(s.selected, [2]);
	assert.equal(rows(host)[1].getAttribute("aria-selected"), "true");
	rows(host)[3].dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true }));
	assert.deepEqual(s.selected, [2, 3, 4]);
	rows(host)[2].click();
	assert.deepEqual(s.selected, [2, 4]);

	const press = (key, shiftKey = false) => viewport.dispatchEvent(new KeyboardEvent("keydown", { key, shiftKey, bubbles: true }));

	press("ArrowDown");
	assert.ok(viewport.getAttribute("aria-activedescendant") === rows(host)[0].id);
	assert.equal(rows(host)[0].getAttribute("data-active"), "true");
	press("Enter");
	assert.deepEqual(s.selected, [1, 2, 4]);
	press("End");
	assert.ok(viewport.getAttribute("aria-activedescendant") === rows(host)[3].id);
	press("Escape");
	assert.equal(viewport.hasAttribute("aria-activedescendant"), false);
	assert.equal(seen.length, 4);
	host.remove();
});

test("folding hides a region's lines behind a marker and nests", () => {
	const code = "a {\n  b {\n    c\n  }\n}\nz";
	const host = render(() => CodeBlock({ code, foldable: true, showLineNumbers: true, defaultFolded: [2] }));
	const toggles = () => Array.from(host.querySelectorAll("[data-slot=code-block-fold-toggle]"));

	assert.equal(host.querySelector("[data-slot=code-block]").getAttribute("data-gutter-channel"), "true");
	assert.deepEqual(toggles().map((button) => button.getAttribute("aria-label")), ["Fold lines 1 to 4", "Unfold lines 2 to 3"]);
	assert.deepEqual(texts(host), ["a {", "  b {... 1 lines", "  }", "}", "z"]);
	toggles()[0].click();
	assert.deepEqual(texts(host), ["a {... 3 lines", "}", "z"]);
	toggles()[0].click();
	assert.deepEqual(texts(host), ["a {", "  b {... 1 lines", "  }", "}", "z"], "the inner fold survives");
	host.querySelector("[data-slot=code-block-fold-marker]").click();
	assert.equal(texts(host).length, 6);
	host.remove();
});

test("chrome: header, language, wrap toggle and an inline copy button", () => {
	const writes = [];
	const copied = [];

	Object.defineProperty(navigator, "clipboard", { value: { writeText: (text) => {
		writes.push(text);
		return Promise.resolve();
	} }, configurable: true });

	const host = render(() => CodeBlock({ code: "x // [!code ++]", language: "ts" },
		CodeBlockHeader(CodeBlockTitle("x.ts"), CodeBlockLanguage(), CodeBlockWrapToggle(), CodeBlockCopyButton({ onCopy: (value) => copied.push(value) }))));
	const root = host.querySelector("[data-slot=code-block]");
	const copy = host.querySelector("[data-slot=code-block-copy]");
	const wrap = host.querySelector("[data-slot=code-block-wrap-toggle]");

	return tick().then(() => {
		assert.equal(root.getAttribute("data-has-header"), "true");
		assert.equal(host.querySelector("[data-slot=code-block-language]").textContent, "typescript");
		assert.equal(copy.getAttribute("data-position"), "inline");
		assert.ok(copy.className.includes("size-8"));
		assert.equal(wrap.getAttribute("aria-pressed"), "false");
		wrap.click();
		assert.equal(wrap.getAttribute("aria-pressed"), "true");
		assert.equal(wrap.textContent, "No wrap");
		assert.equal(host.querySelector("pre").getAttribute("data-wrap"), "true");
		copy.click();
		return tick();
	}).then(() => {
		assert.deepEqual(writes, ["x"]);
		assert.deepEqual(copied, ["x"]);
		assert.equal(copy.getAttribute("aria-label"), "Copied");
		host.remove();
	});
});

test("copy reports a failure when the Clipboard API is missing", () => {
	const errors = [];

	Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });

	const host = render(() => CodeBlock({ code: "x" }, CodeBlockCopyButton({ onCopyError: (error) => errors.push(error) })));
	const copy = host.querySelector("[data-slot=code-block-copy]");

	copy.click();
	assert.equal(errors.length, 1);
	assert.equal(copy.getAttribute("data-copy-failed"), "true");
	assert.equal(copy.getAttribute("data-copied"), null);
	host.remove();
});

test("a pinned copy button floats over the surface and hides until hover", () => {
	const node = CodeBlock({ code: "x" }, CodeBlockCopyButton());
	const copy = node.querySelector("[data-slot=code-block-copy]");

	assert.equal(copy.getAttribute("data-position"), "pinned");
	assert.ok(copy.className.includes("opacity-0"));
	assert.ok(!copy.className.split(" ").includes("transition-all"));
});

test("CodeBlockContent composes the surface where it is placed; expand follows maxLines", () => {
	const code = Array.from({ length: 12 }, (_, index) => `line ${index + 1}`).join("\n");
	const seen = [];
	const host = render(() => CodeBlock({ code, maxLines: 4 },
		useCodeBlockConfig(el("section", {}, CodeBlockContent()), (config) => seen.push(config && config.expanded)),
		CodeBlockExpandButton()));
	const section = host.querySelector("section");
	const content = section.querySelector("[data-slot=code-block-content]");
	const expand = host.querySelector("[data-slot=code-block-expand]");

	return tick().then(() => {
		assert.equal(host.querySelectorAll("[data-slot=code-block-content]").length, 1);
		assert.ok(content.querySelector("[data-slot=code-block-viewport]"));
		assert.ok(!content.className.includes("overflow-hidden"), "composed surfaces do not scroll themselves");
		assert.equal(expand.hasAttribute("hidden"), false);
		assert.equal(expand.getAttribute("data-state"), "collapsed");
		expand.querySelector("button").click();
		assert.equal(expand.getAttribute("data-state"), "expanded");
		assert.equal(expand.querySelector("button").textContent, "Show less");
		assert.equal(seen[seen.length - 1], true);
		host.remove();
	});
});

test("line actions render once, inside the hovered row, with its state", () => {
	const lines = [{ number: 1, text: "a", tokens: [{ content: "a" }] }, { number: 2, text: "b", tokens: [{ content: "b" }], state: { level: "error" } }];
	const host = render(() => CodeBlock({ lines },
		CodeBlockLineActions(({ line, state: lineState }) => (lineState && lineState.level ? el("button", {}, `Fix ${line}`) : null))));
	const pre = host.querySelector("pre");

	rows(host)[1].dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));

	return tick().then(() => {
		const groups = host.querySelectorAll("[data-slot=code-block-line-actions]");

		assert.equal(groups.length, 1);
		assert.equal(groups[0].textContent, "Fix 2");
		assert.ok(groups[0].parentNode === rows(host)[1]);
		pre.dispatchEvent(new PointerEvent("pointerleave"));
		assert.equal(host.querySelectorAll("[data-slot=code-block-line-actions]").length, 0);
		host.remove();
	});
});
