// Ported from ReUI's c-carousel-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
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

	// The main carousel drives the overlaid thumbnail strip.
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
		class: "bg-muted relative aspect-video w-full overflow-hidden"
	}, el("img", {
		src: `https://picsum.photos/1200/675?grayscale&random=${index + 60}`,
		alt: `Slide ${index + 1}`,
		width: 1200,
		height: 675,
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
		class: "basis-1/4 cursor-pointer pl-2 sm:basis-1/8",
		onclick: () => onThumbClick(index)
	}, el("div", {
		class: () => cn("relative aspect-square overflow-hidden rounded-md border-2 transition-all duration-300", index === s.selectedIndex ? "border-white opacity-100 ring-2 ring-black/20" : "border-white/40 opacity-50 hover:opacity-80")
	}, el("img", {
		src: `https://picsum.photos/200/200?grayscale&random=${index + 60}`,
		alt: `Thumb ${index + 1}`,
		width: 200,
		height: 200,
		class: "h-full w-full object-cover"
	}))))));

	if(mainApi) {
		mainApi.on("select", onSelect);
		mainApi.on("reInit", onSelect);
		onSelect();
	}

	return el("div", {
		class: "flex w-full max-w-2xl items-center justify-center p-4"
	}, el("div", {
		class: "group relative w-full overflow-hidden rounded-xl"
	}, main, el("div", {
		class: "absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent p-4 transition-opacity duration-300"
	}, el("div", {
		class: "relative mx-auto w-full max-w-md"
	}, thumbs))));
}
