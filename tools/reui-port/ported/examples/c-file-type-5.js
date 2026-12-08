// Ported from ReUI's c-file-type-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { FILE_TYPE_EXTENSION_NAMES, FileType, getFileTypeCategory } from "@nemanjan00/qrp-shadcdn/reui/file-type";
const VARIANTS = [{
	value: "outline",
	label: "Outline"
}, {
	value: "solid",
	label: "Solid"
}, {
	value: "light",
	label: "Light"
}, {
	value: "mono",
	label: "Mono"
}];

/* Partial: folder and empty are families without an extension, so they
   never form a group here. */
const FAMILY_NAMES = {
	document: "Documents",
	spreadsheet: "Spreadsheets",
	presentation: "Presentations",
	image: "Images",
	video: "Video",
	audio: "Audio",
	code: "Code and data",
	archive: "Archives",
	design: "Design",
	executable: "Applications",
	font: "Fonts"
};

/* Grouped through the primitive's own lookup, so a format added to its
   table lands in the right family with no change here. A Map keeps the
   table's order: documents first, fonts last. */
const GROUPS = Array.from(FILE_TYPE_EXTENSION_NAMES.reduce((groups, type) => {
	const category = getFileTypeCategory(type);
	groups.set(category, [...(groups.get(category) ?? []), type]);
	return groups;
}, new Map()));
export default function Pattern() {
	return Tabs({
		defaultValue: "outline",
		class: "w-full"
	}, el("div", {
		class: "flex flex-wrap items-center justify-between gap-3"
	}, TabsList({
		"aria-label": "Variant"
	}, VARIANTS.map(({
		value,
		label
	}) => TabsTrigger({
		value: value
	}, label))), el("p", {
		class: "text-muted-foreground text-sm"
	}, FILE_TYPE_EXTENSION_NAMES.length, " extensions in ", GROUPS.length, " ", "families")), VARIANTS.map(({
		value
	}) => TabsContent({
		value: value
	}, el("div", {
		class: "@container"
	}, el("div", {
		class: "divide-y"
	}, GROUPS.map(([category, types]) => el("div", {
		class: "flex flex-col gap-3 py-4 last:pb-0 @2xl:flex-row @2xl:gap-6"
	}, el("p", {
		class: "flex items-baseline gap-2 text-sm font-medium @2xl:w-36 @2xl:shrink-0 @2xl:pt-2.5"
	}, FAMILY_NAMES[category] ?? category, el("span", {
		class: "text-muted-foreground text-xs font-normal tabular-nums"
	}, types.length)), el("ul", {
		class: "flex flex-wrap gap-2"
	}, types.map(type => el("li", {}, FileType({
		type: type,
		variant: value
	})))))))))));
}
