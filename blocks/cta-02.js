/**
 * @block cta-02
 * @title Newsletter call to action
 * @description A bordered card inviting readers to subscribe, with a topic toggle, an email field and a confirmation message.
 * @categories cta, marketing, newsletter
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Input, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { MailCheck } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MailCheck });

export default function Cta02() {
	const s = state({ email: "", topics: ["releases"], done: false });
	return el("section", { class: "px-4 py-12" },
		Card({ class: "mx-auto max-w-2xl" },
			CardContent({ class: "flex flex-col gap-6 text-center" },
				el("div", { class: "mx-auto flex size-12 items-center justify-center rounded-full bg-muted" }, I.MailCheck({ class: "size-5" })),
				el("div", { class: "flex flex-col gap-2" },
					el("h2", { class: "text-2xl font-semibold tracking-tight" }, "One useful email a month"),
					el("p", { class: "text-muted-foreground" }, "Pick what you care about. We send nothing else.")),
				ToggleGroup({ type: "multiple", variant: "outline", value: [s, "topics"], class: "mx-auto flex-wrap" },
					ToggleGroupItem({ value: "releases" }, "Releases"),
					ToggleGroupItem({ value: "guides" }, "Guides"),
					ToggleGroupItem({ value: "events" }, "Events")),
				el("form", {
					class: "flex flex-col gap-2 sm:flex-row",
					onsubmit: (event) => {
						event.preventDefault();
						s.done = s.email.includes("@");
					}
				},
				Input({ type: "email", placeholder: "Email address", "aria-label": "Email address", bind: [s, "email"] }),
				Button({ type: "submit" }, "Subscribe")),
				el("p", { class: "text-sm text-muted-foreground", "aria-live": "polite" },
					() => (s.done ? `Subscribed to ${s.topics.length} topic${s.topics.length === 1 ? "" : "s"}.` : "Unsubscribe with one click.")))));
}
