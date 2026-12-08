// Ported from ReUI's c-carousel-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Card, Carousel, CarouselContent, CarouselItem, cn } from "@nemanjan00/qrp-shadcdn";

export default function Pattern() {
	const s = state({
		current: 0,
		count: 0
	});
	let carousel = null;

	const dots = () => Array.from({ length: s.count }, (_, index) => index);

	const root = Carousel({
		setApi: (api) => {
			carousel = api;
		},
		class: "w-full max-w-xs"
	}, CarouselContent(Array.from({
		length: 5
	}).map((_, index) => CarouselItem(el("div", {
		class: "p-1"
	}, Card({
		class: "group/card relative aspect-square overflow-hidden border-0 p-0"
	}, el("img", {
		src: `https://picsum.photos/800/800?grayscale&random=${index + 45}`,
		alt: `Slide ${index + 1}`,
		width: 800,
		height: 800,
		class: "absolute inset-0 size-full scale-100 object-cover transition-transform duration-500 ease-in-out group-hover/card:scale-105"
	}), el("div", {
		class: "absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/80 to-transparent"
	}), el("div", {
		class: "absolute inset-0 top-auto flex flex-col justify-end bg-black/20 p-4"
	}, el("h3", {
		class: "text-xl font-bold text-white"
	}, "Slide ", index + 1), el("p", {
		class: "text-sm text-white/90"
	}, "Feature description for slide ", index + 1, "."))))))), el("div", {
		class: "flex justify-center gap-2 py-3"
	}, list(dots, (index) => index, (index) => el("button", {
		class: () => cn("h-2 cursor-pointer rounded-full transition-all duration-500 ease-in-out", index === s.current ? "bg-primary w-4 opacity-100" : "bg-muted-foreground w-2 opacity-30 hover:opacity-50"),
		onclick: () => carousel && carousel.scrollTo(index),
		"aria-label": `Go to slide ${index + 1}`
	}))));

	if(carousel) {
		s.count = carousel.scrollSnapList().length;
		s.current = carousel.selectedScrollSnap();
		carousel.on("select", () => {
			s.current = carousel.selectedScrollSnap();
		});
	}

	return root;
}
