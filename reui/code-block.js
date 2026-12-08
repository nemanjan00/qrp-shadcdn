/**
 * reui/code-block.js — CodeBlock: syntax-highlighted code (lazy shiki), line
 * numbers, highlighted/focused/diff/level lines, word marks, soft wrap,
 * collapse under `maxLines`, line selection, indentation folding, a per-line
 * action group, streaming with stick-to-bottom, copy and download.
 *
 *   CodeBlock({ code, language: "ts", showLineNumbers: true },
 *     CodeBlockHeader(CodeBlockTitle("app.ts"), CodeBlockLanguage(), CodeBlockCopyButton({ class: "ml-auto" })))
 *
 * Children are chrome: the root renders the code surface itself unless a
 * `CodeBlockContent()` is composed among them (inside your own ScrollArea).
 * Ported from ReUI (https://reui.io/docs/components/code-block, MIT, Keenthemes).
 */

import { el, state, list, when, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, variants, read, controllable, uid } from "../utils/index.js";
import { Button } from "../components/button.js";
import {
	highlightCode,
	resolveCodeBlockLanguage,
	stripNotationComments,
	toPlainLines
} from "./code-block-highlight.js";

export {
	codeBlockLanguages,
	codeBlockThemes,
	DEFAULT_CODE_BLOCK_THEMES,
	resolveCodeBlockLanguage,
	parseLineSpec,
	normalizeCode,
	buildWordDecorations,
	stripNotationComments,
	toPlainLines,
	markdownCodeProps,
	markdownFences,
	highlightCode,
	resetCodeBlockHighlighter,
	ansiToLines,
	parseUnifiedDiff
} from "./code-block-highlight.js";

/* ----------------------------------------------------------------- styling */

const ROOT_GHOST_CLASS = "[--code-block-bg:transparent]";
const ROOT_CARD_BG = "[--code-block-bg:var(--card)]";
const ROOT_RADIUS_CLASS = "[--code-block-radius:var(--radius-lg)]";

const ROOT_TOKEN_CLASS = [
	"[--code-block-padding:--spacing(3)]",
	"[--code-block-gutter-width:--spacing(9)]",
	"[--code-block-gutter-gap:--spacing(2.5)]",
	"[--code-block-fold-width:--spacing(4.5)]",
	"[--code-block-number-pad:var(--code-block-gutter-gap)]",
	"data-[gutter-channel]:[--code-block-number-pad:calc(var(--code-block-gutter-gap)+var(--code-block-fold-width))]",
	"data-[has-diff]:[--code-block-gutter-gap:--spacing(4)]",
	"[--code-block-line-height:1.5rem]",
	"[--code-block-font-size:0.8125rem]",
	"[--code-block-copy-inset:--spacing(2)]",
	"[--code-block-header-height:--spacing(9)]",
	"[--code-block-copy-top:var(--code-block-copy-inset)]",
	"data-[has-header]:[--code-block-copy-top:calc(var(--code-block-header-height)+1px+var(--code-block-copy-inset))]",
	"[--code-block-expand-clearance:--spacing(9)]",
	ROOT_CARD_BG,
	"[--code-block-highlight-bg:color-mix(in_oklch,var(--primary)_6%,transparent)]",
	"dark:[--code-block-highlight-bg:color-mix(in_oklch,var(--primary)_12%,transparent)]",
	"[--code-block-highlight-bar:color-mix(in_oklch,var(--primary)_60%,transparent)]",
	"[--code-block-diff-add-bg:color-mix(in_oklch,var(--success)_8%,transparent)]",
	"dark:[--code-block-diff-add-bg:color-mix(in_oklch,var(--success)_12%,transparent)]",
	"[--code-block-diff-remove-bg:color-mix(in_oklch,var(--destructive)_8%,transparent)]",
	"dark:[--code-block-diff-remove-bg:color-mix(in_oklch,var(--destructive)_12%,transparent)]",
	"[--code-block-error-bg:color-mix(in_oklch,var(--destructive)_8%,transparent)]",
	"dark:[--code-block-error-bg:color-mix(in_oklch,var(--destructive)_12%,transparent)]",
	"[--code-block-warning-bg:color-mix(in_oklch,var(--warning)_10%,transparent)]",
	"dark:[--code-block-warning-bg:color-mix(in_oklch,var(--warning)_14%,transparent)]",
	"[--code-block-info-bg:color-mix(in_oklch,var(--info)_8%,transparent)]",
	"dark:[--code-block-info-bg:color-mix(in_oklch,var(--info)_12%,transparent)]",
	"[--code-block-caret-color:var(--primary)]"
].join(" ");

const ROOT_BASE_CLASS = "group/code-block relative flex min-w-0 flex-col rounded-(--code-block-radius) text-left";
const ROOT_SURFACE_CLASS = "border border-border bg-card text-card-foreground bg-clip-padding";

/** Tokens carry only `--cb-c` / `--cb-cd`; these two rules recolour per theme. */
const TOKEN_COLOR_CLASS = "[&_[data-slot=code-block-token]]:text-[color:var(--cb-c,currentColor)] dark:[&_[data-slot=code-block-token]]:text-[color:var(--cb-cd,currentColor)]";

/** Line numbers are a CSS counter, never DOM, so copying yields exact source. */
const LINE_NUMBER_CLASS = [
	"[[data-code-line-numbers]_&]:before:pointer-events-none",
	"[[data-code-line-numbers]_&]:before:sticky",
	"[[data-code-line-numbers]_&]:before:left-0",
	"[[data-code-line-numbers]_&]:before:z-10",
	"[[data-code-line-numbers]_&]:before:-ml-(--code-block-gutter-width)",
	"[[data-code-line-numbers]_&]:before:inline-block",
	"[[data-code-line-numbers]_&]:before:w-(--code-block-gutter-width)",
	"[[data-code-line-numbers]_&]:before:pl-(--code-block-padding)",
	"[[data-code-line-numbers]_&]:before:pr-(--code-block-number-pad)",
	"[[data-code-line-numbers]_&]:before:bg-(--code-block-bg)",
	"[[data-code-line-numbers]_&]:before:text-right",
	"[[data-code-line-numbers]_&]:before:tabular-nums",
	"[[data-code-line-numbers]_&]:before:text-muted-foreground/50",
	"[[data-code-line-numbers]_&]:before:select-none",
	"[[data-code-line-numbers]_&]:before:[counter-increment:cb-line]",
	"[[data-code-line-numbers]_&]:before:content-[counter(cb-line)]",
	"[[data-code-line-numbers]_&[data-gutter]]:before:content-[attr(data-gutter)]",
	"[[data-code-line-numbers]_&[data-gutter]]:before:whitespace-pre"
].join(" ");

const LINE_DIFF_CLASS = [
	"data-[diff]:after:absolute",
	"data-[diff]:after:z-20",
	"data-[diff]:after:left-0",
	"data-[diff]:after:w-(--code-block-padding)",
	"data-[diff]:after:text-center",
	"[[data-code-line-numbers]_&]:data-[diff]:after:-left-(--code-block-gutter-gap)",
	"[[data-code-line-numbers]_&]:data-[diff]:after:w-(--code-block-gutter-gap)",
	"data-[diff]:after:select-none",
	"data-[diff=add]:after:text-success",
	"data-[diff=remove]:after:text-destructive",
	"data-[diff=add]:after:content-['+']",
	"data-[diff=remove]:after:content-['-']"
].join(" ");

const LINE_STATE_CLASS = [
	"data-[highlighted]:bg-(--code-block-highlight-bg)",
	"data-[highlighted]:shadow-[inset_2px_0_0_0_var(--code-block-highlight-bar)]",
	"data-[diff=add]:bg-(--code-block-diff-add-bg)",
	"data-[diff=remove]:bg-(--code-block-diff-remove-bg)",
	"data-[level=error]:bg-(--code-block-error-bg)",
	"data-[level=warning]:bg-(--code-block-warning-bg)",
	"data-[level=info]:bg-(--code-block-info-bg)",
	"data-[selected]:bg-accent",
	"[[data-selectable]_&]:data-[active]:bg-muted/40"
].join(" ");

const LINE_MOTION_CLASS = "[[data-streaming]_&]:animate-in [[data-streaming]_&]:fade-in-0 [[data-streaming]_&]:slide-in-from-bottom-1 [[data-streaming]_&]:duration-150 [[data-streaming]_&]:ease-out motion-reduce:animate-none";

const LINE_FOCUS_CLASS = "data-[blurred]:opacity-40 data-[blurred]:blur-[1.5px] data-[blurred]:transition-[opacity,filter] group-hover/code-block:data-[blurred]:opacity-100 group-hover/code-block:data-[blurred]:blur-none";

const LINE_BASE_CLASS = "relative block min-h-(--code-block-line-height) w-full px-(--code-block-padding) leading-(--code-block-line-height) [[data-code-line-numbers]_&]:pl-0";

const LINE_CLASS = [LINE_BASE_CLASS, LINE_NUMBER_CLASS, LINE_STATE_CLASS, LINE_DIFF_CLASS, LINE_FOCUS_CLASS, LINE_MOTION_CLASS].join(" ");

const WORD_CLASS = "bg-primary/10 ring-primary/20 rounded-sm px-0.5 py-px ring-1 ring-inset";

const FOLD_TOGGLE_CLASS = [
	"text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 sticky z-20 inline-flex size-(--code-block-fold-width) shrink-0 translate-y-[calc((var(--code-block-line-height)-var(--code-block-fold-width))/2)] cursor-pointer items-center justify-center rounded-[4px] align-top outline-none focus-visible:ring-2",
	"-ml-[calc(var(--code-block-fold-width)+0.25rem)]",
	"mr-[0.25rem]",
	"left-[calc(var(--code-block-gutter-width)-var(--code-block-fold-width)-0.25rem)]"
].join(" ");

const FOLD_MARKER_CLASS = "bg-muted/80 text-muted-foreground hover:bg-muted ml-2 inline-flex h-(--code-block-fold-width) translate-y-[calc((var(--code-block-line-height)-var(--code-block-fold-width))/2)] cursor-pointer items-center rounded-sm px-1.5 align-top text-[0.8em] leading-none select-none";

const CARET_CLASS = "ml-0.5 inline-block h-[0.12em] w-[0.55em] translate-y-[0.02em] animate-pulse rounded-[1px] bg-(--code-block-caret-color) motion-reduce:animate-none";

const PINNED_CLASS = "absolute top-(--code-block-copy-top) right-(--code-block-copy-inset) z-20";
const PINNED_HIDDEN_CLASS = "opacity-0 transition-opacity group-hover/code-block:opacity-100 focus-visible:opacity-100";

/**
 * The button the ReUI chrome controls are built on. Their `data-slot` is
 * ReUI's own (code-block-copy…), so they carry ReUI's base-vega button classes
 * verbatim rather than the stock new-york Button's.
 */
export const codeBlockButtonVariants = variants(
	"group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default: "bg-primary text-primary-foreground hover:bg-primary/80",
				outline: "border-border bg-background shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
				secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
				ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
				destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
				link: "text-primary underline-offset-4 hover:underline"
			},
			size: {
				default: "h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
				xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
				sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
				lg: "h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
				icon: "size-9",
				"icon-xs": "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
				"icon-sm": "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md",
				"icon-lg": "size-10"
			}
		},
		defaultVariants: {
			variant: "default",
			size: "default"
		}
	}
);

/* ---------------------------------------------------------------- contexts */

/** The block's controller, read by every part (see `useCodeBlockConfig`). */
const CodeBlockContext = createContext(null);
/** Lets copy/download buttons tell a header placement from a floating one. */
const CodeBlockHeaderContext = createContext(false);

/* ----------------------------------------------------------------- helpers */

const LINE_IDS = new WeakMap();
const lineId = (() => {
	const counter = { next: 0 };

	return (line) => {
		if(!LINE_IDS.has(line)) {
			counter.next += 1;
			LINE_IDS.set(line, counter.next);
		}

		return LINE_IDS.get(line);
	};
})();

/** Memoises a pure function on a primitive key. */
const memo = (keyOf, compute) => {
	const cache = { key: undefined, value: undefined, has: false };

	return () => {
		const key = keyOf();

		if(!cache.has || cache.key !== key) {
			cache.key = key;
			cache.value = compute();
			cache.has = true;
		}

		return cache.value;
	};
};

const readSpec = (value) => {
	const current = read(value);

	return current === undefined ? null : current;
};

const flag = (on) => (on ? "true" : null);

/** Every node in `children` (deep), for spotting composed parts. */
const walkNodes = (children) => children.flat(Infinity).flatMap((child) => {
	if(!child || typeof child !== "object" || typeof child.nodeType !== "number") {
		return [];
	}

	return [child].concat(walkNodes(Array.from(child.childNodes || [])));
});

const svgIcon = (props, ...paths) => el("svg", Object.assign({
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "2",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"aria-hidden": "true"
}, props), ...paths);

/** Indentation fold regions: a region closes when a line returns to its opener's indent. */
const computeFoldRegions = (lines) => {
	const indent = (text) => (/^[ \t]*/.exec(text)[0] || "").replace(/\t/g, "  ").length;
	const close = (open) => (open.last > open.start ? [{ start: open.start, end: open.last }] : []);

	const final = lines.filter((line) => line.text.trim().length > 0).reduce((acc, line) => {
		const own = indent(line.text);
		// Open indents strictly increase up the stack, so popping while the line
		// returns to (or past) the top's indent keeps exactly the shallower ones.
		const keep = acc.stack.filter((open) => own > open.indent);
		const closed = acc.stack.slice(keep.length).reverse().flatMap(close);
		const extended = keep.map((open) => Object.assign({}, open, { last: line.number }));
		const opened = acc.previous && own > acc.previous.indent
			? extended.concat([{ start: acc.previous.number, indent: acc.previous.indent, last: line.number }])
			: extended;

		return { regions: acc.regions.concat(closed), stack: opened, previous: { number: line.number, indent: own } };
	}, { regions: [], stack: [], previous: null });

	return final.regions.concat(final.stack.slice().reverse().flatMap(close)).sort((a, b) => a.start - b.start);
};

/* -------------------------------------------------------------------- root */

/**
 * @param {object} props
 * @param {string|Function} [props.code] source (string or thunk)
 * @param {string|Function} [props.language]
 * @param {object[]|Function} [props.lines] pre-built lines; skips the highlighter
 * @param {{light: string, dark: string}} [props.themes]
 * @param {boolean} [props.highlight] false renders plain text (default true)
 * @param {boolean} [props.showLineNumbers]
 * @param {number|Function} [props.startLine] gutter offset (default 1)
 * @param {boolean|Function|Array} [props.wrap] soft wrap, controlled
 * @param {boolean} [props.defaultWrap]
 * @param {Function} [props.onWrapChange]
 * @param {number} [props.maxLines] collapse above this many lines
 * @param {("default"|"ghost")} [props.variant]
 * @param {string} [props.label] accessible name of the code region
 * @param {*} [props.highlightedLines] line spec (or thunk)
 * @param {*} [props.highlightedWords] word specs (or thunk)
 * @param {*} [props.focusedLines] line spec (or thunk)
 * @param {*} [props.diff] `{ added, removed }` (or thunk)
 * @param {*} [props.lineLevels] `{ error, warning, info }` (or thunk)
 * @param {object[]} [props.transformers] shiki transformers
 * @param {boolean|Function} [props.streaming]
 * @param {boolean} [props.selectable] lines are a multi-select listbox
 * @param {number[]|Function|Array} [props.selectedLines] controlled selection
 * @param {number[]} [props.defaultSelectedLines]
 * @param {Function} [props.onSelectedLinesChange]
 * @param {string} [props.completeAnnouncement]
 * @param {boolean|Function|Array} [props.expanded] collapsed state under maxLines
 * @param {boolean} [props.defaultExpanded]
 * @param {Function} [props.onExpandedChange]
 * @param {boolean} [props.foldable]
 * @param {Array<{start: number, end: number}>} [props.foldRegions]
 * @param {number[]|Function|Array} [props.folded] folded region starts, controlled
 * @param {number[]} [props.defaultFolded]
 * @param {Function} [props.onFoldedChange]
 */
export const CodeBlock = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, [
		"class", "code", "language", "lines", "themes", "highlight", "showLineNumbers", "startLine",
		"wrap", "defaultWrap", "onWrapChange", "maxLines", "variant", "label", "highlightedLines",
		"highlightedWords", "focusedLines", "diff", "lineLevels", "transformers", "streaming", "selectable",
		"selectedLines", "defaultSelectedLines", "onSelectedLinesChange", "completeAnnouncement", "expanded",
		"defaultExpanded", "onExpandedChange", "foldable", "foldRegions", "folded", "defaultFolded", "onFoldedChange"
	]);
	const contentId = uid("code-block");
	const variant = own.variant || "default";
	const selectable = Boolean(own.selectable);
	const foldable = Boolean(own.foldable);
	const showLineNumbers = Boolean(own.showLineNumbers);
	const st = state({ highlighted: null, actions: null, actionsSide: "end", activeLine: null, announcement: "" });

	const source = () => {
		const value = read(own.code);

		return value === undefined || value === null ? "" : String(value);
	};
	const language = () => read(own.language);
	const resolvedLanguage = () => resolveCodeBlockLanguage(language());
	const startLine = () => read(own.startLine) || 1;
	const streaming = () => Boolean(read(own.streaming));
	const specKey = () => JSON.stringify([
		own.themes || null,
		startLine(),
		readSpec(own.highlightedLines),
		readSpec(own.highlightedWords),
		readSpec(own.focusedLines),
		readSpec(own.diff),
		readSpec(own.lineLevels),
		// Last, so the indices the highlight effect parses stay put: a language
		// switch must not reuse the old grammar's lines while the new one loads.
		language() || null
	]);
	const shouldHighlight = () => !own.lines && own.highlight !== false && Boolean(resolvedLanguage()) && source().length > 0;
	const plainLines = memo(() => `${startLine()}\n${source()}`, () => toPlainLines(source(), startLine()));

	const run = { token: 0 };

	effect(() => {
		const should = shouldHighlight();
		const code = source();
		const spec = specKey();
		const lang = language();

		run.token += 1;

		if(!should) {
			st.highlighted = null;
			return;
		}

		const token = run.token;
		const parsed = JSON.parse(spec);

		untracked(() => highlightCode(code, {
			language: lang,
			instanceKey: contentId,
			themes: parsed[0] || undefined,
			transformers: own.transformers,
			startLine: parsed[1],
			highlightedLines: parsed[2] || undefined,
			highlightedWords: parsed[3] || undefined,
			focusedLines: parsed[4] || undefined,
			diff: parsed[5] || undefined,
			lineLevels: parsed[6] || undefined
		}).then((next) => {
			if(token === run.token) {
				next.forEach(Object.freeze);
				st.highlighted = Object.freeze({ source: code, spec, lines: next });
			}
		}));
	});

	/* Plain text is the floor: the highlighter runs a chunk behind a stream, so
	   its lines show as-is and the remainder appends as plain text. */
	const lines = () => {
		if(own.lines) {
			return read(own.lines);
		}

		const plain = plainLines();
		const highlighted = st.highlighted;

		if(!shouldHighlight() || !highlighted || highlighted.spec !== specKey() || !source().startsWith(highlighted.source)) {
			return plain;
		}

		if(highlighted.lines.length >= plain.length) {
			return highlighted.lines;
		}

		return highlighted.lines.concat(plain.slice(highlighted.lines.length));
	};

	const focusMode = () => lines().some((line) => line.state && line.state.focused);
	const hasDiff = () => lines().some((line) => line.state && line.state.diff);

	const wrapValue = controllable(own.wrap, Boolean(own.defaultWrap), own.onWrapChange);
	const expandedValue = controllable(own.expanded, Boolean(own.defaultExpanded), own.onExpandedChange);
	const selection = controllable(own.selectedLines, own.defaultSelectedLines || [], own.onSelectedLinesChange);
	const foldedValue = controllable(own.folded, own.defaultFolded || [], own.onFoldedChange);

	const collapsible = () => typeof own.maxLines === "number" && lines().length > own.maxLines;
	const isExpanded = () => (collapsible() ? Boolean(expandedValue.get()) : true);
	const selectedSet = () => new Set(selection.get() || []);
	const anchor = { line: null };

	const toggleLine = (line, extend) => {
		const current = selection.get() || [];

		if(extend && anchor.line !== null) {
			const from = Math.min(anchor.line, line);
			const to = Math.max(anchor.line, line);

			selection.set(Array.from({ length: to - from + 1 }, (_, index) => from + index));
			return;
		}

		anchor.line = line;
		selection.set(current.includes(line) ? current.filter((value) => value !== line) : current.concat([line]).sort((a, b) => a - b));
	};
	const clearSelection = () => selection.set([]);

	const foldRegions = () => {
		if(!foldable) {
			return [];
		}

		if(own.foldRegions) {
			return read(own.foldRegions);
		}

		const offset = startLine() - 1;

		return computeFoldRegions(lines()).map((region) => ({ start: region.start - offset, end: region.end - offset }));
	};
	const foldStarts = () => new Map(foldRegions().map((region) => [region.start, region]));
	const foldedSet = () => new Set(foldedValue.get() || []);
	const toggleFold = (start) => {
		const current = foldedValue.get() || [];

		foldedValue.set(current.includes(start) ? current.filter((value) => value !== start) : current.concat([start]).sort((a, b) => a - b));
	};
	const setFolded = (next) => foldedValue.set(next);

	/* A line is hidden when ANY folded region covers it, which is what makes
	   nesting work: unfolding an outer region restores the inner folds. */
	const renderedLines = () => {
		const folded = foldedSet();
		const all = lines();

		if(!foldable || folded.size === 0) {
			return all;
		}

		const starts = foldStarts();
		const offset = startLine() - 1;
		const hidden = new Set(Array.from(folded).flatMap((start) => {
			const region = starts.get(start);

			return region ? Array.from({ length: region.end - region.start }, (_, index) => region.start + 1 + index + offset) : [];
		}));

		return all.filter((line) => !hidden.has(line.number));
	};

	const block = {
		contentId,
		config: {
			get code() {
				return source();
			},
			get language() {
				return language();
			},
			get resolvedLanguage() {
				return resolvedLanguage();
			},
			showLineNumbers,
			get wrap() {
				return Boolean(wrapValue.get());
			},
			setWrap: (next) => wrapValue.set(next),
			wrapControlled: own.wrap !== undefined,
			get expanded() {
				return isExpanded();
			},
			setExpanded: (next) => expandedValue.set(next),
			get collapsible() {
				return collapsible();
			},
			get streaming() {
				return streaming();
			},
			contentId
		},
		document: {
			get code() {
				return source();
			},
			get lines() {
				return lines();
			},
			selectable,
			get selectedLines() {
				return Array.from(selectedSet()).sort((a, b) => a - b);
			},
			toggleLine,
			clearSelection,
			foldable,
			get foldRegions() {
				return foldRegions();
			},
			get foldedStarts() {
				return Array.from(foldedSet()).sort((a, b) => a - b);
			},
			toggleFold,
			setFolded,
			foldAll: () => setFolded(foldRegions().map((region) => region.start)),
			unfoldAll: () => setFolded([])
		}
	};

	const nodes = walkNodes(children);
	const isSlot = (node, slot) => node.nodeType === 1 && node.getAttribute("data-slot") === slot;
	const hasHeader = nodes.some((node) => isSlot(node, "code-block-header"));
	const composed = nodes.find((node) => node.nodeType === 1 && node.__codeBlockContent);
	const actionGroups = nodes.filter((node) => node.__codeBlockLineActions);

	if(actionGroups.length > 1) {
		console.warn("[code-block] Two CodeBlockLineActions are mounted; the block renders ONE action group and the later one wins.");
	}

	if(actionGroups.length) {
		const group = actionGroups[actionGroups.length - 1].__codeBlockLineActions;

		st.actions = group.render;
		st.actionsSide = group.side || "end";
	}

	const surface = buildSurface({
		block,
		st,
		renderedLines,
		lines,
		startLine,
		showLineNumbers,
		focusMode,
		selectable,
		selectedSet,
		toggleLine,
		foldable,
		foldStarts,
		foldedSet,
		toggleFold,
		streaming,
		visibleLines: () => (collapsible() && !isExpanded() ? own.maxLines : undefined),
		expandClearance: () => collapsible() && isExpanded(),
		wrap: () => Boolean(wrapValue.get()),
		label: () => own.label || (language() ? `${language()} code` : "Code"),
		completeAnnouncement: own.completeAnnouncement,
		scroll: !composed,
		className: composed ? composed.__codeBlockContent.class : undefined,
		target: composed
	});

	const rootClass = [
		ROOT_BASE_CLASS,
		ROOT_RADIUS_CLASS,
		// tailwind-merge drops the card backdrop when ghost overrides it.
		variant === "ghost" ? ROOT_TOKEN_CLASS.replace(` ${ROOT_CARD_BG}`, "") : ROOT_TOKEN_CLASS,
		variant === "default" ? ROOT_SURFACE_CLASS : "",
		variant === "ghost" ? ROOT_GHOST_CLASS : ""
	].join(" ");

	const root = el("div", Object.assign({
		"data-slot": "code-block",
		"data-variant": variant,
		"data-streaming": () => flag(streaming()),
		"data-has-diff": () => flag(hasDiff()),
		"data-foldable": flag(foldable),
		"data-gutter-channel": flag(foldable),
		"data-has-header": flag(hasHeader)
	}, rest, {
		class: own.class ? cn(rootClass, own.class) : rootClass
	}), ...children, composed ? null : surface);

	return CodeBlockContext.provide(root, block);
};

/* ----------------------------------------------------------------- surface */

const buildRow = (ctx, line) => {
	const lineState = line.state || {};
	const sourceNumber = () => line.number - ctx.startLine() + 1;
	const foldRegion = () => (ctx.foldable ? ctx.foldStarts().get(sourceNumber()) : undefined);
	const isFolded = () => ctx.foldedSet().has(sourceNumber());
	const isActive = () => ctx.st.activeLine === line.number;

	const foldToggle = when(() => {
		const region = foldRegion();

		return region ? `${region.start}:${region.end}` : null;
	}, () => {
		const region = foldRegion();
		const first = region.start + ctx.startLine() - 1;
		const last = region.end + ctx.startLine() - 1;

		return el("button", {
			type: "button",
			tabindex: ctx.selectable ? "-1" : undefined,
			"data-slot": "code-block-fold-toggle",
			"data-state": () => (isFolded() ? "folded" : "unfolded"),
			"aria-expanded": () => String(!isFolded()),
			"aria-label": () => `${isFolded() ? "Unfold" : "Fold"} lines ${first} to ${last}`,
			onclick: (event) => {
				event.stopPropagation();
				ctx.toggleFold(region.start);
			},
			class: () => cn(FOLD_TOGGLE_CLASS, isFolded() && "text-muted-foreground/60")
		}, () => svgIcon({ class: "size-3", "stroke-width": "2.5" }, el("path", { d: isFolded() ? "m9 18 6-6-6-6" : "m6 9 6 6 6-6" })));
	});

	const actions = when(() => (isActive() && ctx.st.actions ? ctx.st.actions : null), (render) => {
		const inGutter = ctx.st.actionsSide === "gutter" && !foldRegion();

		return el("span", {
			"data-slot": "code-block-line-actions",
			"data-side": inGutter ? "gutter" : "end",
			contenteditable: "false",
			onclick: (event) => event.stopPropagation(),
			class: cn(
				"text-foreground z-20 items-center gap-1 font-sans whitespace-normal select-none",
				!inGutter && "absolute end-2 top-0 flex h-(--code-block-line-height)",
				inGutter && "absolute top-1/2 left-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center"
			)
		}, render({ line: line.number, text: line.text, state: line.state, selection: ctx.block.document }));
	});

	const tokens = line.tokens.map((token) => {
		const styled = token.color || token.colorDark || token.fontStyle;

		if(!styled && !token.word) {
			return el("span", {}, token.content);
		}

		const style = Object.assign({},
			token.color ? { "--cb-c": token.color } : {},
			token.colorDark ? { "--cb-cd": token.colorDark } : {},
			token.fontStyle === "italic" ? { fontStyle: "italic" } : {},
			token.fontStyle === "bold" ? { fontWeight: "700" } : {},
			token.fontStyle === "underline" ? { textDecoration: "underline" } : {});

		return el("span", {
			"data-slot": "code-block-token",
			"data-word": flag(token.word),
			class: token.word ? WORD_CLASS : undefined,
			style
		}, token.content);
	});

	const hiddenCount = () => {
		const region = foldRegion();

		return region && isFolded() ? region.end - region.start : 0;
	};

	return el("span", {
		"data-slot": "code-block-line",
		"data-code-line": String(line.number),
		"data-gutter": line.gutter,
		id: `${ctx.block.contentId}-L${line.number}`,
		"data-active": () => flag(isActive()),
		"data-highlighted": flag(lineState.highlighted),
		"data-diff": lineState.diff,
		"data-focused": flag(lineState.focused),
		"data-blurred": () => flag(ctx.focusMode() && !lineState.focused),
		"data-level": lineState.level,
		"data-selected": () => flag(ctx.selectedSet().has(sourceNumber())),
		role: ctx.selectable ? "option" : undefined,
		"aria-selected": ctx.selectable ? () => String(ctx.selectedSet().has(sourceNumber())) : undefined,
		tabindex: ctx.selectable ? "-1" : undefined,
		onmousedown: (event) => {
			// Shift-click selects a range; don't let the browser extend the text selection too.
			if(ctx.selectable && event.shiftKey) {
				event.preventDefault();
			}
		},
		onclick: (event) => {
			if(ctx.selectable) {
				ctx.toggleDisplayed(line.number, event.shiftKey);
			}
		},
		class: cn(LINE_CLASS, ctx.selectable && "cursor-pointer"),
		// Every row re-seeds the counter, so folding never renumbers the tail.
		style: `counter-reset: cb-line ${line.number - 1}`
	},
	foldToggle,
	actions,
	el("span", { "data-slot": "code-block-line-content" },
		line.tokens.length === 0 ? el("br") : null,
		...tokens,
		when(() => hiddenCount(), (count) => el("button", {
			type: "button",
			tabindex: ctx.selectable ? "-1" : undefined,
			"data-slot": "code-block-fold-marker",
			"aria-label": `Unfold ${count} hidden lines`,
			onclick: (event) => {
				event.stopPropagation();
				ctx.toggleFold(line.number - ctx.startLine() + 1);
			},
			class: FOLD_MARKER_CLASS
		}, `... ${count} lines`)),
		when(() => ctx.streaming() && ctx.lastLineNumber() === line.number, () => el("span", {
			"data-slot": "code-block-caret",
			"aria-hidden": "true",
			class: CARET_CLASS
		}))));
};

/** Nearest element that actually scrolls: the viewport, an ancestor, or the page. */
const resolveScroller = (viewport) => {
	if(viewport.scrollHeight > viewport.clientHeight + 1) {
		return viewport;
	}

	const ancestor = (node) => {
		if(!node || node === document.body) {
			return null;
		}

		const overflowY = getComputedStyle(node).overflowY;

		if(["auto", "scroll", "overlay"].includes(overflowY) && node.scrollHeight > node.clientHeight + 1) {
			return node;
		}

		return ancestor(node.parentElement);
	};
	const found = ancestor(viewport.parentElement);

	if(found) {
		return found;
	}

	const page = document.scrollingElement;

	return page && page.scrollHeight > page.clientHeight + 1 ? page : viewport;
};

const buildSurface = (options) => {
	const ctx = Object.assign({}, options);
	const st = options.st;

	ctx.lastLineNumber = () => {
		const all = ctx.renderedLines();

		return all.length ? all[all.length - 1].number : undefined;
	};
	ctx.toggleDisplayed = (displayed, extend) => ctx.toggleLine(displayed - ctx.startLine() + 1, extend);

	const stick = { on: true };
	const streamState = { was: ctx.streaming() };

	effect(() => {
		const now = ctx.streaming();
		const count = ctx.lines().length;

		if(streamState.was && !now) {
			st.announcement = ctx.completeAnnouncement || `Code generation complete, ${count} lines.`;
		}
		streamState.was = now;
	});

	const trackActive = (event) => {
		if(!st.actions && !ctx.selectable) {
			return;
		}

		const row = event.target && event.target.closest ? event.target.closest("[data-code-line]") : null;
		const value = row && row.getAttribute("data-code-line");

		// No row under the pointer is the gutter: keep the active line.
		if(value) {
			st.activeLine = Number(value);
		}
	};

	const gutterDigits = () => Math.max(2, String((() => {
		const all = ctx.lines();

		return all.length ? all[all.length - 1].number : ctx.startLine();
	})()).length, ...ctx.lines().map((line) => (line.gutter ? line.gutter.length : 0)));

	const pre = el("pre", {
		dir: "ltr",
		"data-code-line-numbers": flag(ctx.showLineNumbers),
		"data-wrap": () => flag(ctx.wrap()),
		role: ctx.selectable ? "listbox" : undefined,
		"data-selectable": flag(ctx.selectable),
		"aria-multiselectable": ctx.selectable ? "true" : undefined,
		"aria-label": ctx.selectable ? () => `${ctx.label()} lines` : undefined,
		onpointerover: trackActive,
		onpointerleave: () => {
			st.activeLine = null;
		},
		onfocusin: trackActive,
		class: () => cn(
			"w-max min-w-full py-(--code-block-padding) font-mono text-(length:--code-block-font-size)",
			TOKEN_COLOR_CLASS,
			ctx.wrap() && "w-full max-w-full min-w-0 break-words whitespace-pre-wrap",
			ctx.showLineNumbers && "pl-(--code-block-gutter-width)",
			ctx.expandClearance() && "pb-(--code-block-expand-clearance)"
		),
		style: () => {
			const width = ctx.foldable
				? `calc(${gutterDigits()}ch + var(--code-block-fold-width) + var(--code-block-gutter-gap) + var(--code-block-padding))`
				: `calc(${gutterDigits()}ch + var(--code-block-gutter-gap) + var(--code-block-padding))`;

			return `--code-block-gutter-width: ${width}; counter-reset: cb-line ${ctx.startLine() - 1}`;
		}
	}, el("code", {
		"data-slot": "code-block-code",
		role: ctx.selectable ? "presentation" : undefined
	}, list(() => ctx.renderedLines(), lineId, (line) => buildRow(ctx, line))));

	const handleKeyDown = (event) => {
		if(!ctx.selectable) {
			return;
		}

		if(event.key === "Escape") {
			st.activeLine = null;
			return;
		}

		if((event.key === "Enter" || event.key === " ") && st.activeLine !== null) {
			event.preventDefault();
			ctx.toggleDisplayed(st.activeLine, event.shiftKey);
			return;
		}

		const isArrow = event.key === "ArrowDown" || event.key === "ArrowUp";

		if(!isArrow && event.key !== "Home" && event.key !== "End") {
			return;
		}

		event.preventDefault();

		// Step by RENDERED index: folding removes rows.
		const rows = ctx.renderedLines();
		const fallback = ctx.startLine();
		const next = (() => {
			if(event.key === "Home") {
				return rows.length ? rows[0].number : fallback;
			}

			if(event.key === "End") {
				return rows.length ? rows[rows.length - 1].number : fallback;
			}

			const step = event.key === "ArrowDown" ? 1 : -1;
			const index = rows.findIndex((line) => line.number === st.activeLine);
			const nextIndex = index === -1
				? (step === 1 ? 0 : rows.length - 1)
				: Math.min(rows.length - 1, Math.max(0, index + step));

			return rows[nextIndex] ? rows[nextIndex].number : fallback;
		})();

		st.activeLine = next;

		const row = pre.querySelector(`[data-code-line="${next}"]`);

		if(row && row.scrollIntoView) {
			row.scrollIntoView({ block: "nearest" });
		}

		if(isArrow && event.shiftKey) {
			ctx.toggleDisplayed(next, true);
		}
	};

	const viewport = el("div", {
		"data-slot": "code-block-viewport",
		id: ctx.block.contentId,
		role: "region",
		"aria-label": () => ctx.label(),
		"aria-busy": () => flag(ctx.streaming()),
		"aria-activedescendant": () => (ctx.selectable && st.activeLine !== null ? `${ctx.block.contentId}-L${st.activeLine}` : null),
		tabindex: "0",
		onscroll: () => {
			stick.on = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 24;
		},
		onkeydown: handleKeyDown,
		class: () => cn(
			"focus-visible:ring-ring/50 relative min-w-0 rounded-[inherit] outline-none focus-visible:ring-[3px]",
			ctx.scroll && "[scrollbar-width:thin] overflow-auto",
			ctx.scroll && ctx.visibleLines() && "max-h-(--cb-max-height)",
			ctx.className
		),
		style: () => (ctx.scroll && ctx.visibleLines()
			? `--cb-max-height: calc(${ctx.visibleLines()} * var(--code-block-line-height) + 2 * var(--code-block-padding))`
			: "")
	}, pre);

	/* Stick-to-bottom follows whichever element actually scrolls, and lets go
	   once the reader scrolls up. */
	const listening = { target: null, handler: null };
	const unlisten = () => {
		if(listening.target) {
			listening.target.removeEventListener("scroll", listening.handler);
			listening.target = null;
		}
	};

	onDispose(unlisten);

	effect(() => {
		const live = ctx.streaming();

		ctx.renderedLines();

		if(!live || typeof window === "undefined") {
			return;
		}

		queueMicrotask(() => {
			if(!viewport.isConnected) {
				return;
			}

			const scroller = resolveScroller(viewport);

			if(stick.on) {
				scroller.scrollTop = scroller.scrollHeight;
			}

			if(scroller !== viewport) {
				const target = scroller === document.scrollingElement ? window : scroller;

				if(listening.target !== target) {
					unlisten();
					listening.handler = () => {
						stick.on = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 24;
					};
					listening.target = target;
					target.addEventListener("scroll", listening.handler, { passive: true });
				}
			}
		});
	});

	const status = el("span", { role: "status", "aria-live": "polite", class: "sr-only" }, () => st.announcement);
	const contentClass = cn("relative min-w-0 rounded-[inherit]", ctx.scroll && "flex-1 overflow-hidden");

	if(ctx.target) {
		ctx.target.setAttribute("class", contentClass);
		ctx.target.append(status, viewport);

		return ctx.target;
	}

	return el("div", { "data-slot": "code-block-content", class: contentClass }, status, viewport);
};

/**
 * The code surface as a composable part: inside your own ScrollArea the block
 * stops scrolling internally and the ancestor owns both axes. Must be composed
 * directly among the CodeBlock's children (plain wrappers are fine).
 *
 * @param {object} [props]
 * @param {string} [props.class] classes for the viewport
 */
export const CodeBlockContent = (...args) => {
	const { props } = parseArgs(args);
	const node = el("div", { "data-slot": "code-block-content" });

	node.__codeBlockContent = { class: props.class };

	return node;
};

/* ------------------------------------------------------------------ chrome */

/** Opt-in header. Its presence flips `data-has-header` on the root. */
export const CodeBlockHeader = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({ "data-slot": "code-block-header" }, rest, {
		class: cn("border-border flex min-h-9 shrink-0 items-center gap-2 border-b px-3 py-0 text-sm", own.class)
	}), ...children);

	return CodeBlockHeaderContext.provide(node, true);
};

export const CodeBlockTitle = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("div", Object.assign({ "data-slot": "code-block-title" }, rest, {
		class: cn("text-muted-foreground min-w-0 truncate font-mono text-xs", own.class)
	}), ...children);
};

/** The resolved language as a label: an unsupported grammar shows as such. */
export const CodeBlockLanguage = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const info = state({ label: "", unsupported: false });
	const node = el("span", Object.assign({
		"data-slot": "code-block-language",
		"data-unsupported": () => flag(info.unsupported)
	}, rest, {
		class: cn("border-border bg-muted/60 text-muted-foreground inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none uppercase", own.class)
	}), ...(children.length ? children : [() => info.label]));

	return CodeBlockContext.watch(node, (block) => {
		const config = block ? block.config : null;

		info.label = config ? (config.resolvedLanguage || config.language || "") : "";
		info.unsupported = Boolean(config && !config.resolvedLanguage);
	});
};

/**
 * tailwind-merge (ReUI's cn) lets the pinned reveal's `transition-opacity`
 * replace the button's `transition-all`; utils/merge.js has no transition
 * group, so the pair is resolved here.
 */
const withoutTransitionConflict = (classes) => {
	const list = classes.split(" ");

	return list.includes("transition-opacity") ? list.filter((name) => name !== "transition-all").join(" ") : classes;
};

/** Copy and download share placement: inline in a header, pinned elsewhere. */
const placed = (node, own, slotClass) => {
	const where = state({ inHeader: false });
	const position = () => {
		if(own.position && own.position !== "auto") {
			return own.position;
		}

		return where.inHeader ? "inline" : "pinned";
	};
	const size = () => own.size || (position() === "inline" ? "icon-sm" : "icon");

	node.setAttribute("data-position", position());
	CodeBlockHeaderContext.watch(node, (inHeader) => {
		where.inHeader = Boolean(inHeader);
	});

	effect(() => {
		node.setAttribute("data-position", position());
		node.setAttribute("class", withoutTransitionConflict(codeBlockButtonVariants({
			variant: own.variant || "ghost",
			size: size(),
			class: cn(
				slotClass,
				position() === "pinned" && PINNED_CLASS,
				position() === "pinned" && !own.alwaysVisible && PINNED_HIDDEN_CLASS,
				read(own.class)
			)
		})));
	});

	return node;
};

const payloadOf = (node, value) => {
	const found = CodeBlockContext.find(node);
	const document_ = found.value ? found.value.document : null;
	const fallback = document_ ? (document_.code || document_.lines.map((line) => line.text).join("\n")) : "";

	return stripNotationComments(read(value) !== undefined ? read(value) : fallback);
};

const COPY_ICON = () => svgIcon({},
	el("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }),
	el("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" }));
const CHECK_ICON = () => svgIcon({}, el("path", { d: "M20 6 9 17l-5-5" }));

/**
 * Copy button. Notation comments are stripped from the payload.
 *
 * @param {object} [props]
 * @param {string|Function} [props.value] text to copy; defaults to the block's code
 * @param {number} [props.timeout] ms the copied state lasts (default 2000, 0 = forever)
 * @param {Function} [props.onCopy] (payload) => void
 * @param {Function} [props.onCopyError] (error) => void
 * @param {{copy?: string, copied?: string}} [props.labels]
 * @param {("auto"|"pinned"|"inline")} [props.position]
 * @param {boolean} [props.alwaysVisible] pinned without the hover reveal
 * @param {string} [props.variant] button variant (default ghost)
 * @param {string} [props.size] button size (default icon-sm inline, icon pinned)
 */
export const CodeBlockCopyButton = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "timeout", "onCopy", "onCopyError", "labels", "position", "alwaysVisible", "variant", "size"]);
	const labels = own.labels || {};
	const timeout = own.timeout === undefined ? 2000 : own.timeout;
	const status = state({ copied: false, failed: false });
	const timers = { copied: null, failed: null };

	onDispose(() => {
		clearTimeout(timers.copied);
		clearTimeout(timers.failed);
	});

	const fail = (error) => {
		status.failed = true;
		clearTimeout(timers.failed);
		timers.failed = setTimeout(() => {
			status.failed = false;
		}, 2000);

		if(own.onCopyError) {
			own.onCopyError(error);
		}
	};

	const node = el("button", Object.assign({
		type: "button",
		"data-slot": "code-block-copy",
		"data-copied": () => flag(status.copied),
		"data-copy-failed": () => flag(status.failed),
		"aria-label": () => (status.copied ? (labels.copied || "Copied") : (labels.copy || "Copy code")),
		onclick: () => {
			const payload = payloadOf(node, own.value);

			if(!payload) {
				return;
			}

			// No Clipboard API (insecure context, old browser): a failure like a rejected write.
			if(typeof navigator === "undefined" || !navigator.clipboard || !navigator.clipboard.writeText) {
				fail(new Error("Clipboard API unavailable"));

				return;
			}

			navigator.clipboard.writeText(payload).then(() => {
				status.copied = true;
				clearTimeout(timers.copied);

				if(timeout !== 0) {
					timers.copied = setTimeout(() => {
						status.copied = false;
					}, timeout);
				}

				if(own.onCopy) {
					own.onCopy(payload);
				}
			}, fail);
		}
	}, rest), ...(children.length ? children : [() => (status.copied ? CHECK_ICON() : COPY_ICON())]));

	return placed(node, own, "shrink-0 [&_svg]:size-3.5");
};

const LANGUAGE_EXTENSIONS = {
	bash: "sh", c: "c", cpp: "cpp", csharp: "cs", css: "css", diff: "patch", docker: "dockerfile", go: "go",
	graphql: "graphql", html: "html", java: "java", javascript: "js", json: "json", jsx: "jsx", kotlin: "kt",
	markdown: "md", php: "php", python: "py", ruby: "rb", rust: "rs", sql: "sql", swift: "swift", toml: "toml",
	tsx: "tsx", typescript: "ts", xml: "xml", yaml: "yaml"
};

/**
 * Saves the block's code as a file; same placement contract as the copy button.
 *
 * @param {object} [props]
 * @param {string|Function} [props.value] text to save; defaults to the block's code
 * @param {string} [props.filename] defaults to `code.<ext>` from the language
 * @param {Function} [props.onDownload] (filename) => void
 * @param {("auto"|"pinned"|"inline")} [props.position]
 * @param {boolean} [props.alwaysVisible]
 * @param {string} [props.label] accessible name (default "Download code")
 */
export const CodeBlockDownloadButton = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "filename", "onDownload", "position", "alwaysVisible", "label", "variant", "size"]);

	const node = el("button", Object.assign({
		type: "button",
		"data-slot": "code-block-download",
		"aria-label": own.label || "Download code",
		onclick: () => {
			const payload = payloadOf(node, own.value);

			if(!payload || typeof window === "undefined") {
				return;
			}

			const found = CodeBlockContext.find(node);
			const language = found.value ? found.value.config.resolvedLanguage : "";
			const name = own.filename || `code.${LANGUAGE_EXTENSIONS[language || ""] || "txt"}`;
			const url = URL.createObjectURL(new Blob([payload], { type: "text/plain;charset=utf-8" }));
			const anchor = document.createElement("a");

			anchor.href = url;
			anchor.download = name;
			anchor.click();
			// Deferred: revoking synchronously races the browser starting the save.
			setTimeout(() => URL.revokeObjectURL(url), 1000);

			if(own.onDownload) {
				own.onDownload(name);
			}
		}
	}, rest), ...(children.length ? children : [svgIcon({}, el("path", { d: "M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" }))]));

	return placed(node, own, "shrink-0 [&_svg]:size-3.5");
};

/** Soft-wrap toggle; reads and writes the block's `wrap`. */
export const CodeBlockWrapToggle = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "size", "onclick"]);
	const view = state({ wrap: false });
	const node = el("button", Object.assign({
		type: "button",
		"data-slot": "code-block-wrap-toggle",
		"data-state": () => (view.wrap ? "on" : "off"),
		"aria-pressed": () => String(view.wrap),
		onclick: (event) => {
			if(own.onclick) {
				own.onclick(event);
			}

			const found = CodeBlockContext.find(node);

			if(!event.defaultPrevented && found.value) {
				found.value.config.setWrap(!found.value.config.wrap);
			}
		}
	}, rest, {
		class: codeBlockButtonVariants({ variant: own.variant || "ghost", size: own.size || "sm", class: cn("shrink-0", own.class) })
	}), ...(children.length ? children : [() => (view.wrap ? "No wrap" : "Wrap")]));

	return CodeBlockContext.watch(node, (block) => {
		view.wrap = Boolean(block && block.config.wrap);
	});
};

/**
 * Expands a block collapsed by `maxLines`. Hidden while the content is
 * shorter than the cut (ReUI renders nothing there).
 */
export const CodeBlockExpandButton = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "size", "onclick"]);
	const view = state({ expanded: false, collapsible: false, contentId: null });
	const button = Button(Object.assign({
		type: "button",
		"aria-expanded": () => String(view.expanded),
		"aria-controls": () => view.contentId,
		variant: own.variant || "ghost",
		size: own.size || "sm",
		onclick: (event) => {
			if(own.onclick) {
				own.onclick(event);
			}

			const found = CodeBlockContext.find(button);

			if(!event.defaultPrevented && found.value) {
				found.value.config.setExpanded(!found.value.config.expanded);
			}
		}
	}, rest), ...(children.length ? children : [() => (view.expanded ? "Show less" : "Show more")]));

	const node = el("div", {
		"data-slot": "code-block-expand",
		"data-state": () => (view.expanded ? "expanded" : "collapsed"),
		hidden: () => !view.collapsible,
		class: () => cn(
			"absolute inset-x-0 bottom-0 z-10 order-last flex items-end justify-center pt-10 pb-2",
			!view.expanded && "from-card via-card/85 bg-gradient-to-t to-transparent",
			read(own.class)
		)
	}, button);

	return CodeBlockContext.watch(node, (block) => {
		view.collapsible = Boolean(block && block.config.collapsible);
		view.expanded = Boolean(block && block.config.expanded);
		view.contentId = block ? block.contentId : null;
	});
};

/**
 * Actions on the hovered or focused line. Renders nothing itself: the block
 * renders ONE group, inside the active row. `render({ line, text, state,
 * selection })` returns the controls (or null); `selection` is the block's
 * live selection API (see `useCodeBlockSelection`).
 *
 * @param {object} [props]
 * @param {("end"|"gutter")} [props.side]
 * @param {Function} render
 */
export const CodeBlockLineActions = (...args) => {
	const { props, children } = parseArgs(args);
	const node = document.createTextNode("");

	node.__codeBlockLineActions = { render: children[0], side: props.side || "end" };

	return node;
};

/* ------------------------------------------------------------------- hooks */

/**
 * Runs `fn(config, node)` now and whenever the block around `node` changes:
 * `config` carries `code`, `language`, `resolvedLanguage`, `wrap`/`setWrap`,
 * `expanded`/`setExpanded`, `collapsible`, `streaming`, `contentId` (null
 * outside a block). Returns `node`, so it wraps an element inline.
 *
 * @param {Node} node
 * @param {Function} fn (config, node) => void
 */
export const useCodeBlockConfig = (node, fn) => CodeBlockContext.watch(node, (block, target) => fn(block ? block.config : null, target));

/**
 * Live selection for anything composed inside the block: `fn({ selectable,
 * selectedLines, toggleLine, clearSelection }, node)`.
 */
export const useCodeBlockSelection = (node, fn) => CodeBlockContext.watch(node, (block, target) => fn(block ? {
	selectable: block.document.selectable,
	selectedLines: block.document.selectedLines,
	toggleLine: block.document.toggleLine,
	clearSelection: block.document.clearSelection
} : null, target));

/**
 * Live folding for anything composed inside the block: `fn({ foldable,
 * regions, foldedStarts, toggleFold, foldAll, unfoldAll }, node)`.
 */
export const useCodeBlockFolding = (node, fn) => CodeBlockContext.watch(node, (block, target) => fn(block ? {
	foldable: block.document.foldable,
	regions: block.document.foldRegions,
	foldedStarts: block.document.foldedStarts,
	toggleFold: block.document.toggleFold,
	foldAll: block.document.foldAll,
	unfoldAll: block.document.unfoldAll
} : null, target));
