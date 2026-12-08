/**
 * @block cta-01
 * @title Call-to-action banner
 * @description A full-width primary banner with a headline, one line of copy and two actions that stack on small screens.
 * @categories cta, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { ArrowRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ArrowRight });

export default function Cta01() {
	return el("section", { class: "px-4 py-12" },
		el("div", { class: "mx-auto flex max-w-5xl flex-col items-start gap-6 rounded-2xl bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:justify-between md:p-12" },
			el("div", { class: "flex max-w-xl flex-col gap-2" },
				el("h2", { class: "text-2xl font-semibold tracking-tight md:text-3xl" }, "Your next release can start this afternoon"),
				el("p", { class: "text-primary-foreground/80" }, "Bring one screen over, keep the rest of your stack. Most teams ship their first block in under an hour.")),
			el("div", { class: "flex w-full flex-col gap-3 sm:w-auto sm:flex-row" },
				Button({ variant: "secondary", size: "lg" }, "Create a workspace", I.ArrowRight()),
				Button({ variant: "ghost", size: "lg", class: "text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" }, "Talk to us"))));
}
