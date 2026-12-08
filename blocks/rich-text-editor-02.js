/**
 * @block rich-text-editor-02
 * @title Markdown editor with preview
 * @description A split Markdown editor: a textarea with a small toolbar that wraps the selection, and a live preview tab that renders headings, emphasis, code and lists.
 * @categories rich-text-editor, content, developer
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Tabs, TabsList, TabsTrigger, Textarea } from "@nemanjan00/qrp-shadcdn";
import { Bold, Italic, Code } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Bold, Italic, Code });
const INITIAL = "## Weekly update\n\nShipped **dark mode** for the dashboard and fixed _two_ chart bugs.\n\n- Faster tables\n- `npm run check` is green";

const escapeHtml = (text) => text.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[char]);
const inline = (text) => escapeHtml(text)
	.replace(/`([^`]+)`/g, "<code class=\"rounded bg-muted px-1\">$1</code>")
	.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
	.replace(/_([^_]+)_/g, "<em>$1</em>");
// A deliberately tiny Markdown subset; swap in a real parser for production.
const render = (source) => source.split(/\n{2,}/).map((block) => {
	if (block.startsWith("## ")) {
		return `<h2 class="text-lg font-semibold">${inline(block.slice(3))}</h2>`;
	}
	if (block.split("\n").every((line) => line.startsWith("- "))) {
		return `<ul class="list-disc pl-6">${block.split("\n").map((line) => `<li>${inline(line.slice(2))}</li>`).join("")}</ul>`;
	}
	return `<p>${inline(block)}</p>`;
}).join("");

export default function RichTextEditor02() {
	const s = state({ text: INITIAL, tab: "write" });
	const wrap = (marker) => () => {
		const area = document.getElementById("rich-text-editor-02-input");
		const { selectionStart: start, selectionEnd: end } = area;
		s.text = `${s.text.slice(0, start)}${marker}${s.text.slice(start, end) || "text"}${marker}${s.text.slice(end)}`;
		area.focus();
	};
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-8" },
		Tabs({ value: [s, "tab"] },
			el("div", { class: "flex items-center justify-between gap-2" },
				TabsList(TabsTrigger({ value: "write" }, "Write"), TabsTrigger({ value: "preview" }, "Preview")),
				when(() => s.tab === "write", () => el("div", { class: "flex gap-1" },
					Button({ variant: "ghost", size: "icon-sm", "aria-label": "Bold", onclick: wrap("**") }, I.Bold()),
					Button({ variant: "ghost", size: "icon-sm", "aria-label": "Italic", onclick: wrap("_") }, I.Italic()),
					Button({ variant: "ghost", size: "icon-sm", "aria-label": "Code", onclick: wrap("`") }, I.Code()))))),
		when(() => s.tab,
			(tab) => (tab === "write"
				? Textarea({ id: "rich-text-editor-02-input", rows: 12, class: "font-mono text-sm", "aria-label": "Markdown", bind: [s, "text"] })
				: (() => {
					const preview = el("div", { class: "flex min-h-72 flex-col gap-3 rounded-md border px-4 py-3 text-sm" });
					preview.innerHTML = render(s.text);
					return preview;
				})())));
}
