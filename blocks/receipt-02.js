/**
 * @block receipt-02
 * @title Order confirmation
 * @description A post-purchase confirmation with order number, a delivery timeline, shipping address and item summary.
 * @categories receipt, ecommerce, timeline
 */
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "@nemanjan00/qrp-shadcdn";
import { Timeline, TimelineContent, TimelineDate, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from "@nemanjan00/qrp-shadcdn/reui/timeline";

const EVENTS = [
	{ date: "Jan 15, 10:02", title: "Order placed", text: "We've received your order." },
	{ date: "Jan 15, 16:40", title: "Packed", text: "Your parcel is ready at our warehouse." },
	{ date: "Expected Jan 17", title: "Out for delivery", text: "A courier will bring it to your door." }
];

export default function Receipt02() {
	return el("section", { class: "mx-auto grid w-full max-w-4xl gap-6 px-4 py-12 md:grid-cols-[3fr_2fr]" },
		Card(
			CardHeader(CardDescription("Order #A-58213"), CardTitle({ class: "text-2xl" }, "Thanks, Priya — it's on the way")),
			CardContent(Timeline({ defaultValue: 2 }, EVENTS.map((event, index) => TimelineItem({ step: index + 1 },
				TimelineHeader(TimelineDate(event.date), TimelineTitle(event.title)),
				TimelineIndicator(),
				TimelineSeparator(),
				TimelineContent(event.text)))))),
		Card({ class: "h-fit" },
			CardHeader(CardTitle({ class: "text-base" }, "Shipping to")),
			CardContent({ class: "flex flex-col gap-4 text-sm" },
				el("address", { class: "not-italic text-muted-foreground" }, "Priya Raman", el("br"), "14 Elm Row", el("br"), "Edinburgh EH7 4AA"),
				Separator(),
				el("div", { class: "flex justify-between" }, el("span", {}, "2 items"), el("span", { class: "font-medium tabular-nums" }, "$136.00")),
				Button({ variant: "outline", class: "w-full" }, "Track parcel"))));
}
