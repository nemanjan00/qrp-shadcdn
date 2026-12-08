// Ported from ReUI's c-carousel-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, carouselAutoplay } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Carousel({
		plugins: [carouselAutoplay({
			delay: 2000
		})],
		class: "w-full max-w-xs"
	}, CarouselContent(Array.from({
		length: 5
	}).map((_, index) => CarouselItem(el("div", {
		class: "p-1"
	}, Card({
		class: "relative aspect-square overflow-hidden border-0 p-0"
	}, el("img", {
		src: `https://picsum.photos/800/800?grayscale&random=${index + 25}`,
		alt: `Slide ${index + 1}`,
		width: 800,
		height: 800,
		class: "h-full w-full object-cover"
	})))))), CarouselPrevious(), CarouselNext());
}
