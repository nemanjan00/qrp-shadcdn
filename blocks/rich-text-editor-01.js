/**
 * @block rich-text-editor-01
 * @title Minimal rich-text editor
 * @description A contenteditable editor with a formatting toolbar (bold, italic, underline, headings, lists, link), active-state toggles and a word count.
 * @categories rich-text-editor, form, content
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Separator, Toggle } from "@nemanjan00/qrp-shadcdn";
import { Bold, Italic, Underline, Heading2, List, ListOrdered, Link } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Bold, Italic, Underline, Heading2, List, ListOrdered, Link });
const MARKS = [["bold", I.Bold, "Bold"], ["italic", I.Italic, "Italic"], ["underline", I.Underline, "Underline"]];
const INITIAL = "<h2>Release notes</h2><p>This week we shipped <strong>keyboard navigation</strong> for tables and fixed the legend overflow on phones.</p><ul><li>Faster charts</li><li>New empty states</li></ul>";

// execCommand is deprecated but still the only built-in way to format a
// contenteditable; a production editor would use a model-based library.
const run = (command, value) => document.execCommand(command, false, value);

export default function RichTextEditor01() {
	const s = state({ active: {}, words: 0 });
	const sync = () => {
		s.active = Object.fromEntries(MARKS.map(([command]) => [command, document.queryCommandState(command)]));
	};
	const editor = el("div", {
		contenteditable: "true",
		role: "textbox",
		"aria-multiline": "true",
		"aria-label": "Document",
		class: "prose-sm min-h-56 px-4 py-3 outline-none [&_h2]:text-lg [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_a]:underline",
		oninput: () => {
			s.words = editor.textContent.trim().split(/\s+/).filter(Boolean).length;
		},
		onkeyup: sync,
		onmouseup: sync
	});
	editor.innerHTML = INITIAL;
	s.words = editor.textContent.trim().split(/\s+/).length;
	const apply = (command, value) => () => {
		editor.focus();
		run(command, value);
		sync();
	};
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		el("div", { class: "overflow-hidden rounded-lg border focus-within:ring-2 focus-within:ring-ring/50" },
			el("div", { class: "flex flex-wrap items-center gap-1 border-b bg-muted/40 p-1", role: "toolbar", "aria-label": "Formatting" },
				MARKS.map(([command, icon, label]) => Toggle({ size: "sm", "aria-label": label, pressed: () => Boolean(s.active[command]), onPressedChange: apply(command) }, icon())),
				Separator({ orientation: "vertical", class: "mx-1 h-6" }),
				Button({ variant: "ghost", size: "icon-sm", "aria-label": "Heading", onclick: apply("formatBlock", "h2") }, I.Heading2()),
				Button({ variant: "ghost", size: "icon-sm", "aria-label": "Bulleted list", onclick: apply("insertUnorderedList") }, I.List()),
				Button({ variant: "ghost", size: "icon-sm", "aria-label": "Numbered list", onclick: apply("insertOrderedList") }, I.ListOrdered()),
				Button({ variant: "ghost", size: "icon-sm", "aria-label": "Link", onclick: apply("createLink", "https://example.com") }, I.Link())),
			editor,
			el("div", { class: "flex justify-end border-t px-3 py-1.5 text-xs text-muted-foreground tabular-nums" }, () => `${s.words} words`)));
}
