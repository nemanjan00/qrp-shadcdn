/**
 * @block settings-02
 * @title Appearance preferences
 * @description Theme selection as preview cards (light, dark, system), density radio group and a font-size slider with live sample text.
 * @categories settings, appearance
 */
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Label, RadioGroup, RadioGroupItem, Slider } from "@nemanjan00/qrp-shadcdn";

const THEMES = [
	{ id: "light", label: "Light", preview: "bg-white border-zinc-200", bar: "bg-zinc-200" },
	{ id: "dark", label: "Dark", preview: "bg-zinc-900 border-zinc-700", bar: "bg-zinc-700" },
	{ id: "system", label: "System", preview: "bg-gradient-to-r from-white to-zinc-900 border-zinc-400", bar: "bg-zinc-400" }
];

export default function Settings02() {
	const s = state({ theme: "system", density: "comfortable", size: 15 });
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-2xl" },
			CardHeader(CardTitle("Appearance"), CardDescription("Make the app feel like yours.")),
			CardContent({ class: "flex flex-col gap-8" },
				el("fieldset", { class: "flex flex-col gap-3" },
					el("legend", { class: "mb-3 text-sm font-medium" }, "Theme"),
					RadioGroup({ value: [s, "theme"], class: "grid grid-cols-3 gap-3" }, THEMES.map((theme) => Label({ for: `settings-02-${theme.id}`, class: "flex cursor-pointer flex-col gap-2" },
						el("div", { class: () => `flex h-20 flex-col gap-1.5 rounded-lg border-2 p-2 ${theme.preview} ${s.theme === theme.id ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}` },
							el("div", { class: `h-2 w-1/2 rounded ${theme.bar}` }), el("div", { class: `h-2 w-3/4 rounded ${theme.bar}` })),
						el("span", { class: "flex items-center gap-2 font-normal" }, RadioGroupItem({ value: theme.id, id: `settings-02-${theme.id}` }), theme.label))))),
				el("fieldset", { class: "flex flex-col gap-3" },
					el("legend", { class: "mb-3 text-sm font-medium" }, "Density"),
					RadioGroup({ value: [s, "density"], class: "flex flex-wrap gap-6" }, [["compact", "Compact"], ["comfortable", "Comfortable"], ["spacious", "Spacious"]].map(([value, label]) => el("div", { class: "flex items-center gap-2" },
						RadioGroupItem({ value, id: `settings-02-${value}` }), Label({ for: `settings-02-${value}`, class: "font-normal" }, label))))),
				el("div", { class: "flex flex-col gap-3" },
					el("div", { class: "flex justify-between" }, Label("Font size"), el("span", { class: "text-sm tabular-nums text-muted-foreground" }, () => `${s.size}px`)),
					Slider({ value: [s, "size"], min: 12, max: 20, "aria-label": "Font size" }),
					el("p", { class: "rounded-md border p-3", style: () => `font-size: ${s.size}px` }, "The quick brown fox jumps over the lazy dog.")))));
}
