// Ported from ReUI's c-rating-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, Label, Textarea } from "@nemanjan00/qrp-shadcdn";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
export default function Pattern() {
	const s = state({
		rating: 0,
		review: ""
	});
	return Card({
		class: "mx-auto w-full max-w-xs"
	}, CardContent({
		class: "space-y-5"
	}, el("div", {
		class: "flex flex-col items-center gap-3"
	}, el("h3", {
		class: "text-sm font-semibold"
	}, "Write a Review"), Rating({
		value: () => s.rating,
		onValueChange: value => {
			s.rating = value;
		},
		editable: true
	}), when(() => s.rating > 0, () => el("p", {
		class: "text-muted-foreground text-xs"
	}, () => s.rating <= 2 ? "We're sorry to hear that" : s.rating <= 3 ? "Thanks for your feedback" : "Glad you enjoyed it!"))), el("div", {
		class: "space-y-2"
	}, Label({
		for: "review-text",
		class: "text-sm"
	}, "Your review"), Textarea({
		id: "review-text",
		value: () => s.review,
		oninput: e => {
			s.review = e.target.value;
		},
		placeholder: "Tell us what you think...",
		rows: 3
	})), Button({
		disabled: () => s.rating === 0,
		size: "sm",
		class: "w-full"
	}, "Submit Review")));
}
