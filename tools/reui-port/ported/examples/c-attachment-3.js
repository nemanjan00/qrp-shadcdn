// Ported from ReUI's c-attachment-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Attachment, AttachmentContent, AttachmentGroup, AttachmentMedia, AttachmentTitle, AttachmentTrigger } from "@nemanjan00/qrp-shadcdn";
// Thumbnails are requested at the card width and twice the density, so the
// strip never pulls a full size screenshot down to paint a 120px square.
const SHOTS = [{
	id: "gradient",
	name: "brand-gradient.png",
	dimensions: "2400 x 1600",
	src: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&h=120&dpr=2&q=80",
	alt: "Purple and orange gradient artwork"
}, {
	id: "mesh",
	name: "mesh-backdrop.png",
	dimensions: "1800 x 1200",
	src: "https://images.unsplash.com/photo-1620121692029-d088224ddc74?w=120&h=120&dpr=2&q=80",
	alt: "Blue and violet mesh render"
}, {
	id: "spectrum",
	name: "spectrum-wash.jpg",
	dimensions: "3000 x 2000",
	src: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=120&h=120&dpr=2&q=80",
	alt: "Soft rainbow spectrum wash"
}, {
	id: "waves",
	name: "wave-pattern.png",
	dimensions: "1200 x 1200",
	src: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=120&h=120&dpr=2&q=80",
	alt: "Magenta and violet wave pattern"
}, {
	id: "ink",
	name: "ink-render.png",
	dimensions: "2000 x 1400",
	src: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=120&h=120&dpr=2&q=80",
	alt: "Colourful ink dispersing in water"
}];
export default function Pattern() {
	const s = state({
		selectedId: null
	});

	// Boots with nothing chosen so the first click is the thing on show, and
	// the selected shot is looked up during render rather than duplicated.
	const selected = () => SHOTS.find(shot => shot.id === s.selectedId) ?? null;
	return el("div", {
		class: "mx-auto flex w-full max-w-sm flex-col gap-2"
	}, AttachmentGroup({
		role: "group",
		"aria-label": "Screenshots in this thread"
	}, SHOTS.map(shot =>
	/*
   * A vertical card takes its own fixed width, so a w-full here would
   * collapse the strip into one column and kill the snap scrolling.
   */
		Attachment({
			orientation: "vertical"
		}, AttachmentMedia({
			variant: "image"
		}, el("img", {
			src: shot.src,
			alt: shot.alt,
			width: 120,
			height: 120,
			loading: "lazy",
			decoding: "async"
		})), AttachmentContent(AttachmentTitle(shot.name)), AttachmentTrigger({
			type: "button",
			"aria-label": `Preview ${shot.name}`,
			"aria-pressed": () => String(s.selectedId === shot.id),
			onclick: () => s.selectedId = shot.id
		})))), el("p", {
		class: "text-muted-foreground text-xs",
		"aria-live": "polite"
	}, when(selected, shot => [shot.name, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	}), shot.dimensions], () => "Select a shot to see its details.")));
}
