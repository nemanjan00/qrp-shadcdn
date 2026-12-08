// Ported from ReUI's c-trace-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { Bug, ChevronRight, Globe, MousePointer2, Navigation } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const RESPONSE = `{
  "interval": "year",
  "plans": [
    {
      "id": "pro",
      "prices": {
        "month": { "priceId": "price_1Q8sZ7" },
        "year": { "priceId": "price_1Q8sZ9" }
      }
    },
    {
      "id": "team",
      "prices": {
        "month": { "priceId": "price_1Q8t02" }
      }
    }
  ]
}`;
const FRAME = `export function CheckoutButton({ plan }: Props) {
  const { interval } = useBilling()
  const price = plan.prices[interval]
  const priceId = price.priceId
  return <Button onClick={() => checkout(priceId)}>Upgrade</Button>
}`;
const FRAMEWORK_FRAMES = ["renderWithHooks", "updateFunctionComponent", "beginWork", "performUnitOfWork", "workLoopSync"];

// The failing request opens in a dialog: its JSON body is too long to expand
// between one-line events.
export default function Pattern() {
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine(TraceTitle("Breadcrumbs"), TraceDescription("4 events"))), TraceCollapsibleContent(Trace(TraceLine(TraceIcon(lucideIcon("navigation", Navigation, {})), TraceTitle("Navigated from / to /pricing"), TraceDescription("14:31:02.118")), Dialog(DialogTrigger(el("button", {
		// Base UI's DialogTrigger renders its own button around the line.
		type: "button",
		"data-slot": "dialog-trigger"
	}, TraceLine(TraceIcon(lucideIcon("globe", Globe, {})), TraceTitle("GET /api/plans?interval=year, 200"), TraceDescription("14:31:05.611"), TraceIcon(lucideIcon("chevron-right", ChevronRight, {}))))), DialogContent({
		class: "sm:max-w-md"
	}, DialogHeader(DialogTitle("GET /api/plans?interval=year"), DialogDescription("200 in 209 ms. The team plan has no yearly price.")), CodeBlock({
		code: RESPONSE,
		language: "json",
		highlightedLines: [13, 14, 15],
		label: "Response body"
	}))), TraceLine(TraceIcon(lucideIcon("mouse-pointer-2", MousePointer2, {})), TraceTitle("Clicked Upgrade on Team"), TraceDescription("14:31:09.023")), TraceLine({
		status: "error"
	}, TraceIcon(lucideIcon("bug", Bug, {})), TraceTitle("Threw TypeError in CheckoutButton"), TraceDescription("14:31:09.024"))))), TraceCollapsible(TraceCollapsibleTrigger(TraceLine(TraceTitle("Stack trace"), TraceDescription("1 in app, 5 framework"))), TraceCollapsibleContent(Trace(TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine({
		status: "error"
	}, TraceTitle(el("code", {
		class: "text-xs"
	}, "CheckoutButton")), TraceDescription(el("code", {
		class: "text-xs"
	}, "checkout-button.tsx:14:25")))), TraceCollapsibleContent(CodeBlock({
		code: FRAME,
		language: "tsx",
		showLineNumbers: true,
		startLine: 11,
		lineLevels: {
			error: [4]
		},
		label: "checkout-button.tsx around line 14"
	}))), TraceCollapsible(TraceCollapsibleTrigger(TraceLine(TraceTitle(FRAMEWORK_FRAMES.length, " frames in react-dom"))), TraceCollapsibleContent(Trace(FRAMEWORK_FRAMES.map(frame => TraceLine(TraceTitle(el("code", {
		class: "text-xs"
	}, frame))))))))))));
}
