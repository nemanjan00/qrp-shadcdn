// Ported from ReUI's c-carousel-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Carousel, CarouselContent, CarouselItem, cn } from "@nemanjan00/qrp-shadcdn";

const ITEMS_COUNT = 10;

export default function Pattern() {
	const s = state({
		selectedIndex: 0
	});
	let mainApi = null;
	let thumbApi = null;

	const onThumbClick = (index) => {
		if(mainApi && thumbApi) {
			mainApi.scrollTo(index);
		}
	};

	// The main carousel drives the thumbnail strip.
	const onSelect = () => {
		if(!mainApi || !thumbApi) {
			return;
		}

		const index = mainApi.selectedScrollSnap();

		s.selectedIndex = index;
		thumbApi.scrollTo(index);
	};

	const main = Carousel({
		setApi: (api) => {
			mainApi = api;
		},
		class: "w-full"
	}, CarouselContent(Array.from({
		length: ITEMS_COUNT
	}).map((_, index) => CarouselItem(el("div", {
		class: "bg-muted relative aspect-video overflow-hidden rounded-xl"
	}, el("img", {
		src: `https://picsum.photos/1000/800?grayscale&random=${index + 20}`,
		alt: `Slide ${index + 1}`,
		width: 1000,
		height: 800,
		class: "h-full w-full object-cover"
	}))))));

	const thumbs = Carousel({
		setApi: (api) => {
			thumbApi = api;
		},
		opts: {
			containScroll: "keepSnaps",
			dragFree: true
		},
		class: "w-full"
	}, CarouselContent({
		class: "-ml-2 flex-row"
	}, Array.from({
		length: ITEMS_COUNT
	}).map((_, index) => CarouselItem({
		class: "basis-1/5 cursor-pointer pl-2 sm:basis-1/6",
		onclick: () => onThumbClick(index)
	}, el("div", {
		class: () => cn("relative aspect-square overflow-hidden rounded-lg border-2 transition-all", index === s.selectedIndex ? "border-primary opacity-100" : "border-transparent opacity-40 hover:opacity-70")
	}, el("img", {
		src: `https://picsum.photos/400/400?grayscale&random=${index + 20}`,
		alt: `Thumb ${index + 1}`,
		width: 400,
		height: 400,
		class: "h-full w-full object-cover"
	}))))));

	if(mainApi) {
		mainApi.on("select", onSelect);
		mainApi.on("reInit", onSelect);
		onSelect();
	}

	return el("div", {
		class: "flex w-full max-w-md flex-col gap-3 p-4"
	}, main, thumbs);
}
