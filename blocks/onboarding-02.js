/**
 * @block onboarding-02
 * @title Welcome tour carousel
 * @description A welcome dialog that pages through three feature slides with dots, back/next and a finish action.
 * @categories onboarding, dialog
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
import { LayoutDashboard, Bell, Users } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ LayoutDashboard, Bell, Users });
const SLIDES = [
	{ icon: I.LayoutDashboard, title: "Dashboards that update themselves", text: "Connect once; every chart stays live." },
	{ icon: I.Bell, title: "Alerts that respect your time", text: "Only when a metric really moves, never at 3 a.m. unless you ask." },
	{ icon: I.Users, title: "Built for the whole team", text: "Comment on any number and pull people in with a mention." }
];

export default function Onboarding02() {
	const s = state({ open: true, index: 0 });
	const last = () => s.index === SLIDES.length - 1;
	return el("div", { class: "flex justify-center px-4 py-8" },
		Dialog({ open: [s, "open"] },
			DialogTrigger(Button({ variant: "outline" }, "Replay the tour")),
			DialogContent({ class: "sm:max-w-md" },
				when(() => s.index + 1, (position) => {
					const slide = SLIDES[position - 1];
					return el("div", { class: "flex flex-col items-center gap-4 pt-4 text-center" },
						el("div", { class: "flex size-16 items-center justify-center rounded-2xl bg-muted" }, slide.icon({ class: "size-7" })),
						DialogTitle(slide.title),
						DialogDescription(slide.text));
				}),
				el("div", { class: "flex justify-center gap-1.5", role: "tablist", "aria-label": "Tour slides" }, SLIDES.map((slide, index) => el("button", {
					type: "button",
					role: "tab",
					"aria-selected": () => String(s.index === index),
					"aria-label": `Slide ${index + 1}`,
					class: () => `h-1.5 rounded-full transition-all ${s.index === index ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30"}`,
					onclick: () => {
						s.index = index;
					}
				}))),
				el("div", { class: "flex justify-between" },
					Button({ variant: "ghost", disabled: () => s.index === 0, onclick: () => {
						s.index -= 1;
					} }, "Back"),
					Button({ onclick: () => {
						if (last()) {
							s.open = false;
							s.index = 0;
						} else {
							s.index += 1;
						}
					} }, () => (last() ? "Get started" : "Next"))))));
}
