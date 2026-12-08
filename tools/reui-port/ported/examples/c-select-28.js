// Ported from ReUI's c-select-28 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
const americas = [{
	value: "est",
	label: "EST",
	offset: "UTC-5"
}, {
	value: "cst",
	label: "CST",
	offset: "UTC-6"
}, {
	value: "pst",
	label: "PST",
	offset: "UTC-8"
}];
const europe = [{
	value: "gmt",
	label: "GMT",
	offset: "UTC+0"
}, {
	value: "cet",
	label: "CET",
	offset: "UTC+1"
}];
const asia = [{
	value: "ist",
	label: "IST",
	offset: "UTC+5:30"
}, {
	value: "jst",
	label: "JST",
	offset: "UTC+9"
}];
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Select(SelectTrigger(SelectValue({
		placeholder: "Select a timezone"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(SelectLabel("Americas"), americas.map(tz => SelectItem({
		value: tz.value
	}, el("span", {
		class: "flex items-center justify-between gap-3"
	}, el("span", {}, tz.label), el("span", {
		class: "text-muted-foreground text-xs"
	}, tz.offset))))), SelectSeparator(), SelectGroup(SelectLabel("Europe"), europe.map(tz => SelectItem({
		value: tz.value
	}, el("span", {
		class: "flex items-center justify-between gap-3"
	}, el("span", {}, tz.label), el("span", {
		class: "text-muted-foreground text-xs"
	}, tz.offset))))), SelectSeparator(), SelectGroup(SelectLabel("Asia"), asia.map(tz => SelectItem({
		value: tz.value
	}, el("span", {
		class: "flex items-center justify-between gap-3"
	}, el("span", {}, tz.label), el("span", {
		class: "text-muted-foreground text-xs"
	}, tz.offset))))))));
}
