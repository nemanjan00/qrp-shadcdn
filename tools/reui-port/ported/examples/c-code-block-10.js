// Ported from ReUI's c-code-block-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { ScrollArea, ScrollBar } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock, CodeBlockContent, CodeBlockCopyButton, CodeBlockExpandButton, CodeBlockHeader, CodeBlockTitle, useCodeBlockConfig } from "@nemanjan00/qrp-shadcdn/reui/code-block";
/**
 * An excerpt that opens partway through a generated file, so the first row
 * reads 120 rather than 1. `startLine` only resets the gutter's CSS counter:
 * line specs keep addressing source lines, so moving the offset never
 * invalidates a `highlightedLines` value.
 */
const code = Array.from({
	length: 26
}, (_, index) => `export const rule${index + 120} = { id: ${index + 120}, enabled: true }`).join("\n");

/*
 * The collapse cap lives on the ScrollArea VIEWPORT and follows the block's
 * own `expanded` state through `useCodeBlockConfig`, so "Show more" releases
 * the cap and every scrollbar on this block is the shadcn one. `maxLines`
 * still marks the block collapsible; with the surface composed here it caps
 * nothing itself.
 */
function CollapsibleArea(...children) {
	return useCodeBlockConfig(ScrollArea({
		class: "rounded-[inherit]"
	}, ...children, ScrollBar({
		orientation: "horizontal"
	})), (config, node) => {
		/* overflow-hidden makes collapsed mean collapsed - without it the
       reader could wheel through everything under the "Show more" fade.
       The 208px cap is chosen to LAND near maxLines' 8 rows, not derived
       from it. */
		const collapsed = !(config && config.expanded);
		["**:data-[slot=scroll-area-viewport]:max-h-52", "**:data-[slot=scroll-area-viewport]:overflow-hidden"].forEach(name => node.classList.toggle(name, collapsed));
	});
}
export default function Pattern() {
	return el("div", {
		class: "w-full max-w-2xl"
	}, CodeBlock({
		code: code,
		language: "typescript",
		showLineNumbers: true,
		startLine: 120,
		maxLines: 8
	}, CodeBlockHeader(CodeBlockTitle("rules.generated.ts"), CodeBlockCopyButton({
		class: "ml-auto"
	})), CollapsibleArea(CodeBlockContent()), CodeBlockExpandButton()));
}
