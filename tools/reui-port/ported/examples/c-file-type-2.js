// Ported from ReUI's c-file-type-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
const variants = ["outline", "solid", "light", "mono"];

// The same types in every row, so the variant is the only thing that changes.
const types = ["pdf", "docx", "xlsx", "jpg", "zip"];
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-fit flex-col gap-5"
	}, variants.map(variant => el("div", {
		class: "flex flex-col gap-2.5"
	}, el("span", {
		class: "text-muted-foreground text-xs capitalize"
	}, variant), el("div", {
		class: "flex gap-4"
	}, types.map(type => FileType({
		type: type,
		variant: variant
	}))))));
}
