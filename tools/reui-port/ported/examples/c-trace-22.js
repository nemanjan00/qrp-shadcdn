// Ported from ReUI's c-trace-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state } from "@nemanjan00/qrp";
import { Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CloudUpload, Globe, Image, Video } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const RENDITIONS = [{
	label: "2160p HEVC",
	speed: 4,
	size: "1.4 GB"
}, {
	label: "1080p H.264",
	speed: 7,
	size: "612 MB"
}, {
	label: "720p H.264",
	speed: 11,
	size: "318 MB"
}];
const AFTER_ENCODE = ["thumbnails", "publish", "done"];
const STATUS = ["pending", "running", undefined];
const LABELS = {
	thumbnails: ["Generate thumbnails", "Generating 24 thumbnails", "Generated 24 thumbnails"],
	publish: ["Publish to the CDN", "Publishing to the CDN", "Published to the CDN"]
};

// Renditions encode in parallel under one row that stays open while any of
// them runs.
export default function Pattern() {
	const s = state({
		progress: RENDITIONS.map(() => 0),
		// Steps finished after encoding: 0 while thumbnails run, 2 when published.
		after: 0,
		encodeOpen: undefined
	});

	// The stage is derived, never stored, so it cannot lag behind the numbers.
	const finished = () => s.progress.filter(p => p >= 100).length;
	const encoding = () => finished() < RENDITIONS.length;
	const stage = () => encoding() ? "encode" : AFTER_ENCODE[s.after];
	effect(() => {
		if (stage() === "done") return;
		const busy = encoding();
		const timer = window.setTimeout(() => {
			if (busy) {
				s.progress = s.progress.map((p, i) => Math.min(100, p + RENDITIONS[i].speed));
			} else {
				s.after += 1;
			}
		}, busy ? 160 : 1200);
		onDispose(() => window.clearTimeout(timer));
	});

	// 0 pending, 1 running, 2 done: the index into that step's LABELS.
	const stepState = step => {
		const index = AFTER_ENCODE.indexOf(step);
		if (encoding() || s.after < index) return 0;
		return s.after === index ? 1 : 2;
	};
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceLine(TraceIcon(lucideIcon("cloud-upload", CloudUpload, {})), TraceTitle("Uploaded launch-keynote.mov"), TraceDescription("1.8 GB")), TraceCollapsible({
		open: () => s.encodeOpen ?? encoding(),
		onOpenChange: value => {
			s.encodeOpen = value;
		}
	}, TraceCollapsibleTrigger(TraceLine({
		status: () => encoding() ? "running" : undefined
	}, TraceIcon(lucideIcon("video", Video, {})), TraceTitle(() => encoding() ? `Encoding ${RENDITIONS.length} renditions` : `Encoded ${RENDITIONS.length} renditions`), TraceDescription(finished, " of ", RENDITIONS.length))), TraceCollapsibleContent(Trace(RENDITIONS.map((rendition, index) => {
		const done = () => s.progress[index] >= 100;
		return TraceLine({
			status: () => done() ? undefined : "running"
		}, TraceTitle(() => done() ? "Encoded" : "Encoding", " ", rendition.label), TraceDescription({
			"aria-hidden": () => String(!done())
		}, () => done() ? rendition.size : `${s.progress[index]}%`));
	})))), TraceLine({
		status: () => STATUS[stepState("thumbnails")]
	}, TraceIcon(lucideIcon("image", Image, {})), TraceTitle(() => LABELS.thumbnails[stepState("thumbnails")])), TraceLine({
		status: () => STATUS[stepState("publish")]
	}, TraceIcon(lucideIcon("globe", Globe, {})), TraceTitle(() => LABELS.publish[stepState("publish")]))), el("p", {
		role: "status",
		class: "sr-only"
	}, () => stage() === "done" ? "Video ready, 4 renditions published" : ""));
}
