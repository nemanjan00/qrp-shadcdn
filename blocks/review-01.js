/**
 * @block review-01
 * @title Rating summary with distribution
 * @description An overall star rating with a per-star distribution chart, followed by a list of recent reviews with verified badges.
 * @categories review, ecommerce, social-proof
 */
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Progress, Separator } from "@nemanjan00/qrp-shadcdn";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";

const DISTRIBUTION = [
	{ stars: 5, count: 412 },
	{ stars: 4, count: 128 },
	{ stars: 3, count: 34 },
	{ stars: 2, count: 11 },
	{ stars: 1, count: 9 }
];
const REVIEWS = [
	{ name: "Hana P.", initials: "HP", rating: 5, date: "2 days ago", text: "Set up in ten minutes and it has not needed attention since. Exactly what I wanted." },
	{ name: "Diego M.", initials: "DM", rating: 4, date: "1 week ago", text: "Solid and quiet. I'd love a darker accent option, but that's a small thing." }
];
const TOTAL = DISTRIBUTION.reduce((sum, row) => sum + row.count, 0);
const AVERAGE = DISTRIBUTION.reduce((sum, row) => sum + row.stars * row.count, 0) / TOTAL;

export default function Review01() {
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 md:grid-cols-[280px_1fr]" },
		el("div", { class: "flex flex-col gap-4" },
			el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Customer reviews"),
			el("div", { class: "flex items-center gap-3" },
				el("span", { class: "text-4xl font-semibold tabular-nums" }, AVERAGE.toFixed(1)),
				el("div", { class: "flex flex-col gap-1" },
					Rating({ value: AVERAGE, size: "sm" }),
					el("span", { class: "text-sm text-muted-foreground" }, `${TOTAL} reviews`))),
			el("ul", { class: "flex flex-col gap-2" }, DISTRIBUTION.map((row) => el("li", { class: "flex items-center gap-3 text-sm" },
				el("span", { class: "w-10 shrink-0 tabular-nums" }, `${row.stars} star`),
				Progress({ value: (row.count / TOTAL) * 100, class: "h-2", "aria-label": `${row.stars} star share` }),
				el("span", { class: "w-10 shrink-0 text-right text-muted-foreground tabular-nums" }, String(row.count))))),
			Button({ variant: "outline" }, "Write a review")),
		el("div", { class: "flex flex-col gap-6" }, REVIEWS.map((review, index) => el("div", { class: "flex flex-col gap-3" },
			index > 0 ? Separator() : null,
			el("div", { class: "flex items-center gap-3" },
				Avatar(AvatarFallback(review.initials)),
				el("div", { class: "flex flex-col" },
					el("span", { class: "flex items-center gap-2 font-medium" }, review.name, Badge({ variant: "secondary" }, "Verified")),
					el("span", { class: "text-xs text-muted-foreground" }, review.date))),
			Rating({ value: review.rating, size: "sm" }),
			el("p", { class: "text-sm leading-6" }, review.text)))));
}
