/**
 * @block solution-digital-twin-02
 * @title Machine telemetry panel
 * @description A machine's live telemetry: RPM, load and vibration gauges as progress rings, a streaming sparkline and a maintenance countdown.
 * @categories solution-digital-twin, iot, manufacturing
 */
import { el, state, onDispose } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartSparkline } from "@nemanjan00/qrp-shadcdn";

const TICK_MS = 1000;
const POINTS = 30;
const RADIUS = 30;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const ring = (label, value, max, unit) => el("div", { class: "flex flex-col items-center gap-1" },
	el("svg", { viewBox: "0 0 80 80", class: "size-24 -rotate-90", role: "img", "aria-label": () => `${label}: ${Math.round(value())} ${unit}` },
		el("circle", { cx: "40", cy: "40", r: String(RADIUS), fill: "none", stroke: "var(--muted)", "stroke-width": "8" }),
		el("circle", { cx: "40", cy: "40", r: String(RADIUS), fill: "none", stroke: "var(--chart-2)", "stroke-width": "8", "stroke-linecap": "round", "stroke-dasharray": () => `${(CIRCUMFERENCE * value()) / max} ${CIRCUMFERENCE}` })),
	el("span", { class: "text-lg font-semibold tabular-nums" }, () => `${Math.round(value())} ${unit}`),
	el("span", { class: "text-xs text-muted-foreground" }, label));

export default function SolutionDigitalTwin02() {
	const s = state({ tick: 0, history: Array.from({ length: POINTS }, (_, index) => ({ value: 50 + Math.sin(index / 3) * 10 })) });
	const timer = setInterval(() => {
		s.tick += 1;
		s.history = s.history.slice(1).concat([{ value: 50 + Math.sin((POINTS + s.tick) / 3) * 10 + (s.tick % 5) }]);
	}, TICK_MS);
	onDispose(() => clearInterval(timer));
	const rpm = () => 1400 + s.history[POINTS - 1].value * 4;
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		Card(
			CardHeader({ class: "flex flex-row items-start justify-between gap-4" },
				el("div", { class: "flex flex-col gap-1.5" }, CardTitle("CNC mill #4"), CardDescription("Line 2 · streaming every second")),
				Badge({ variant: "secondary", class: "gap-1.5" }, el("span", { class: "size-1.5 animate-pulse rounded-full bg-emerald-500" }), "Running")),
			CardContent({ class: "flex flex-col gap-6" },
				el("div", { class: "grid grid-cols-3 gap-2" },
					ring("Spindle", rpm, 2400, "rpm"),
					ring("Load", () => s.history[POINTS - 1].value, 100, "%"),
					ring("Vibration", () => s.history[POINTS - 1].value / 20, 5, "mm/s")),
				el("div", { class: "flex flex-col gap-2" },
					el("span", { class: "text-sm text-muted-foreground" }, "Load, last 30 s"),
					ChartSparkline({ data: () => s.history, dataKey: "value", kind: "area", width: 600, height: 60, class: "h-16 w-full", color: "var(--chart-2)" })),
				el("p", { class: "text-sm" }, "Next maintenance in ", el("strong", {}, "41 operating hours"), "."))));
}
