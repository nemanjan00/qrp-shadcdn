/** CodeBlock — highlighted code with lines, diff, folding, selection, streaming (ReUI, MIT, Keenthemes). */

import type { Renderable } from "@nemanjan00/qrp";
import type { BaseProps, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

export type CodeBlockFontStyle = "italic" | "bold" | "underline";
export type CodeBlockDiffKind = "add" | "remove";
export type CodeBlockLevel = "error" | "warning" | "info";

/** One themed slice of a line; colours emit as `--cb-c` / `--cb-cd`. */
export interface CodeBlockToken {
	content: string;
	color?: string;
	colorDark?: string;
	fontStyle?: CodeBlockFontStyle;
	word?: boolean;
}

export interface CodeBlockLineState {
	highlighted?: boolean;
	diff?: CodeBlockDiffKind;
	focused?: boolean;
	level?: CodeBlockLevel;
}

/** A rendered line; `number` is the DISPLAYED number (offset by `startLine`). */
export interface CodeBlockLine {
	tokens: CodeBlockToken[];
	number: number;
	text: string;
	state?: CodeBlockLineState;
	/** Replaces the counter-driven gutter number (a patch's "old new" pair). */
	gutter?: string;
}

/** Source lines, as `[2, 3, 4]` or a range string such as `"2-4,7"`. */
export type CodeBlockLineSpec = number[] | string;
export interface CodeBlockDiffSpec {
	added?: CodeBlockLineSpec;
	removed?: CodeBlockLineSpec;
}
export type CodeBlockLevelSpec = Partial<Record<CodeBlockLevel, CodeBlockLineSpec>>;
/** A word to mark, optionally restricted to some source lines. */
export type CodeBlockWordSpec = string | { word: string; lines?: CodeBlockLineSpec };
export interface CodeBlockThemes {
	light: string;
	dark: string;
}
/** A shiki transformer (shiki's `ShikiTransformer`), passed straight through. */
export type CodeBlockTransformer = Record<string, any>;

export interface CodeBlockFoldRegion {
	/** Source line that owns the toggle and stays visible when folded. */
	start: number;
	/** Last source line the region swallows. */
	end: number;
}

export interface CodeBlockHighlightOptions {
	language?: string;
	themes?: CodeBlockThemes;
	transformers?: CodeBlockTransformer[];
	startLine?: number;
	/** Separates same-signature blocks in the line-reuse cache. */
	instanceKey?: string;
	highlightedLines?: CodeBlockLineSpec;
	highlightedWords?: CodeBlockWordSpec[];
	focusedLines?: CodeBlockLineSpec;
	diff?: CodeBlockDiffSpec;
	lineLevels?: CodeBlockLevelSpec;
}

export interface CodeBlockMarkdownPart {
	type: "text" | "code";
	content: string;
	language?: string;
	/** True for a fence whose closing delimiter has not arrived yet. */
	open: boolean;
}

export interface CodeBlockPatchFile {
	file: string;
	lines: CodeBlockLine[];
	added: number;
	removed: number;
	hunks: { header: string; at: number }[];
}

/** The block's live selection API. */
export interface CodeBlockSelection {
	selectable: boolean;
	/** Selected source lines, sorted. */
	readonly selectedLines: number[];
	toggleLine: (line: number, extend: boolean) => void;
	clearSelection: () => void;
}

/** What `CodeBlockLineActions`' render function receives. */
export interface CodeBlockLineActionContext {
	line: number;
	text: string;
	state?: CodeBlockLineState;
	/** The block's live selection (reactive getters). */
	selection: CodeBlockSelection;
}

/** What `useCodeBlockConfig` hands its callback; every getter is reactive. */
export interface CodeBlockConfig {
	readonly code: string;
	readonly language?: string;
	readonly resolvedLanguage?: string;
	showLineNumbers: boolean;
	readonly wrap: boolean;
	setWrap: (wrap: boolean) => void;
	wrapControlled: boolean;
	readonly expanded: boolean;
	setExpanded: (expanded: boolean) => void;
	readonly collapsible: boolean;
	readonly streaming: boolean;
	contentId: string;
}

export interface CodeBlockFolding {
	foldable: boolean;
	readonly regions: CodeBlockFoldRegion[];
	readonly foldedStarts: number[];
	toggleFold: (start: number) => void;
	foldAll: () => void;
	unfoldAll: () => void;
}

export interface CodeBlockProps extends BaseProps {
	code?: MaybeThunk<string>;
	language?: MaybeThunk<string | undefined>;
	/** Pre-built lines; skips the highlighter (and shiki) entirely. */
	lines?: MaybeThunk<CodeBlockLine[]>;
	themes?: CodeBlockThemes;
	/** `false` renders plain text. Default true. */
	highlight?: boolean;
	showLineNumbers?: boolean;
	/** Gutter offset; line specs keep addressing source lines. Default 1. */
	startLine?: MaybeThunk<number>;
	wrap?: Controllable<boolean>;
	defaultWrap?: boolean;
	onWrapChange?: (wrap: boolean) => void;
	/** Collapse above this many lines (see `CodeBlockExpandButton`). */
	maxLines?: number;
	variant?: "default" | "ghost";
	/** Accessible name of the code region. Default "<language> code". */
	label?: string;
	highlightedLines?: MaybeThunk<CodeBlockLineSpec | undefined>;
	highlightedWords?: MaybeThunk<CodeBlockWordSpec[] | undefined>;
	focusedLines?: MaybeThunk<CodeBlockLineSpec | undefined>;
	diff?: MaybeThunk<CodeBlockDiffSpec | undefined>;
	lineLevels?: MaybeThunk<CodeBlockLevelSpec | undefined>;
	transformers?: CodeBlockTransformer[];
	streaming?: MaybeThunk<boolean>;
	/** Lines become a multi-select listbox (click, shift-click, arrows, Enter). */
	selectable?: boolean;
	selectedLines?: Controllable<number[]>;
	defaultSelectedLines?: number[];
	onSelectedLinesChange?: (lines: number[]) => void;
	/** Screen-reader text announced when a stream finishes. */
	completeAnnouncement?: string;
	expanded?: Controllable<boolean>;
	defaultExpanded?: boolean;
	onExpandedChange?: (expanded: boolean) => void;
	/** Detect fold regions from indentation and render a toggle per region. */
	foldable?: boolean;
	foldRegions?: MaybeThunk<CodeBlockFoldRegion[]>;
	/** Folded regions by start line (source-numbered). */
	folded?: Controllable<number[]>;
	defaultFolded?: number[];
	onFoldedChange?: (folded: number[]) => void;
}

export interface CodeBlockContentProps {
	/** Classes for the viewport. */
	class?: ClassValue;
	className?: ClassValue;
}

export type CodeBlockButtonVariant = "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
export type CodeBlockButtonSize = "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
export type CodeBlockControlPosition = "auto" | "pinned" | "inline";

export interface CodeBlockCopyButtonProps {
	/** Text to copy; defaults to the block's code (notation stripped). */
	value?: MaybeThunk<string>;
	/** ms the copied state lasts. Default 2000; 0 keeps it. */
	timeout?: number;
	onCopy?: (value: string) => void;
	onCopyError?: (error: unknown) => void;
	labels?: { copy?: string; copied?: string };
	/** `pinned` floats over the surface; `inline` sits in a header. Default auto. */
	position?: CodeBlockControlPosition;
	alwaysVisible?: boolean;
	variant?: CodeBlockButtonVariant;
	size?: CodeBlockButtonSize;
}

export interface CodeBlockDownloadButtonProps {
	value?: MaybeThunk<string>;
	/** Defaults to `code.<ext>` from the block's language. */
	filename?: string;
	onDownload?: (filename: string) => void;
	position?: CodeBlockControlPosition;
	alwaysVisible?: boolean;
	label?: string;
	variant?: CodeBlockButtonVariant;
	size?: CodeBlockButtonSize;
}

export interface CodeBlockToggleProps {
	variant?: CodeBlockButtonVariant;
	size?: CodeBlockButtonSize;
	onclick?: (event: MouseEvent) => void;
}

export interface CodeBlockLineActionsProps {
	/** `end` floats over the row end; `gutter` hangs over the line number. */
	side?: "end" | "gutter";
}

export const CodeBlock: QsComponent<CodeBlockProps>;
export const CodeBlockContent: (props?: CodeBlockContentProps) => HTMLElement;
export const CodeBlockHeader: QsComponent;
export const CodeBlockTitle: QsComponent;
export const CodeBlockLanguage: QsComponent;
export const CodeBlockCopyButton: QsComponent<CodeBlockCopyButtonProps, HTMLButtonElement>;
export const CodeBlockDownloadButton: QsComponent<CodeBlockDownloadButtonProps, HTMLButtonElement>;
export const CodeBlockWrapToggle: QsComponent<CodeBlockToggleProps, HTMLButtonElement>;
export const CodeBlockExpandButton: QsComponent<CodeBlockToggleProps>;
/** Registers the per-line action group; renders nothing itself. */
export function CodeBlockLineActions(render: (context: CodeBlockLineActionContext) => Renderable): Text;
export function CodeBlockLineActions(props: CodeBlockLineActionsProps, render: (context: CodeBlockLineActionContext) => Renderable): Text;

/** Runs `fn` now and whenever the block around `node` changes; returns `node`. */
export function useCodeBlockConfig<N extends Node>(node: N, fn: (config: CodeBlockConfig | null, node: N) => void): N;
export function useCodeBlockSelection<N extends Node>(node: N, fn: (selection: CodeBlockSelection | null, node: N) => void): N;
export function useCodeBlockFolding<N extends Node>(node: N, fn: (folding: CodeBlockFolding | null, node: N) => void): N;

export function codeBlockButtonVariants(props?: { variant?: MaybeThunk<CodeBlockButtonVariant>; size?: MaybeThunk<CodeBlockButtonSize>; class?: ClassValue }): string | (() => string);

export const codeBlockLanguages: Record<string, () => Promise<unknown>>;
export const codeBlockThemes: Record<string, () => Promise<unknown>>;
export const DEFAULT_CODE_BLOCK_THEMES: CodeBlockThemes;
export function resolveCodeBlockLanguage(language?: string): string | undefined;
export function parseLineSpec(spec?: CodeBlockLineSpec): Set<number>;
export function normalizeCode(code: string): string;
export function buildWordDecorations(code: string, words?: CodeBlockWordSpec[]): { start: number; end: number; properties: { class: string } }[];
export function stripNotationComments(code: string): string;
export function toPlainLines(code: string, startLine?: number): CodeBlockLine[];
export function markdownCodeProps(props: { children?: unknown; className?: string }): { code: string; language?: string };
export function markdownFences(markdown: string): CodeBlockMarkdownPart[];
export function highlightCode(code: string, options?: CodeBlockHighlightOptions): Promise<CodeBlockLine[]>;
export function resetCodeBlockHighlighter(): void;
export function ansiToLines(text: string, startLine?: number): CodeBlockLine[];
export function parseUnifiedDiff(patch: string): CodeBlockPatchFile[];
