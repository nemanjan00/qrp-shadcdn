/**
 * @block wishlist-02
 * @title Shared wishlist
 * @description A gift list with owner header, share link copy, per-item priority badges and a claim toggle so friends avoid duplicates.
 * @categories wishlist, ecommerce, social
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Checkbox, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Label } from "@nemanjan00/qrp-shadcdn";
import { Link } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Link });
const ITEMS = [
	{ id: "g1", name: "Pour-over kettle", price: "$74", priority: "High" },
	{ id: "g2", name: "Hiking poles", price: "$95", priority: "Medium" },
	{ id: "g3", name: "Field notebook, 3 pack", price: "$18", priority: "Low" }
];
const SHARE_URL = "https://example.com/lists/maya-30";

export default function Wishlist02() {
	const s = state({ claimed: { g2: true }, copied: false });
	return el("section", { class: "mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-12" },
		el("div", { class: "flex items-center gap-3" },
			Avatar({ class: "size-12" }, AvatarFallback("MA")),
			el("div", { class: "flex flex-col" },
				el("h2", { class: "text-xl font-semibold" }, "Maya's 30th"),
				el("p", { class: "text-sm text-muted-foreground" }, "Claim a gift so nobody doubles up."))),
		InputGroup(
			InputGroupAddon(I.Link()),
			InputGroupInput({ value: SHARE_URL, readonly: true, "aria-label": "Share link" }),
			InputGroupAddon({ align: "inline-end" }, InputGroupButton({ onclick: () => {
				s.copied = true;
			} }, () => (s.copied ? "Copied" : "Copy")))),
		el("ul", { class: "flex flex-col divide-y rounded-lg border" }, ITEMS.map((item) => el("li", { class: "flex items-center gap-3 p-4" },
			Checkbox({ id: `wishlist-02-${item.id}`, checked: () => Boolean(s.claimed[item.id]), onCheckedChange: (on) => {
				s.claimed = { ...s.claimed, [item.id]: on === true };
			} }),
			Label({ for: `wishlist-02-${item.id}`, class: () => `flex-1 font-normal ${s.claimed[item.id] ? "text-muted-foreground line-through" : ""}` }, item.name),
			Badge({ variant: item.priority === "High" ? "default" : "outline" }, item.priority),
			el("span", { class: "w-12 text-right text-sm tabular-nums" }, item.price)))),
		Button({ variant: "outline", class: "w-fit" }, "Suggest an item"));
}
