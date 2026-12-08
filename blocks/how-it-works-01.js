/**
 * @block how-it-works-01
 * @title Numbered steps
 * @description Three numbered steps in a responsive row, each with an icon tile, a short title and one sentence, joined by a connecting rule on desktop.
 * @categories how-it-works, marketing
 */
import { el } from "@nemanjan00/qrp";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Download, Puzzle, Rocket } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Download, Puzzle, Rocket });
const STEPS = [
	{ icon: I.Download, title: "Install the package", text: "One npm install brings the components and the reactive core." },
	{ icon: I.Puzzle, title: "Drop in a block", text: "Copy a block into your app and point it at your own data." },
	{ icon: I.Rocket, title: "Ship it", text: "Real DOM and no runtime framework: it builds small and loads fast." }
];

export default function HowItWorks01() {
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-16" },
		el("div", { class: "flex flex-col gap-2 text-center" },
			el("h2", { class: "text-3xl font-semibold tracking-tight" }, "From zero to shipped in three steps"),
			el("p", { class: "text-muted-foreground" }, "No migration project. Start with one screen.")),
		el("ol", { class: "relative grid gap-10 md:grid-cols-3" },
			el("div", { class: "absolute top-6 right-[16%] left-[16%] hidden h-px bg-border md:block", "aria-hidden": "true" }),
			STEPS.map((step, index) => el("li", { class: "relative flex flex-col items-center gap-3 text-center" },
				IconTile({ variant: "elevated", size: "lg", class: "bg-background" }, step.icon()),
				el("span", { class: "text-xs font-medium text-muted-foreground" }, `Step ${index + 1}`),
				el("h3", { class: "font-semibold" }, step.title),
				el("p", { class: "max-w-xs text-sm text-muted-foreground" }, step.text)))));
}
