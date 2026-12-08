/**
 * @block card-02
 * @title Notification settings card
 * @description A settings card listing notification channels with descriptions and switches, plus a save footer that reports changes.
 * @categories card, settings
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Label, Separator, Switch } from "@nemanjan00/qrp-shadcdn";

const CHANNELS = [
	{ id: "mentions", label: "Mentions", hint: "When someone @mentions you in a comment." },
	{ id: "digest", label: "Weekly digest", hint: "A Monday summary of what changed." },
	{ id: "billing", label: "Billing alerts", hint: "Failed payments and plan changes." }
];

export default function Card02() {
	const initial = { mentions: true, digest: false, billing: true };
	const s = state({ ...initial, saved: { ...initial } });
	const dirty = () => CHANNELS.some((channel) => s[channel.id] !== s.saved[channel.id]);
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-md" },
			CardHeader(CardTitle("Notifications"), CardDescription("Choose what reaches your inbox.")),
			CardContent({ class: "flex flex-col gap-4" }, CHANNELS.map((channel, index) => [
				index > 0 ? Separator() : null,
				el("div", { class: "flex items-start justify-between gap-4" },
					el("div", { class: "flex flex-col gap-1" },
						Label({ for: `card-02-${channel.id}` }, channel.label),
						el("p", { class: "text-sm text-muted-foreground" }, channel.hint)),
					Switch({ id: `card-02-${channel.id}`, checked: [s, channel.id] }))
			])),
			CardFooter({ class: "justify-between gap-2" },
				el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (dirty() ? "Unsaved changes" : "All changes saved")),
				Button({ disabled: () => !dirty(), onclick: () => {
					s.saved = { mentions: s.mentions, digest: s.digest, billing: s.billing };
				} }, "Save"))));
}
