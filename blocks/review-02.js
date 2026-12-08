/**
 * @block review-02
 * @title Write-a-review form
 * @description A review composer with an interactive star rating, title, body with a character counter and a recommend toggle; shows the submitted review.
 * @categories review, form, ecommerce
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldLabel, Input, Label, Switch, Textarea } from "@nemanjan00/qrp-shadcdn";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";

const MAX_BODY = 400;

export default function Review02() {
	const s = state({ rating: 0, title: "", body: "", recommend: true, posted: false });
	const ready = () => s.rating > 0 && s.title.trim() && s.body.trim();
	return el("section", { class: "mx-auto w-full max-w-xl px-4 py-16" },
		Card(
			CardHeader(CardTitle("Review your purchase"), CardDescription("Your review helps other buyers decide.")),
			when(() => s.posted,
				() => CardContent({ class: "flex flex-col gap-2" },
					Rating({ value: s.rating }),
					el("p", { class: "font-medium" }, s.title),
					el("p", { class: "text-sm text-muted-foreground" }, s.body),
					el("p", { class: "text-sm" }, s.recommend ? "Recommends this product" : "Does not recommend this product")),
				() => [
					CardContent({ class: "flex flex-col gap-5" },
						el("div", { class: "flex flex-col gap-2" }, Label("Overall rating"), Rating({ value: [s, "rating"], editable: true })),
						Field(FieldLabel({ for: "review-02-title" }, "Title"), Input({ id: "review-02-title", placeholder: "Sum it up in a line", bind: [s, "title"] })),
						Field(
							FieldLabel({ for: "review-02-body" }, "Review"),
							Textarea({ id: "review-02-body", rows: 5, maxlength: MAX_BODY, bind: [s, "body"] }),
							el("p", { class: "text-right text-xs text-muted-foreground tabular-nums" }, () => `${s.body.length}/${MAX_BODY}`)),
						el("div", { class: "flex items-center justify-between" },
							Label({ for: "review-02-recommend" }, "I'd recommend this"),
							Switch({ id: "review-02-recommend", checked: [s, "recommend"] }))),
					CardFooter(Button({ class: "w-full", disabled: () => !ready(), onclick: () => {
						s.posted = true;
					} }, "Post review"))
				])));
}
