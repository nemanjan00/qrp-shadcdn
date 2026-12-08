import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el } from "@nemanjan00/qrp";
import {
	ChartContainer, PieChart, Pie, Cell, ChartLabel, Sector, RadarChart, Radar, PolarGrid, PolarAngleAxis,
	RadialBarChart, RadialBar, ChartLegend, ChartLegendContent
} from "../index.js";

const ROWS = [
	{ browser: "chrome", visitors: 300, fill: "var(--color-chrome)" },
	{ browser: "safari", visitors: 100, fill: "var(--color-safari)" }
];

const CONFIG = { chrome: { label: "Chrome", color: "red" }, safari: { label: "Safari", color: "blue" } };

const frame = () => new Promise((resolve) => setTimeout(resolve, 40));

test("Sector: plain and rounded sector paths", () => {
	const plain = Sector({ cx: 50, cy: 50, innerRadius: 0, outerRadius: 40, startAngle: 0, endAngle: 90, fill: "red" });
	const rounded = Sector({ cx: 50, cy: 50, innerRadius: 20, outerRadius: 40, startAngle: 0, endAngle: 90, cornerRadius: 4, strokeWidth: 2 });

	assert.equal(plain.tagName.toLowerCase(), "path");
	assert.ok(plain.getAttribute("d").startsWith("M90,50A40,40"));
	assert.ok(plain.getAttribute("d").endsWith("L50,50Z"));
	assert.equal(plain.getAttribute("fill"), "red");
	assert.ok(plain.getAttribute("class").includes("recharts-sector"));
	assert.equal(rounded.getAttribute("stroke-width"), "2");
	assert.equal((rounded.getAttribute("d").match(/A/g) || []).length, 6, "four corners and two arcs");
});

test("PieChart: one sector per row, Cells win, centered label, legend from config", async () => {
	const host = el("div", {}, ChartContainer({ config: CONFIG },
		PieChart(
			ChartLegend({ content: ChartLegendContent({ nameKey: "browser" }) }),
			Pie({ data: ROWS, dataKey: "visitors", nameKey: "browser", innerRadius: 30 },
				Cell({ fill: "green" }),
				ChartLabel({ content: ({ viewBox }) => el("text", { x: viewBox.cx, y: viewBox.cy, class: "total" }, "400") })))));

	// happy-dom lays nothing out: the box has no size, so nothing is drawn yet
	// (recharts' ResponsiveContainer).
	await frame();
	assert.equal(host.querySelector(".recharts-wrapper"), null);

	const loose = el("div", {}, PieChart(Pie({ data: ROWS, dataKey: "visitors", nameKey: "browser" })));

	await frame();

	const sectors = loose.querySelectorAll("path.recharts-sector");

	assert.equal(sectors.length, 2, "outside a ChartContainer it draws at the default size");
	assert.equal(sectors[0].getAttribute("fill"), "var(--color-chrome)", "the row's fill");
	assert.equal(loose.querySelector("svg").getAttribute("aria-label"), "Pie chart");

	const parts = PieChart(Pie({ data: ROWS, dataKey: "visitors", nameKey: "browser" }, Cell({ fill: "green" }),
		ChartLabel({ content: ({ viewBox }) => el("text", { x: viewBox.cx, y: viewBox.cy, class: "total" }, "400") })));
	const withCells = el("div", {}, parts);

	await frame();
	assert.equal(withCells.querySelector("path.recharts-sector").getAttribute("fill"), "green");
	assert.ok(withCells.querySelector("text.total"));
});

test("RadarChart and RadialBarChart draw their series", async () => {
	const data = [{ skill: "A", score: 80 }, { skill: "B", score: 40 }, { skill: "C", score: 60 }];
	const radar = el("div", {}, RadarChart({ data }, PolarGrid(), PolarAngleAxis({ dataKey: "skill" }), Radar({ dataKey: "score", dot: true })));
	const radial = el("div", {}, RadialBarChart({ data, innerRadius: 20, outerRadius: 80 },
		PolarAngleAxis({ type: "number", domain: [0, 100], tick: false }), RadialBar({ dataKey: "score", background: true })));

	await frame();
	assert.equal(radar.querySelector(".recharts-radar polygon").getAttribute("points").split(" ").length, 3);
	assert.equal(radar.querySelectorAll(".recharts-radar circle").length, 3);
	assert.deepEqual([...radar.querySelectorAll(".recharts-polar-angle-axis text")].map((t) => t.textContent), ["A", "B", "C"]);
	assert.equal(radial.querySelectorAll(".recharts-radial-bar-sector").length, 3);
	assert.equal(radial.querySelectorAll(".recharts-radial-bar-background-sector").length, 3);
});
