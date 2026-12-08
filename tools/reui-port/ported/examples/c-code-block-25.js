// Ported from ReUI's c-code-block-25 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Card } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CodeBlock, CodeBlockHeader, CodeBlockLineActions, CodeBlockTitle } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { Plus, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const FILE = "use-mobile.ts";
const PATH = "src/hooks/use-mobile.ts";
const code = `import { useEffect, useState } from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState<boolean>()

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)")
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}`;

/*
 * The gutter button turns code into REFERENCES: press + on a line and the
 * composer below gains a file:line badge, or select a range first and one
 * press references every selected line. `useCodeBlockSelection` is what makes
 * the range case possible - the render prop alone only knows its own line.
 */
function AddToChat({
	line,
	onAdd,
	selection
}) {
	const batch = () => selection.selectedLines.length > 0 ? selection.selectedLines : [line];
	return Button({
		type: "button",
		size: "icon-xs",
		"aria-label": () => batch().length > 1 ? `Reference ${batch().length} selected lines in the chat` : `Reference line ${line} in the chat`,
		title: () => batch().length > 1 ? `Reference ${batch().length} lines` : `Reference line ${line}`,
		onclick: () => {
			onAdd(batch());
			selection.clearSelection();
		},
		class: "size-5"
	}, lucideIcon("plus", Plus, {}));
}
export default function Pattern() {
	const s = state({
		refs: [],
		highlighted: null
	});
	const addLines = lines => s.refs = (current => [...new Set([...current, ...lines])].sort((a, b) => a - b))(s.refs);
	return el("div", {
		class: "flex w-full max-w-2xl flex-col gap-3"
	}, CodeBlock({
		code: code,
		language: "typescript",
		showLineNumbers: true,
		selectable: true,
		highlightedLines: () => s.highlighted === null ? undefined : [s.highlighted]
	}, CodeBlockHeader(CodeBlockTitle(FILE), el("span", {
		class: "text-muted-foreground ml-auto text-xs"
	}, "Press + on a line to reference it")), CodeBlockLineActions({
		side: "gutter"
	}, ({
		line,
		selection
	}) => AddToChat({
		line: line,
		onAdd: addLines,
		selection: selection
	}))), Card({
		size: "sm",
		class: "gap-2 p-3"
	}, el("div", {
		class: "flex flex-wrap items-center gap-1.5"
	}, () => s.refs.length === 0 ? el("span", {
		class: "text-muted-foreground px-1 text-sm"
	}, "Ask about ", FILE, "...") : s.refs.map(line => Badge({
		variant: () => s.highlighted === line ? "primary-light" : "outline",
		title: `${PATH}:${line}`,
		class: "gap-0.5 font-mono"
	}, Button({
		variant: "ghost",
		size: "xs",
		"aria-pressed": () => String(s.highlighted === line),
		"aria-label": `Highlight line ${line} in the code`,
		onclick: () => s.highlighted = (current => current === line ? null : line)(s.highlighted),
		class: "h-auto p-0 font-mono hover:bg-transparent"
	}, FILE, ":", line), Button({
		variant: "ghost",
		size: "icon-xs",
		"aria-label": `Remove the reference to line ${line}`,
		onclick: () => {
			s.refs = (current => current.filter(value => value !== line))(s.refs);
			s.highlighted = (current => current === line ? null : current)(s.highlighted);
		},
		class: "size-4 hover:bg-transparent [&_svg]:size-2.5"
	}, lucideIcon("x", X, {}))))), el("div", {
		class: "flex items-center gap-2"
	}, el("span", {
		class: "text-muted-foreground text-xs"
	}, () => s.refs.length > 0 ? `${s.refs.length} ${s.refs.length === 1 ? "line" : "lines"} in context` : "No context yet"), Button({
		size: "xs",
		class: "ml-auto",
		disabled: () => !s.refs.length
	}, "Ask AI"))));
}
