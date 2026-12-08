/**
 * @block coupon-02
 * @title Offer tickets
 * @description Ticket-style offer cards with a perforated edge, expiry date and a copy-code button that confirms the copy.
 * @categories coupon, marketing, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Copy, Check } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Copy, Check });
const OFFERS = [
	{ code: "SPRING25", title: "25% off outdoor", detail: "On orders over $80", expires: "Apr 30" },
	{ code: "SHIPFREE", title: "Free delivery", detail: "Any order, any size", expires: "Mar 15" },
	{ code: "BUNDLE3", title: "3 for 2 on basics", detail: "Mix and match", expires: "May 1" }
];

export default function Coupon02() {
	const s = state({ copied: "" });
	const copy = (code) => {
		const done = () => {
			s.copied = code;
		};
		if (navigator.clipboard) {
			navigator.clipboard.writeText(code).then(done, done);
		} else {
			done();
		}
	};
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-4 px-4 py-12 md:grid-cols-3" }, OFFERS.map((offer) => el("article", { class: "flex overflow-hidden rounded-xl border bg-card" },
		el("div", { class: "flex flex-1 flex-col gap-1 p-5" },
			el("span", { class: "text-xs font-medium text-muted-foreground uppercase" }, `Until ${offer.expires}`),
			el("h3", { class: "text-lg font-semibold" }, offer.title),
			el("p", { class: "text-sm text-muted-foreground" }, offer.detail)),
		el("div", { class: "flex flex-col items-center justify-center gap-2 border-l-2 border-dashed bg-muted/40 p-4" },
			el("code", { class: "font-mono text-sm font-semibold" }, offer.code),
			Button({ size: "sm", variant: "outline", onclick: () => copy(offer.code) },
				() => (s.copied === offer.code ? I.Check() : I.Copy()),
				() => (s.copied === offer.code ? "Copied" : "Copy"))))));
}
