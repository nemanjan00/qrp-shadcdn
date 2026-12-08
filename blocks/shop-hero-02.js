/**
 * @block shop-hero-02
 * @title Sale banner carousel
 * @description A rotating promotional banner with three slides, previous/next controls and slide indicators.
 * @categories shop-hero, ecommerce, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Button, Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@nemanjan00/qrp-shadcdn";

const SLIDES = [
	{ title: "Up to 40% off outerwear", text: "Ends Sunday at midnight.", cta: "Shop the sale", tint: "from-rose-500 to-orange-400" },
	{ title: "New: the travel edit", text: "Light layers that pack flat.", cta: "Explore", tint: "from-sky-500 to-indigo-500" },
	{ title: "Free repairs, for life", text: "Send it back, we'll fix it.", cta: "How it works", tint: "from-emerald-500 to-teal-500" }
];

export default function ShopHero02() {
	return el("section", { class: "mx-auto w-full max-w-6xl px-4 py-12 sm:px-16" },
		Carousel({ opts: { loop: true }, class: "w-full" },
			CarouselContent(SLIDES.map((slide) => CarouselItem(el("div", { class: `flex min-h-56 flex-col items-start justify-end gap-3 rounded-xl bg-gradient-to-br p-8 text-white md:min-h-72 ${slide.tint}` },
				el("h2", { class: "text-2xl font-semibold md:text-4xl" }, slide.title),
				el("p", { class: "text-white/85" }, slide.text),
				Button({ variant: "secondary" }, slide.cta))))),
			CarouselPrevious({ class: "hidden sm:inline-flex" }),
			CarouselNext({ class: "hidden sm:inline-flex" })));
}
