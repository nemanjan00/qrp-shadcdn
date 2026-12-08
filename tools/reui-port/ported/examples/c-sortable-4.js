// Ported from ReUI's c-sortable-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { GripVertical, ListMusic, Music } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultTracks = [{
	id: "1",
	title: "Midnight City",
	artist: "M83",
	album: "Hurry Up, We're Dreaming",
	duration: "4:03",
	plays: "1.2B",
	active: true
}, {
	id: "2",
	title: "Digital Love",
	artist: "Daft Punk",
	album: "Discovery",
	duration: "4:58",
	plays: "845M"
}, {
	id: "3",
	title: "Starlight",
	artist: "Muse",
	album: "Black Holes",
	duration: "3:59",
	plays: "720M"
}, {
	id: "4",
	title: "Take On Me",
	artist: "a-ha",
	album: "Hunting High and Low",
	duration: "3:48",
	plays: "1.8B"
}, {
	id: "5",
	title: "Blue Monday",
	artist: "New Order",
	album: "Power, Corruption",
	duration: "7:29",
	plays: "530M"
}];
export default function Pattern() {
	const s = state({
		tracks: defaultTracks
	});
	return el("div", {
		class: "mx-auto w-full max-w-md"
	}, Frame({
		spacing: "xs"
	}, FrameHeader(el("div", {
		class: "flex items-center justify-between"
	}, el("div", {}, FrameTitle("Queue"), FrameDescription(() => s.tracks.length, " tracks")), Badge({
		variant: "outline",
		size: "sm"
	}, lucideIcon("list-music", ListMusic, {
		class: "size-3"
	}), "Playlist"))), Sortable({
		value: () => s.tracks,
		onValueChange: value => {
			s.tracks = value;
		},
		getItemValue: item => item.id,
		strategy: "vertical",
		class: "space-y-0.5"
	}, list(() => s.tracks, track => track.id, track => SortableItem({
		value: track.id
	}, FramePanel({
		class: "p-0!"
	}, el("div", {
		class: "group flex items-center gap-3 px-3 py-2.5"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "size-4"
	})), el("div", {
		class: "bg-muted flex size-9 shrink-0 items-center justify-center rounded-md"
	}, lucideIcon("music", Music, {
		class: "text-muted-foreground size-4"
	})), el("div", {
		class: "min-w-0 flex-1"
	}, el("p", {
		class: `truncate text-sm font-medium ${track.active ? "text-primary" : ""}`
	}, track.title, track.active && Badge({
		variant: "primary-light",
		size: "xs",
		class: "ms-1.5 align-middle"
	}, "Playing")), el("p", {
		class: "text-muted-foreground truncate text-xs"
	}, track.artist, " · ", track.album)), el("div", {
		class: "flex items-center gap-3"
	}, el("span", {
		class: "text-muted-foreground hidden text-xs tabular-nums sm:inline"
	}, track.plays), el("span", {
		class: "text-muted-foreground text-xs tabular-nums"
	}, track.duration)))))))));
}
