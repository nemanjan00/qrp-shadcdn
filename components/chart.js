/**
 * components/chart.js — Chart: shadcn's chart kit without recharts.
 *
 * Same composition as shadcn (recharts-style parts, a config that names and
 * colors each series, the shadcn tooltip and legend):
 *
 *   const config = { desktop: { label: "Desktop", color: "var(--chart-1)" },
 *                    mobile: { label: "Mobile", theme: { light: "#2563eb", dark: "#60a5fa" } } };
 *
 *   ChartContainer({ config, class: "min-h-[200px] w-full" },
 *     BarChart({ data: () => store.rows, accessibilityLayer: true },
 *       CartesianGrid({ vertical: false }),
 *       XAxis({ dataKey: "month", tickLine: false, axisLine: false, tickFormatter: (v) => v.slice(0, 3) }),
 *       ChartTooltip({ content: ChartTooltipContent({ indicator: "dashed" }) }),
 *       ChartLegend({ content: ChartLegendContent() }),
 *       Bar({ dataKey: "desktop", fill: "var(--color-desktop)", radius: 4 }),
 *       Bar({ dataKey: "mobile", fill: "var(--color-mobile)", radius: 4 })))
 *
 * Charts: BarChart, LineChart, AreaChart. Series: Bar, Line, Area (`stackId`
 * stacks; Line/Area `type`: linear | natural | monotone | step). Parts:
 * XAxis, YAxis, CartesianGrid, ChartTooltip(+Content), ChartLegend(+Content).
 * `data` may be an array or a thunk — the chart is live. ChartSparkline wraps
 * qrp's `spark` for KPI cards.
 *
 * Built on qrp: `spark` draws every line/area series (one responsive spark per
 * series on a shared y domain, `stack` baselines, `curve` types), `project()`
 * gives the bar/dot/tooltip geometry from the same options, `scale.nice` the
 * y ticks, `derive` + keyed `list()` the bars and dots (a data change moves
 * marks, it doesn't rebuild the SVG), `timeseries.downsample` (LTTB) thins
 * lines denser than the pixels, `format.num` the default labels.
 * https://ui.shadcn.com/docs/components/chart
 */

import { el, state, derive, list, when, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { linear, ticks, nice } from "@nemanjan00/qrp/scale";
import { spark, project } from "@nemanjan00/qrp/spark";
import { downsample } from "@nemanjan00/qrp/timeseries";
import { num } from "@nemanjan00/qrp/format";
import { parseArgs, pick, cn, uid, read } from "../utils/index.js";

const THEMES = { light: "", dark: ".dark" };
const INITIAL = { width: 320, height: 200 };
const MARGIN = { top: 5, right: 5, bottom: 5, left: 5 };
const X_AXIS_HEIGHT = 30;
const Y_AXIS_WIDTH = 60;
const TICK_SIZE = 6;
const CHAR_WIDTH = 6.5;
// Fraction of each category band left empty around its bars (spark's `gap`).
const CATEGORY_GAP = 0.2;
// px between grouped bars (recharts' barGap); spark packs group slots edge to edge.
const BAR_GAP = 4;
const TOOLTIP_OFFSET = 10;
// Line/area sparks draw in this viewBox and stretch to the plot box
// (`responsive`: strokes keep their width), so a resize never rebuilds them.
const NOMINAL = 1000;

// --- descriptors -----------------------------------------------------------
// Chart parts are plain descriptions read by the chart, like recharts children.
// A dedicated prototype keeps parseArgs from mistaking them for props.

const DESCRIPTOR = Object.freeze({});

const describe = (kind) => (props = {}) => Object.assign(Object.create(DESCRIPTOR), { kind, props });

const isDescriptor = (value) => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === DESCRIPTOR;

// A series keeps its children: recharts' `<Bar><LabelList/></Bar>`.
const describeSeries = (kind) => (props = {}, ...children) => Object.assign(Object.create(DESCRIPTOR), { kind, props, children: children.flat(Infinity) });

export const Bar = describeSeries("bar");
export const Line = describeSeries("line");
export const Area = describeSeries("area");
/**
 * recharts' LabelList, as a child of a Bar, Line or Area: a text label per
 * point. `LabelList({ dataKey, position, offset, formatter, class, fontSize, fill })`;
 * `position`: "top" (default), "bottom", "inside", "insideLeft",
 * "insideRight", "left", "right", "center".
 */
export const LabelList = describe("labellist");
export const XAxis = describe("xaxis");
export const YAxis = describe("yaxis");
export const CartesianGrid = describe("grid");
export const ChartTooltip = describe("tooltip");
export const ChartLegend = describe("legend");

/**
 * Tooltip body options (shadcn's ChartTooltipContent props).
 *
 * @param {object} [props]
 * @param {("dot"|"line"|"dashed")} [props.indicator] default "dot"
 * @param {boolean} [props.hideLabel]
 * @param {boolean} [props.hideIndicator]
 * @param {string} [props.nameKey] payload field naming each row's config key
 * @param {string} [props.labelKey] config key for the label
 * @param {Function} [props.labelFormatter] (label, payload) => Renderable
 * @param {Function} [props.formatter] (value, name, item, index, payload) => Renderable
 * @param {string} [props.color] override every indicator color
 * @param {string} [props.class]
 */
export const ChartTooltipContent = describe("tooltip-content");

/**
 * Legend body options (shadcn's ChartLegendContent props).
 *
 * @param {object} [props]
 * @param {boolean} [props.hideIcon]
 * @param {string} [props.nameKey]
 * @param {string} [props.class]
 */
export const ChartLegendContent = describe("legend-content");

// --- config ----------------------------------------------------------------

const configs = new WeakMap();
const refreshers = new WeakMap();
// A polar chart's marker → `attach(box)`, called by its ChartContainer.
const polarMounts = new WeakMap();

const configOf = (node) => {
	const container = node ? node.closest("[data-slot=chart]") : null;

	return (container && configs.get(container)) || {};
};

/** `--color-<key>` declarations per theme, as shadcn's ChartStyle emits. */
export const ChartStyle = ({ id, config }) => {
	const entries = Object.entries(config || {}).filter(([, item]) => item.theme || item.color);

	if(entries.length === 0) {
		return null;
	}

	const css = Object.entries(THEMES).map(([theme, prefix]) => {
		const lines = entries
			.map(([key, item]) => {
				const color = (item.theme && item.theme[theme]) || item.color;

				return color ? `  --color-${key}: ${color};` : null;
			})
			.filter(Boolean)
			.join("\n");

		return `${prefix} [data-chart=${id}] {\n${lines}\n}`;
	}).join("\n");

	return el("style", {}, css);
};

/**
 * `ChartContainer({ config, id }, chart)` — sizes the chart (aspect-video by
 * default) and publishes the config's colors as `--color-<key>`.
 *
 * @param {object} props
 * @param {object} props.config `{ key: { label, icon?, color? | theme?: { light, dark } } }`
 * @param {string} [props.id]
 * @returns {HTMLElement}
 */
export const ChartContainer = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["config", "id", "class"]);
	const chartId = `chart-${own.id || uid("c").replace(/[^a-z0-9-]/gi, "")}`;

	// recharts' ResponsiveContainer DOM: a full-size box, then a zero-size
	// overflow-visible box holding the chart wrapper.
	const box = el("div", { style: { width: "100%", height: "100%", overflow: "visible" } }, ...children);
	const container = el("div", Object.assign({ "data-slot": "chart", "data-chart": chartId }, rest, {
		class: cn("flex aspect-video min-w-0 justify-center text-xs", own.class)
	}), ChartStyle({ id: chartId, config: own.config }), el("div", {
		class: "recharts-responsive-container",
		style: { width: "100%", height: "100%", minWidth: "0" }
	}, box));

	configs.set(container, own.config || {});

	// Polar charts size themselves from this box, as recharts' charts do.
	children.flat(Infinity).forEach((child) => {
		const attach = child && typeof child === "object" ? polarMounts.get(child) : null;

		if(attach) {
			attach(box);
		}
	});

	// Charts are built before their container: let them re-read the config.
	[...container.querySelectorAll(".recharts-wrapper")].forEach((root) => {
		const refresh = refreshers.get(root);

		if(refresh) {
			refresh();
		}
	});

	return container;
};

// --- geometry ---------------------------------------------------------------

/** The y axis: a forced domain, or the data's range (always incl. 0) rounded out by scale.nice. */
const yAxisFor = (values, axis) => {
	const count = (axis && axis.tickCount) || 5;

	if(axis && axis.domain) {
		return { domain: axis.domain, ticks: ticks(axis.domain, count) };
	}

	const low = Math.min(0, ...values);
	const high = Math.max(0, ...values);
	const range = nice([low, high > low ? high : low + 1], count);

	return { domain: range.domain, ticks: range.ticks };
};

/** Bar outline with per-corner radii `[tl, tr, br, bl]`. */
const barPath = (x, y, w, h, radius) => {
	if(w <= 0 || h <= 0) {
		return "";
	}

	const r = (Array.isArray(radius) ? radius : [radius, radius, radius, radius])
		.map((value) => Math.max(0, Math.min(value || 0, w / 2, h / 2)));

	return [
		`M${x + r[0]},${y}`,
		`H${x + w - r[1]}`, r[1] ? `A${r[1]},${r[1]} 0 0 1 ${x + w},${y + r[1]}` : "",
		`V${y + h - r[2]}`, r[2] ? `A${r[2]},${r[2]} 0 0 1 ${x + w - r[2]},${y + h}` : "",
		`H${x + r[3]}`, r[3] ? `A${r[3]},${r[3]} 0 0 1 ${x},${y + h - r[3]}` : "",
		`V${y + r[0]}`, r[0] ? `A${r[0]},${r[0]} 0 0 1 ${x + r[0]},${y}` : "",
		"Z"
	].join("");
};

const seriesColor = (series) => series.props.color || series.props.fill || series.props.stroke || `var(--color-${series.props.dataKey})`;

const valueOf = (row, key) => {
	const value = Number(row && row[key]);

	return Number.isFinite(value) ? value : 0;
};

/**
 * Everything the marks bind to, recomputed (via derive) when data or size
 * change: plot box, the shared y axis, and per-series geometry from qrp spark's
 * `project()` — the same points the line/area sparks draw, so dots, the cursor
 * and the tooltip line up with the paths.
 */
const computeLayout = (kind, rows, size, parts, margin, options = {}) => {
	if(options.vertical) {
		return computeVerticalLayout(rows, size, parts, margin, options);
	}

	const x = parts.xaxis ? parts.xaxis.props : null;
	const y = parts.yaxis ? parts.yaxis.props : null;
	const showX = Boolean(x) && !x.hide;
	const showY = Boolean(y) && !y.hide;
	const plot = {
		left: margin.left + (showY ? (y.width || Y_AXIS_WIDTH) : 0),
		right: size.width - margin.right,
		top: margin.top,
		bottom: size.height - margin.bottom - (showX ? (x.height || X_AXIS_HEIGHT) : 0)
	};
	const n = rows.length;
	const width = Math.max(0, plot.right - plot.left);
	const height = Math.max(0, plot.bottom - plot.top);

	// Stack offsets: series sharing a stackId sit on top of each other.
	const stackTops = {};
	const stacked = parts.series.map((series) => {
		const id = series.props.stackId;
		const bases = rows.map((row, i) => (id === undefined ? 0 : (stackTops[`${id}:${i}`] || 0)));
		const tops = rows.map((row, i) => bases[i] + valueOf(row, series.props.dataKey));

		if(id !== undefined) {
			tops.forEach((top, i) => { stackTops[`${id}:${i}`] = top; });
		}

		return { series, bases, tops };
	});

	const axisY = yAxisFor(stacked.flatMap((s) => s.tops.concat(s.bases)), y);
	const toY = linear(axisY.domain, [plot.bottom, plot.top]);
	const band = n > 0 ? width / n : width;
	const fraction = gapFraction(options.categoryGap, band);
	const categoryGap = fraction === undefined ? CATEGORY_GAP : fraction;
	// A composed chart lays out by bands when it has bars, like a bar chart.
	const isBand = kind === "bar" || (kind === "composed" && parts.series.some((series) => series.kind === "bar"));
	// Lines and areas in a band layout run through the band centers.
	const xDomain = isBand ? [-0.5, Math.max(0, n - 1) + 0.5] : [0, Math.max(0, n - 1)];
	const center = (i) => (isBand ? plot.left + band * (i + 0.5) : plot.left + (n > 1 ? (width * i) / (n - 1) : width / 2));

	// Bar slots: each unstacked bar gets one, each stack shares one (spark `group`).
	const slotKeys = [...new Set(parts.series
		.map((series, i) => (series.kind !== "bar" ? null : series.props.stackId === undefined ? `#${i}` : `s:${series.props.stackId}`))
		.filter(Boolean))];

	const geometry = stacked.map((s, seriesIndex) => {
		const stackId = s.series.props.stackId;
		const shared = {
			y: (row) => valueOf(row, s.series.props.dataKey),
			stack: stackId === undefined ? undefined : s.bases,
			base: 0,
			yDomain: axisY.domain,
			width,
			height,
			padding: 0
		};

		if(isBand && s.series.kind === "bar") {
			const slot = slotKeys.indexOf(stackId === undefined ? `#${seriesIndex}` : `s:${stackId}`);
			const maxBar = s.series.props.maxBarSize;
			const slots = slotKeys.length;
			const bars = project(rows, Object.assign({ kind: "bar", group: [slot, slots], gap: categoryGap }, shared)).map((p) => {
				// Re-split spark's slot row with recharts' gap between the bars.
				const groupLeft = p.left - slot * p.width;
				const slotWidth = Math.max(1, (p.width * slots - BAR_GAP * (slots - 1)) / slots);
				const barWidth = maxBar ? Math.min(maxBar, slotWidth) : slotWidth;

				return {
					x: plot.left + groupLeft + slot * (slotWidth + BAR_GAP) + (slotWidth - barWidth) / 2,
					y: plot.top + Math.min(p.y, p.y0),
					width: barWidth,
					height: Math.abs(p.y0 - p.y)
				};
			});

			return { series: s.series, bases: s.bases, bars, points: bars.map((bar) => [bar.x + bar.width / 2, bar.y]) };
		}

		const points = project(rows, Object.assign({ kind: s.series.kind === "area" ? "area" : "line", xDomain }, shared))
			.map((p) => [plot.left + p.x, plot.top + p.y]);

		return { series: s.series, bases: s.bases, points, bars: [] };
	});

	return { plot, band, center, toY, yDomain: axisY.domain, yTicks: axisY.ticks, geometry, n, isBand, xDomain };
};

/** recharts' `barCategoryGap` ("30%" or px) as a fraction of the band. */
const gapFraction = (value, band) => {
	if(value === undefined || value === null) {
		return undefined;
	}

	const text = String(value);

	return text.endsWith("%") ? Number.parseFloat(text) / 100 : (band > 0 ? Number(value) / band : 0);
};

/**
 * `layout: "vertical"` bar charts: categories run down the y axis (bands),
 * values along x, bars grow rightwards. Same shape as computeLayout's result,
 * with `vertical: true` and `toX` for the value axis.
 */
const computeVerticalLayout = (rows, size, parts, margin, options) => {
	const x = parts.xaxis ? parts.xaxis.props : null;
	const y = parts.yaxis ? parts.yaxis.props : null;
	const showX = Boolean(x) && !x.hide;
	const showY = Boolean(y) && !y.hide;
	const plot = {
		left: margin.left + (showY ? (y.width || Y_AXIS_WIDTH) : 0),
		right: size.width - margin.right,
		top: margin.top,
		bottom: size.height - margin.bottom - (showX ? (x.height || X_AXIS_HEIGHT) : 0)
	};
	const n = rows.length;
	const height = Math.max(0, plot.bottom - plot.top);
	const band = n > 0 ? height / n : height;
	const center = (i) => plot.top + band * (i + 0.5);
	const stackTops = {};
	const stacked = parts.series.map((series) => {
		const id = series.props.stackId;
		const bases = rows.map((row, i) => (id === undefined ? 0 : (stackTops[`${id}:${i}`] || 0)));
		const tops = rows.map((row, i) => bases[i] + valueOf(row, series.props.dataKey));

		if(id !== undefined) {
			tops.forEach((top, i) => { stackTops[`${id}:${i}`] = top; });
		}

		return { series, bases, tops };
	});
	const axis = yAxisFor(stacked.flatMap((entry) => entry.tops.concat(entry.bases)), x);
	const toX = linear(axis.domain, [plot.left, plot.right]);
	const slotKeys = [...new Set(parts.series.map((series, i) => (series.props.stackId === undefined ? `#${i}` : `s:${series.props.stackId}`)))];
	const gap = gapFraction(options.categoryGap, band);
	const inner = band * (1 - (gap === undefined ? CATEGORY_GAP : gap));
	const slotSize = Math.max(1, (inner - BAR_GAP * (slotKeys.length - 1)) / Math.max(1, slotKeys.length));

	const geometry = stacked.map((entry, seriesIndex) => {
		const stackId = entry.series.props.stackId;
		const slot = slotKeys.indexOf(stackId === undefined ? `#${seriesIndex}` : `s:${stackId}`);
		const maxBar = entry.series.props.maxBarSize;
		const thickness = maxBar ? Math.min(maxBar, slotSize) : slotSize;
		const bars = rows.map((row, i) => {
			const from = toX(entry.bases[i]);
			const to = toX(entry.tops[i]);

			return {
				x: Math.min(from, to),
				y: plot.top + band * i + (band - inner) / 2 + slot * (slotSize + BAR_GAP) + (slotSize - thickness) / 2,
				width: Math.abs(to - from),
				height: thickness
			};
		});

		return { series: entry.series, bases: entry.bases, bars, points: bars.map((bar) => [bar.x + bar.width, bar.y + bar.height / 2]) };
	});

	return { plot, band, center, toY: toX, toX, yDomain: axis.domain, yTicks: axis.ticks, geometry, n, isBand: true, vertical: true, xDomain: [0, Math.max(0, n - 1)] };
};

/** Category labels that fit: skip one that would collide with the previous. */
const visibleTicks = (rows, axis, center) => {
	const gap = axis.minTickGap === undefined ? 5 : axis.minTickGap;
	const format = axis.tickFormatter || ((value) => (typeof value === "number" ? num(value) : String(value === undefined ? "" : value)));

	return rows.reduce((acc, row, i) => {
		const label = String(format(row[axis.dataKey], i));
		const half = (label.length * CHAR_WIDTH) / 2;
		const left = center(i) - half;

		if(acc.right !== null && left < acc.right + gap) {
			return acc;
		}

		return { right: center(i) + half, shown: acc.shown.concat([{ i, label }]) };
	}, { right: null, shown: [] }).shown;
};

// --- tooltip & legend bodies ------------------------------------------------

const itemConfig = (config, item, key) => {
	const fromPayload = item.payload && typeof item.payload[key] === "string" ? item.payload[key] : null;

	return config[fromPayload || key] || config[item.dataKey] || config[item.name];
};

const tooltipBody = (options, label, payload, config) => {
	const indicator = options.indicator || "dot";
	const nestLabel = payload.length === 1 && indicator !== "dot";
	const labelNode = () => {
		if(options.hideLabel || payload.length === 0) {
			return null;
		}

		const first = payload[0];
		const key = options.labelKey || first.dataKey || first.name || "value";
		const conf = itemConfig(config, first, key);
		const value = !options.labelKey && typeof label === "string" ? (config[label] && config[label].label) || label : conf && conf.label;

		if(options.labelFormatter) {
			return el("div", { class: "font-medium" }, options.labelFormatter(value, payload));
		}

		return value ? el("div", { class: "font-medium" }, value) : null;
	};

	const rows = payload.map((item, index) => {
		const key = options.nameKey || item.name || item.dataKey || "value";
		const conf = itemConfig(config, item, key);
		const color = options.color || item.color;

		if(options.formatter && item.value !== undefined) {
			return el("div", { class: cn("flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground", indicator === "dot" && "items-center") },
				options.formatter(item.value, item.name, item, index, item.payload));
		}

		const marker = conf && conf.icon ? conf.icon() : (options.hideIndicator ? null : el("div", {
			class: cn("shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)", {
				"h-2.5 w-2.5": indicator === "dot",
				"w-1": indicator === "line",
				"w-0 border-[1.5px] border-dashed bg-transparent": indicator === "dashed",
				"my-0.5": nestLabel && indicator === "dashed"
			}),
			style: `--color-bg: ${color}; --color-border: ${color}`
		}));

		return el("div", { class: cn("flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground", indicator === "dot" && "items-center") },
			marker,
			el("div", { class: cn("flex flex-1 justify-between leading-none", nestLabel ? "items-end" : "items-center") },
				el("div", { class: "grid gap-1.5" }, nestLabel ? labelNode() : null,
					el("span", { class: "text-muted-foreground" }, (conf && conf.label) || item.name)),
				item.value !== undefined ? el("span", { class: "font-mono font-medium text-foreground tabular-nums" }, num(item.value)) : null));
	});

	// shadcn's tooltip and legend bodies carry no data-slot; a role marker
	// still lets code find them.
	return el("div", {
		"data-qs-role": "chart-tooltip-content",
		class: cn("grid min-w-[8rem] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl", options.class)
	}, nestLabel ? null : labelNode(), el("div", { class: "grid gap-1.5" }, ...rows));
};

// recharts clones the legend content with the Legend's own props, so a
// `ChartLegend({ class })` styles ChartLegendContent (its class wins).
const legendOptions = (legend) => {
	const options = legend.content && isDescriptor(legend.content) ? legend.content.props : {};

	return legend.class ? Object.assign({}, options, { class: legend.class }) : options;
};

// recharts 3's Legend sorts its items by `value` (the series name) unless
// given another itemSorter.
const sortLegend = (payload) => payload.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));

const legendBody = (options, payload, config, verticalAlign) => el("div", {
	"data-qs-role": "chart-legend-content",
	class: cn("flex items-center justify-center gap-4", verticalAlign === "top" ? "pb-3" : "pt-3", options.class)
}, ...payload.map((item) => {
	const conf = itemConfig(config, item, options.nameKey || item.dataKey || "value");

	return el("div", { class: "flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground" },
		conf && conf.icon && !options.hideIcon ? conf.icon() : el("div", { class: "h-2 w-2 shrink-0 rounded-[2px]", style: { backgroundColor: item.color } }),
		(conf && conf.label) || item.dataKey);
}));

// --- the chart ---------------------------------------------------------------

const collect = (children) => children.reduce((acc, child) => {
	// Raw SVG children (a <defs> with gradients or patterns) go into the surface.
	if(child instanceof Element) {
		acc.raw.push(child);

		return acc;
	}

	if(!isDescriptor(child)) {
		return acc;
	}

	if(["bar", "line", "area"].includes(child.kind)) {
		acc.series.push(child);
	} else {
		acc[child.kind] = child;
	}

	return acc;
}, { series: [], raw: [] });

/** The rows a line/area spark draws, LTTB-downsampled when denser than one per 2px. */
const isMissing = (row, key) => !row || row[key] === null || row[key] === undefined;

const thinned = (rows, key, width, stacked) => {
	// A missing value is skipped and its neighbours joined (recharts' connectNulls).
	const points = rows.map((row, i) => ({ x: i, y: valueOf(row, key), missing: !stacked && isMissing(row, key) }))
		.filter((point) => !point.missing)
		.map((point) => ({ x: point.x, y: point.y }));
	const budget = Math.max(3, Math.floor(width / 2));

	if(stacked || points.length <= budget) {
		return points;
	}

	return downsample(points, budget);
};

const dotProps = (spec, color) => Object.assign({ r: 3, fill: "var(--background)", stroke: color, "stroke-width": 2 }, typeof spec === "object" ? spec : {});

/**
 * A line/area series drawn by qrp's spark: a responsive spark per series
 * stretched over the plot box, sharing the chart's y domain and the stack
 * baseline. Its paths update in place when the data changes.
 */
const sparkSeries = (layout, rows, kind, entry, index) => {
	const series = entry.props;
	const color = seriesColor(entry);
	const stacked = series.stackId !== undefined;
	const plot = () => layout.value.plot;
	const node = spark(() => thinned(rows(), series.dataKey, plot().right - plot().left, stacked), {
		kind,
		x: "x",
		y: "y",
		xDomain: () => layout.value.xDomain,
		yDomain: () => layout.value.yDomain,
		base: 0,
		stack: stacked ? (d) => layout.value.geometry[index].bases[d.x] || 0 : undefined,
		curve: series.type || "linear",
		responsive: true,
		width: NOMINAL,
		height: NOMINAL,
		padding: 0,
		stroke: series.stroke || color,
		fill: kind === "area" ? series.fill || color : "none",
		strokeWidth: series.strokeWidth || (kind === "area" ? 1 : 2)
	});

	// Place the spark on the plot box; let a stroke on the edge overflow it.
	effect(() => {
		const box = plot();

		node.setAttribute("x", String(box.left));
		node.setAttribute("y", String(box.top));
		node.setAttribute("width", String(Math.max(0, box.right - box.left)));
		node.setAttribute("height", String(Math.max(0, box.bottom - box.top)));
	});
	node.setAttribute("overflow", "visible");

	// spark's own mark styling, adjusted to recharts' (styles beat attributes).
	const paths = [...node.querySelectorAll("path")];
	const line = paths[paths.length - 1];

	if(kind === "area") {
		paths[0].style.fillOpacity = String(series.fillOpacity === undefined ? 0.6 : series.fillOpacity);
	}

	if(series.strokeDasharray) {
		line.style.strokeDasharray = String(series.strokeDasharray);
	}

	return node;
};

const LABEL_OFFSET = 5;

/**
 * Where a label sits for one mark (a bar's box, or a point), as recharts'
 * LabelList places it: [x, y, text-anchor].
 */
const labelPlace = (box, position, offset) => {
	const top = Math.min(box.y, box.y + box.height);
	const bottom = Math.max(box.y, box.y + box.height);
	const middle = (top + bottom) / 2;
	const center = box.x + box.width / 2;
	const places = {
		top: [center, top - offset, "middle"],
		bottom: [center, bottom + offset, "middle"],
		left: [box.x - offset, middle, "end"],
		right: [box.x + box.width + offset, middle, "start"],
		inside: [center, middle, "middle"],
		center: [center, middle, "middle"],
		insideLeft: [box.x + offset, middle, "start"],
		insideRight: [box.x + box.width - offset, middle, "end"]
	};

	return places[position] || places.top;
};

/** A series' LabelList children, one <text> per bar or point. */
const labelLists = (geometry, rows, kind, entry) => (entry.children || [])
	.filter((child) => isDescriptor(child) && child.kind === "labellist")
	.map((label) => {
		const p = label.props;
		const offset = p.offset === undefined ? LABEL_OFFSET : p.offset;
		const boxes = () => (kind === "bar"
			? geometry().bars
			: geometry().points.map(([x, y]) => ({ x, y, width: 0, height: 0 })));

		return el("g", { class: "recharts-layer recharts-label-list" },
			list(() => boxes().map((_, i) => i), (i) => i, (i) => {
				const place = () => labelPlace(boxes()[i] || { x: 0, y: 0, width: 0, height: 0 }, p.position || "top", offset);
				const value = () => {
					const row = rows()[i];
					const raw = row ? row[p.dataKey || entry.props.dataKey] : "";

					return String(p.formatter ? p.formatter(raw) : raw);
				};

				return el("text", {
					class: cn("recharts-text recharts-label", p.class),
					x: () => place()[0],
					y: () => place()[1],
					"text-anchor": () => place()[2],
					"dominant-baseline": "central",
					"font-size": p.fontSize,
					fill: p.fill,
					"fill-opacity": p.fillOpacity,
					stroke: p.stroke
				}, value);
			}));
	});

/** recharts' Dot, for custom `dot` renderers: a circle at `cx`/`cy`. */
export const Dot = (props = {}) => el("circle", {
	cx: props.cx, cy: props.cy, r: props.r === undefined ? 3 : props.r,
	fill: props.fill, stroke: props.stroke, "stroke-width": props.strokeWidth,
	class: cn("recharts-dot", props.class)
});

/** recharts' Rectangle, for custom bar `shape`s: a bar with recharts' corner `radius`. */
export const Rectangle = (props = {}) => el("path", {
	d: barPath(props.x || 0, props.y || 0, props.width || 0, props.height || 0, props.radius || 0),
	fill: props.fill, "fill-opacity": props.fillOpacity, stroke: props.stroke,
	"stroke-width": props.strokeWidth, "stroke-dasharray": props.strokeDasharray, "stroke-dashoffset": props.strokeDashoffset,
	class: cn("recharts-rectangle", props.class)
});

// recharts spreads each data row over its bar's props, so a row's own `fill`
// (`{ browser: "chrome", visitors: 275, fill: "var(--color-chrome)" }`)
// colors that bar over the series' fill.
const rowFill = (row) => (row && typeof row.fill === "string" ? row.fill : null);

const seriesMarks = (layout, rows, kind, entry, index) => {
	const series = entry.props;
	const color = seriesColor(entry);
	const geometry = () => layout.value.geometry[index];

	if(kind === "bar" && typeof series.shape === "function") {
		// A custom shape (recharts' `shape`): called per bar with its geometry,
		// redrawn when that geometry changes.
		return el("g", { "data-slot": "chart-bar", "data-key": series.dataKey },
			list(() => geometry().bars.map((_, i) => i), (i) => i, (i) => el("g", {}, () => {
				const bar = geometry().bars[i];
				const row = rows()[i];

				return bar ? series.shape(Object.assign({}, bar, {
					index: i,
					payload: row,
					value: row ? row[series.dataKey] : undefined,
					dataKey: series.dataKey,
					fill: rowFill(row) || series.fill || color,
					radius: series.radius || 0
				})) : null;
			})));
	}

	if(kind === "bar") {
		// Keyed paths (not spark's rebuilt rects): a data change moves the bars
		// in place, and recharts' per-corner radius ([4, 4, 0, 0]) still works.
		return el("g", { "data-slot": "chart-bar", "data-key": series.dataKey },
			list(() => geometry().bars.map((_, i) => i), (i) => i, (i) => el("path", {
				d: () => {
					const bar = geometry().bars[i];

					return bar ? barPath(bar.x, bar.y, bar.width, bar.height, series.radius || 0) : "";
				},
				fill: () => rowFill(rows()[i]) || series.fill || color,
				"fill-opacity": series.fillOpacity
			})), ...labelLists(geometry, rows, kind, entry));
	}

	const marks = [sparkSeries(layout, rows, kind, entry, index)];
	const showDots = kind === "line" ? series.dot !== false : Boolean(series.dot);

	if(typeof series.dot === "function") {
		// recharts' custom dot: called per point with its position and row.
		marks.push(list(() => geometry().points.map((_, i) => i), (i) => i, (i) => el("g", {}, () => {
			const point = geometry().points[i];
			const row = rows()[i];

			return point ? series.dot({
				cx: point[0], cy: point[1], index: i, payload: row,
				value: row ? row[series.dataKey] : undefined, dataKey: series.dataKey,
				stroke: series.stroke || color, fill: "var(--background)", r: 3
			}) : null;
		})));
	} else if(showDots) {
		marks.push(list(() => geometry().points.map((_, i) => i), (i) => i, (i) => el("circle", Object.assign(dotProps(series.dot, series.stroke || color), {
			cx: () => (geometry().points[i] || [0])[0],
			cy: () => (geometry().points[i] || [0, 0])[1]
		}))));
	}

	return el("g", { "data-slot": `chart-${kind}`, "data-key": series.dataKey }, ...marks, ...labelLists(geometry, rows, kind, entry));
};

const makeChart = (kind) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["data", "margin", "class", "accessibilityLayer", "title", "aria-label", "layout", "barCategoryGap"]);
	// recharts' `layout: "vertical"`: categories down the y axis (bar charts).
	const vertical = own.layout === "vertical" && kind === "bar";
	const parts = collect(children);
	const margin = Object.assign({}, MARGIN, own.margin);
	const rows = () => read(own.data) || [];
	const size = state(Object.assign({}, INITIAL));
	const meta = state({ version: 0 });
	// recharts' `ChartTooltip({ defaultIndex })` shows the tooltip at that
	// category until the pointer moves; it sits where keyboard focus would.
	const defaultIndex = parts.tooltip && Number.isInteger(parts.tooltip.props.defaultIndex) ? parts.tooltip.props.defaultIndex : -1;
	const hover = state({ index: defaultIndex, x: 0, y: 0, pinned: defaultIndex >= 0 });
	const layout = derive(() => computeLayout(kind, rows(), { width: size.width, height: size.height }, parts, margin, {
		vertical,
		categoryGap: own.barCategoryGap
	}));
	const plot = () => layout.value.plot;
	const tooltip = parts.tooltip ? parts.tooltip.props : null;

	// The default tooltip follows the layout until the pointer takes over.
	// recharts' combineCoordinateForDefaultIndex: the category's tick on the
	// category axis, `(offset + chart size) / 2` on the other.
	effect(() => {
		const current = layout.value;

		if(hover.pinned && current.n > hover.index) {
			untracked(() => {
				hover.x = vertical ? (current.plot.left + size.width) / 2 : current.center(hover.index);
				hover.y = vertical ? current.center(hover.index) : (current.plot.top + size.height) / 2;
			});
		}
	});
	const legend = parts.legend ? parts.legend.props : null;
	let root = null;
	const KIND_NAMES = { bar: "Bar chart", line: "Line chart", area: "Area chart", composed: "Chart" };
	const defaultLabel = () => {
		meta.version;

		const config = root ? configOf(root) : {};
		const names = [...new Set(parts.series.map((series) => (config[series.props.dataKey] && config[series.props.dataKey].label) || series.props.dataKey))];

		return names.length ? `${KIND_NAMES[kind]}: ${names.join(", ")}` : KIND_NAMES[kind];
	};
	const gridProps = parts.grid ? parts.grid.props : null;
	const xProps = parts.xaxis ? parts.xaxis.props : null;
	const yProps = parts.yaxis ? parts.yaxis.props : null;

	// `tooltipType: "none"` / `legendType: "none"` leave a series out of one.
	const payloadAt = (index, skip) => {
		const row = rows()[index];

		return parts.series.filter((entry) => entry.props[skip] !== "none").map((entry) => ({
			dataKey: entry.props.dataKey,
			name: entry.props.name || entry.props.dataKey,
			value: row ? row[entry.props.dataKey] : undefined,
			color: seriesColor(entry),
			payload: row
		}));
	};

	const categories = () => Array.from({ length: layout.value.n }, (_, i) => i);
	// Value lines run across the value axis, category lines across the bands;
	// a vertical layout swaps which is horizontal.
	const hLine = (at) => el("line", { x1: () => plot().left, x2: () => plot().right, y1: at, y2: at });
	const vLine = (at) => el("line", { y1: () => plot().top, y2: () => plot().bottom, x1: at, x2: at });
	const grid = gridProps ? el("g", { "data-slot": "chart-grid", class: "stroke-border/50", "stroke-dasharray": gridProps.strokeDasharray },
		gridProps.horizontal === false ? null : (vertical
			? list(categories, (i) => i, (i) => hLine(() => layout.value.center(i)))
			: list(() => layout.value.yTicks, (t) => t, (t) => hLine(() => layout.value.toY(t)))),
		gridProps.vertical === false ? null : (vertical
			? list(() => layout.value.yTicks, (t) => t, (t) => vLine(() => layout.value.toX(t)))
			: list(categories, (i) => i, (i) => vLine(() => layout.value.center(i))))) : null;

	const xFormat = xProps && xProps.tickFormatter ? xProps.tickFormatter : (value) => num(value);
	const xValueTicks = () => list(() => layout.value.yTicks, (t) => t, (t) => el("text", {
		x: () => layout.value.toX(t),
		y: () => plot().bottom + (xProps.tickLine === false ? 0 : TICK_SIZE) + (xProps.tickMargin === undefined ? 2 : xProps.tickMargin),
		dy: "0.71em",
		"text-anchor": "middle"
	}, String(xFormat(t))));

	const xAxis = xProps && !xProps.hide ? el("g", { "data-slot": "chart-x-axis", class: "fill-muted-foreground" },
		xProps.axisLine === false ? null : el("line", { class: "stroke-border", x1: () => plot().left, x2: () => plot().right, y1: () => plot().bottom, y2: () => plot().bottom }),
		vertical ? xValueTicks() : list(() => visibleTicks(rows(), xProps, layout.value.center), (tick) => `${tick.i}:${tick.label}`, (tick) => el("g", {},
			xProps.tickLine === false ? null : el("line", { class: "stroke-border", x1: () => layout.value.center(tick.i), x2: () => layout.value.center(tick.i), y1: () => plot().bottom, y2: () => plot().bottom + TICK_SIZE }),
			el("text", {
				x: () => layout.value.center(tick.i),
				y: () => plot().bottom + (xProps.tickLine === false ? 0 : TICK_SIZE) + (xProps.tickMargin === undefined ? 2 : xProps.tickMargin),
				dy: "0.71em",
				"text-anchor": "middle"
			}, tick.label)))) : null;

	const yFormat = yProps && yProps.tickFormatter ? yProps.tickFormatter : (value) => (typeof value === "number" ? num(value) : String(value === undefined ? "" : value));

	const yAxis = yProps && !yProps.hide ? el("g", { "data-slot": "chart-y-axis", class: "fill-muted-foreground" },
		yProps.axisLine === false ? null : el("line", { class: "stroke-border", x1: () => plot().left, x2: () => plot().left, y1: () => plot().top, y2: () => plot().bottom }),
		vertical ? list(() => rows().map((row, i) => ({ i, label: String(yFormat(row[yProps.dataKey], i)) })), (tick) => `${tick.i}:${tick.label}`, (tick) => el("text", {
			x: () => plot().left - (yProps.tickLine === false ? 0 : TICK_SIZE) - (yProps.tickMargin === undefined ? 2 : yProps.tickMargin),
			y: () => layout.value.center(tick.i),
			dy: "0.355em",
			"text-anchor": "end"
		}, tick.label)) : list(() => layout.value.yTicks, (t) => t, (t) => el("text", {
			x: () => plot().left - (yProps.tickLine === false ? 0 : TICK_SIZE) - (yProps.tickMargin === undefined ? 2 : yProps.tickMargin),
			y: () => layout.value.toY(t),
			dy: "0.355em",
			"text-anchor": "end"
		}, String(yFormat(t))))) : null;

	const cursorOn = tooltip && tooltip.cursor !== false;
	const cursor = cursorOn ? el("g", { "data-slot": "chart-cursor", "pointer-events": "none" }, when(() => hover.index >= 0, () => (vertical
		? el("rect", {
			class: "fill-muted",
			x: () => plot().left,
			y: () => plot().top + layout.value.band * hover.index,
			width: () => Math.max(0, plot().right - plot().left),
			height: () => layout.value.band
		})
		: layout.value.isBand
			? el("rect", {
				class: "fill-muted",
				x: () => plot().left + layout.value.band * hover.index,
				y: () => plot().top,
				width: () => layout.value.band,
				height: () => Math.max(0, plot().bottom - plot().top)
			})
			: el("line", {
				class: "stroke-border",
				x1: () => layout.value.center(hover.index),
				x2: () => layout.value.center(hover.index),
				y1: () => plot().top,
				y2: () => plot().bottom
			})))) : null;

	const activeDots = tooltip && kind !== "bar" ? el("g", { "data-slot": "chart-active-dots", "pointer-events": "none" },
		...parts.series.map((entry, index) => when(() => hover.index >= 0 && entry.props.activeDot !== false, () => el("circle", {
			r: 4,
			fill: seriesColor(entry),
			stroke: "var(--background)",
			"stroke-width": 2,
			cx: () => (layout.value.geometry[index].points[hover.index] || [0])[0],
			cy: () => (layout.value.geometry[index].points[hover.index] || [0, 0])[1]
		})))) : null;

	const indexAt = (px, py) => {
		const box = layout.value;

		if(box.n === 0) {
			return -1;
		}

		if(box.vertical) {
			return Math.max(0, Math.min(box.n - 1, Math.ceil((py - box.plot.top) / box.band) - 1));
		}

		if(box.isBand) {
			return Math.max(0, Math.min(box.n - 1, Math.ceil((px - box.plot.left) / box.band) - 1));
		}

		const step = box.n > 1 ? (box.plot.right - box.plot.left) / (box.n - 1) : 1;

		// The nearest point; a pointer exactly halfway picks the earlier one (recharts).
		return Math.max(0, Math.min(box.n - 1, Math.ceil((px - box.plot.left) / step - 0.5)));
	};

	const svg = el("svg", {
		// role="img" needs a name: the caller's aria-label / title, else e.g.
		// "Bar chart: Desktop, Mobile" from the series' config labels. The
		// accessibility layer's role="application" is named only by the caller,
		// as recharts does.
		"aria-label": () => own["aria-label"] || own.title || (own.accessibilityLayer ? null : defaultLabel()),
		// recharts' accessibility layer: a keyboard-driven surface.
		role: own.accessibilityLayer ? "application" : "img",
		tabindex: own.accessibilityLayer ? "0" : null,
		// Sized by the wrapper's flex layout (never by its last measured px
		// size), so it can shrink and re-measure.
		class: "recharts-surface block min-h-0 w-full flex-1 overflow-visible outline-hidden",
		onpointermove: (event) => {
			const rect = svg.getBoundingClientRect();
			const px = event.clientX - rect.left;
			const py = event.clientY - rect.top;
			const inside = px >= plot().left && px <= plot().right && py >= plot().top && py <= plot().bottom;

			hover.pinned = false;
			hover.index = inside ? indexAt(px, py) : -1;
			hover.x = px;
			hover.y = py;
		},
		onpointerleave: () => { hover.index = -1; },
		onkeydown: (event) => {
			const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];

			if(step && layout.value.n > 0) {
				event.preventDefault();
				hover.index = Math.max(0, Math.min(layout.value.n - 1, (hover.index < 0 ? 0 : hover.index + step)));
				hover.x = vertical ? plot().left : layout.value.center(hover.index);
				hover.y = vertical ? layout.value.center(hover.index) : plot().top;
			}
		},
		onblur: () => { hover.index = -1; }
	}, ...parts.raw, cursor, grid, xAxis, yAxis, ...parts.series.map((entry, index) => seriesMarks(layout, rows, entry.kind, entry, index)), activeDots);

	// Where the tooltip goes: right of and below the pointer unless that
	// overflows the plot box (recharts' rule), in wrapper coordinates.
	const tooltipBox = state({ width: 160, height: 80 });
	const tooltipPlacement = () => {
		if(hover.index < 0) {
			return null;
		}

		const box = plot();
		// recharts' getTooltipTranslateXY: beside the pointer, else on its other
		// side, never past the plot's start; the class says where it ended up.
		const translate = (at, extent, start, end) => {
			const positive = at + TOOLTIP_OFFSET;

			return positive + extent > end ? Math.max(at - extent - TOOLTIP_OFFSET, start) : Math.max(positive, start);
		};
		const tx = translate(hover.x, tooltipBox.width, box.left, box.right);
		const ty = translate(hover.y, tooltipBox.height, box.top, box.bottom);

		return {
			side: tx >= hover.x ? "right" : "left",
			edge: ty >= hover.y ? "bottom" : "top",
			x: tx + svg.offsetLeft,
			y: ty + svg.offsetTop
		};
	};

	// recharts' tooltip wrapper; positions are relative to the surface.
	const tooltipNode = tooltip ? el("div", {
		// recharts names the side the tooltip sits on, from the pointer.
		class: () => (tooltipPlacement()
			? `recharts-tooltip-wrapper recharts-tooltip-wrapper-${tooltipPlacement().side} recharts-tooltip-wrapper-${tooltipPlacement().edge}`
			: "recharts-tooltip-wrapper"),
		tabindex: "-1",
		// Inline, like recharts': these wrappers carry only recharts' class.
		style: () => {
			const base = { pointerEvents: "none", position: "absolute", top: "0", left: "0", zIndex: "10", transition: "transform 100ms ease-out" };
			const place = tooltipPlacement();

			if(!place) {
				return Object.assign(base, { visibility: "hidden" });
			}

			return Object.assign(base, { visibility: "visible", transform: `translate(${place.x}px, ${place.y}px)` });
		}
	}, () => {
		if(hover.index < 0) {
			return null;
		}

		const index = hover.index;

		meta.version;

		return untracked(() => {
			// The category axis names the row: x, or y in a vertical layout.
			const xKey = vertical ? yProps && yProps.dataKey : xProps && xProps.dataKey;
			const row = rows()[index];
			const label = xKey && row ? row[xKey] : String(index);
			const options = tooltip.content && isDescriptor(tooltip.content) ? tooltip.content.props : {};

			const body = tooltipBody(options, label, payloadAt(index, "tooltipType"), configOf(root));

			// Place by the rendered size, as recharts does, once laid out.
			requestAnimationFrame(() => {
				const width = tooltipNode.offsetWidth;
				const height = tooltipNode.offsetHeight;

				if(width > 0 && (width !== tooltipBox.width || height !== tooltipBox.height)) {
					tooltipBox.width = width;
					tooltipBox.height = height;
				}
			});

			return body;
		});
	}) : null;

	const legendNode = legend ? () => {
		meta.version;

		const options = legendOptions(legend);

		return untracked(() => legendBody(options, sortLegend(payloadAt(0, "legendType")), configOf(root), legend.verticalAlign));
	} : null;

	// recharts' wrapper: tooltip, legend, then the surface. The legend sits
	// below the surface unless `verticalAlign: "top"`.
	const legendWrapper = legend ? el("div", {
		class: "recharts-legend-wrapper",
		style: { order: legend.verticalAlign === "top" ? "-1" : "1" }
	}, legendNode) : null;

	// Bound after construction: the legend renders once before root exists and
	// again (via the container's refresh) once it can find its config.
	root = el("div", Object.assign({
		style: { position: "relative", display: "flex", flexDirection: "column", width: "100%", height: "100%", minWidth: "0" }
	}, rest, {
		class: cn("recharts-wrapper", own.class)
	}), tooltipNode, legendWrapper, svg);

	refreshers.set(root, () => { meta.version += 1; });

	const measure = () => {
		const rect = svg.getBoundingClientRect();

		if(rect.width > 0 && rect.height > 0 && (rect.width !== size.width || rect.height !== size.height)) {
			size.width = rect.width;
			size.height = rect.height;
		}
	};

	if(typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(measure);

		observer.observe(svg);
		onDispose(() => observer.disconnect());
	}

	requestAnimationFrame(measure);

	return root;
};

/** `BarChart({ data, margin, accessibilityLayer }, ...parts)` */
export const BarChart = makeChart("bar");

/** `LineChart({ data, margin, accessibilityLayer }, ...parts)` */
export const LineChart = makeChart("line");

/** `AreaChart({ data, margin, accessibilityLayer }, ...parts)` */
export const AreaChart = makeChart("area");

/** `ComposedChart({ data, margin, accessibilityLayer }, ...parts)` — Bar, Line and Area series together. */
export const ComposedChart = makeChart("composed");

/**
 * A sparkline for KPI cards — qrp's `spark` colored from the chart config.
 *
 * @param {object} props
 * @param {Array|Function} props.data rows (or a thunk)
 * @param {string} props.dataKey the series to draw
 * @param {("line"|"area"|"bar")} [props.kind] default "line"
 * @param {string} [props.color] default `var(--color-<dataKey>)`
 * @param {number} [props.width] default 120
 * @param {number} [props.height] default 32
 * @param {string} [props.class]
 * @returns {SVGElement}
 */
export const ChartSparkline = (props) => {
	const color = props.color || `var(--color-${props.dataKey})`;

	return spark(typeof props.data === "function" ? props.data : () => props.data, {
		kind: props.kind || "line",
		y: props.dataKey,
		width: props.width || 120,
		height: props.height || 32,
		stroke: color,
		fill: props.kind === "area" ? color : "none",
		strokeWidth: 2,
		class: cn("overflow-visible", props.class)
	});
};

// --- polar charts ------------------------------------------------------------
// PieChart, RadarChart and RadialBarChart, composed like recharts':
//
//   ChartContainer({ config, class: "mx-auto aspect-square max-h-[250px]" },
//     PieChart(
//       ChartTooltip({ content: ChartTooltipContent({ hideLabel: true }) }),
//       Pie({ data, dataKey: "visitors", nameKey: "browser", innerRadius: 60 },
//         ChartLabel({ content: ({ viewBox }) => el("text", { x: viewBox.cx, y: viewBox.cy }, "Total") }))))
//
// Like recharts' ResponsiveContainer, a polar chart draws nothing until its
// ChartContainer box has a size (outside a ChartContainer it takes 320×200).
// Angles are recharts': degrees, counter-clockwise from 3 o'clock.

const RADIAN = Math.PI / 180;
const POLAR_TICK = 8;

/** A part that also takes children (Pie's Cells and Label). */
const describeParent = (kind) => (...args) => {
	const first = args[0];
	const hasProps = first !== null && typeof first === "object" && !Array.isArray(first) && !isDescriptor(first);

	return Object.assign(Object.create(DESCRIPTOR), {
		kind,
		props: hasProps ? first : {},
		children: (hasProps ? args.slice(1) : args).flat(Infinity)
	});
};

/**
 * A pie series: one sector per row.
 *
 * @param {object} props
 * @param {Array|Function} [props.data] rows (default: the chart's)
 * @param {string} props.dataKey the value field
 * @param {string} [props.nameKey] the field naming each sector (default "name")
 * @param {number|string} [props.innerRadius] px or "%" of the largest radius
 * @param {number|string} [props.outerRadius] default "80%"
 * @param {number} [props.startAngle] default 0
 * @param {number} [props.endAngle] default 360
 * @param {number} [props.paddingAngle] degrees between sectors
 * @param {number} [props.cornerRadius]
 * @param {Function} [props.activeShape] `(sectorProps) => Renderable` for the hovered sector
 * @param {Function} [props.shape] `(sectorProps) => Renderable` for every sector (`sectorProps.index` says which)
 */
export const Pie = describeParent("pie");
/** Per-row overrides for a Pie or RadialBar: `Cell({ fill })`. */
export const Cell = describe("cell");
/** recharts' Label: `ChartLabel({ content: ({ viewBox }) => … })` or `ChartLabel({ value })`, centered. */
export const ChartLabel = describe("label");
/** A radar series: `Radar({ dataKey, fill, fillOpacity, stroke, dot })`. */
export const Radar = describe("radar");
/** A radial bar series: `RadialBar({ dataKey, background, cornerRadius, label })`. */
export const RadialBar = describe("radialbar");
/** The web behind a radar: `PolarGrid({ gridType: "polygon" | "circle", strokeDasharray })`. */
export const PolarGrid = describe("polargrid");
/** Category labels around a radar, or a radial bar's value scale (`type: "number", domain`). */
export const PolarAngleAxis = describe("polarangleaxis");
/** The value scale of a radar: `PolarRadiusAxis({ domain, angle, tick, axisLine })`. */
export const PolarRadiusAxis = describe("polarradiusaxis");

const polar = (cx, cy, radius, angle) => ({
	x: cx + Math.cos(-RADIAN * angle) * radius,
	y: cy + Math.sin(-RADIAN * angle) * radius
});

const sign = (value) => (value > 0 ? 1 : (value < 0 ? -1 : 0));

/** `"40%"` of `total`, or a number as is. */
const percentOf = (value, total, fallback) => {
	if(value === undefined || value === null) {
		return fallback;
	}

	return typeof value === "string" && value.trim().endsWith("%") ? total * parseFloat(value) / 100 : Number(value);
};

const sectorPath = ({ cx, cy, innerRadius, outerRadius, startAngle, endAngle }) => {
	const angle = sign(endAngle - startAngle) * Math.min(Math.abs(endAngle - startAngle), 359.999);
	const end = startAngle + angle;
	const large = Math.abs(angle) > 180 ? 1 : 0;
	const outerStart = polar(cx, cy, outerRadius, startAngle);
	const outerEnd = polar(cx, cy, outerRadius, end);
	const head = `M${outerStart.x},${outerStart.y}A${outerRadius},${outerRadius},0,${large},${startAngle > end ? 1 : 0},${outerEnd.x},${outerEnd.y}`;

	if(innerRadius > 0) {
		const innerStart = polar(cx, cy, innerRadius, startAngle);
		const innerEnd = polar(cx, cy, innerRadius, end);

		return `${head}L${innerEnd.x},${innerEnd.y}A${innerRadius},${innerRadius},0,${large},${startAngle <= end ? 1 : 0},${innerStart.x},${innerStart.y}Z`;
	}

	return `${head}L${cx},${cy}Z`;
};

/** Where a corner circle of `cornerRadius` touches the arc and the edge (recharts' getTangentCircle). */
const tangent = ({ cx, cy, radius, angle, direction, external, cornerRadius }) => {
	const centerRadius = cornerRadius * (external ? 1 : -1) + radius;
	const theta = Math.asin(cornerRadius / centerRadius) / RADIAN;
	const centerAngle = angle + direction * theta;

	return {
		circle: polar(cx, cy, radius, centerAngle),
		line: polar(cx, cy, centerRadius * Math.cos(theta * RADIAN), angle),
		theta
	};
};

const roundedSectorPath = (geometry, cornerRadius) => {
	const { cx, cy, innerRadius, outerRadius, startAngle, endAngle } = geometry;
	const direction = sign(endAngle - startAngle);
	const sweep = direction < 0 ? 1 : 0;
	const span = Math.abs(startAngle - endAngle);
	const outerStart = tangent({ cx, cy, radius: outerRadius, angle: startAngle, direction, cornerRadius });
	const outerEnd = tangent({ cx, cy, radius: outerRadius, angle: endAngle, direction: -direction, cornerRadius });
	const outerArc = span - outerStart.theta - outerEnd.theta;

	if(outerArc < 0) {
		return sectorPath(geometry);
	}

	const outer = `M${outerStart.line.x},${outerStart.line.y}A${cornerRadius},${cornerRadius},0,0,${sweep},${outerStart.circle.x},${outerStart.circle.y}`
		+ `A${outerRadius},${outerRadius},0,${outerArc > 180 ? 1 : 0},${sweep},${outerEnd.circle.x},${outerEnd.circle.y}`
		+ `A${cornerRadius},${cornerRadius},0,0,${sweep},${outerEnd.line.x},${outerEnd.line.y}`;

	if(innerRadius <= 0) {
		return `${outer}L${cx},${cy}Z`;
	}

	const innerStart = tangent({ cx, cy, radius: innerRadius, angle: startAngle, direction, external: true, cornerRadius });
	const innerEnd = tangent({ cx, cy, radius: innerRadius, angle: endAngle, direction: -direction, external: true, cornerRadius });
	const innerArc = span - innerStart.theta - innerEnd.theta;

	return `${outer}L${innerEnd.line.x},${innerEnd.line.y}A${cornerRadius},${cornerRadius},0,0,${sweep},${innerEnd.circle.x},${innerEnd.circle.y}`
		+ `A${innerRadius},${innerRadius},0,${innerArc > 180 ? 1 : 0},${direction > 0 ? 1 : 0},${innerStart.circle.x},${innerStart.circle.y}`
		+ `A${cornerRadius},${cornerRadius},0,0,${sweep},${innerStart.line.x},${innerStart.line.y}Z`;
};

// recharts-style camelCase presentation props → SVG attributes.
const SVG_ATTRS = {
	strokeWidth: "stroke-width",
	strokeDasharray: "stroke-dasharray",
	strokeOpacity: "stroke-opacity",
	strokeLinecap: "stroke-linecap",
	strokeLinejoin: "stroke-linejoin",
	fillOpacity: "fill-opacity",
	fontSize: "font-size",
	fontWeight: "font-weight",
	textAnchor: "text-anchor",
	dominantBaseline: "dominant-baseline",
	className: "class"
};

const svgAttrs = (props) => Object.entries(props || {}).reduce((acc, [key, value]) => {
	if(value !== undefined && value !== null && typeof value !== "object") {
		acc[SVG_ATTRS[key] || key] = value;
	}

	return acc;
}, {});

const SECTOR_GEOMETRY = ["cx", "cy", "innerRadius", "outerRadius", "startAngle", "endAngle", "cornerRadius", "payload", "value", "name", "index", "percent", "dataKey", "midAngle"];

/**
 * recharts' Sector as an SVG path (a custom `activeShape` draws with it).
 *
 * @param {object} props geometry `{ cx, cy, innerRadius, outerRadius, startAngle, endAngle, cornerRadius }` plus presentation props
 * @returns {SVGPathElement}
 */
export const Sector = (props) => {
	const [geometry, presentation] = pick(props, SECTOR_GEOMETRY);
	const cornerRadius = Math.min(geometry.cornerRadius || 0, Math.max(0, (geometry.outerRadius - (geometry.innerRadius || 0)) / 2));
	const shape = Object.assign({ innerRadius: 0 }, geometry);
	const d = cornerRadius > 0 && Math.abs(shape.startAngle - shape.endAngle) < 360 ? roundedSectorPath(shape, cornerRadius) : sectorPath(shape);

	return el("path", Object.assign(svgAttrs(presentation), {
		class: cn("recharts-sector", presentation.className, presentation.class),
		d
	}));
};

const collectPolar = (children) => children.flat(Infinity).reduce((acc, child) => {
	if(child instanceof Element) {
		acc.raw.push(child);
	} else if(isDescriptor(child)) {
		if(["pie", "radar", "radialbar"].includes(child.kind)) {
			acc.series.push(child);
		} else {
			acc[child.kind] = child;
		}
	}

	return acc;
}, { series: [], raw: [] });

const cellsOf = (series) => (series.children || []).filter((child) => isDescriptor(child) && child.kind === "cell");
const labelOf = (series) => (series.children || []).find((child) => isDescriptor(child) && child.kind === "label");

/** A sector's fill: its Cell, the row's `fill`, the series' fill, else the config color for its name. */
const sectorFill = (series, row, index, name) => {
	const cell = cellsOf(series)[index];

	return (cell && cell.props.fill) || (row && row.fill) || series.props.fill || `var(--color-${name})`;
};

/** Pie sectors (recharts' Pie layout: padding between non-empty sectors, minAngle). */
const pieLayout = (series, rows, frame) => {
	const p = series.props;
	const maxRadius = Math.min(frame.width, frame.height) / 2;
	const cx = frame.left + percentOf(p.cx, frame.width, frame.width / 2);
	const cy = frame.top + percentOf(p.cy, frame.height, frame.height / 2);
	const innerRadius = percentOf(p.innerRadius, maxRadius, 0);
	const outerRadius = percentOf(p.outerRadius, maxRadius, maxRadius * 0.8);
	const startAngle = p.startAngle === undefined ? 0 : p.startAngle;
	const endAngle = p.endAngle === undefined ? 360 : p.endAngle;
	const nameKey = p.nameKey || "name";
	const padding = p.paddingAngle || 0;
	const minAngle = p.minAngle || 0;
	const delta = sign(endAngle - startAngle) * Math.min(Math.abs(endAngle - startAngle), 360);
	const values = rows.map((row) => valueOf(row, p.dataKey));
	const sum = values.reduce((total, value) => total + value, 0);
	const nonZero = values.filter((value) => value !== 0).length;
	const totalPadding = (Math.abs(delta) >= 360 ? nonZero : nonZero - 1) * padding;
	const realTotal = Math.abs(delta) - nonZero * minAngle - totalPadding;

	return rows.reduce((sectors, row, index) => {
		const value = values[index];
		const percent = sum === 0 ? 0 : value / sum;
		const previous = sectors[index - 1];
		const start = previous ? previous.endAngle + sign(delta) * padding * (value !== 0 ? 1 : 0) : startAngle;
		const end = start + sign(delta) * ((value !== 0 ? minAngle : 0) + percent * realTotal);
		const name = row ? row[nameKey] : undefined;

		return sectors.concat([{
			cx, cy, innerRadius, outerRadius,
			startAngle: start,
			endAngle: end,
			midAngle: (start + end) / 2,
			cornerRadius: p.cornerRadius,
			percent, value, name, index,
			payload: row,
			dataKey: p.dataKey,
			fill: sectorFill(series, row, index, name)
		}]);
	}, []);
};

/** The value domain of a radius or angle axis: forced, else 0 to the data's nice maximum. */
const polarDomain = (axis, values) => {
	if(axis && axis.props.domain) {
		return axis.props.domain;
	}

	const high = Math.max(0, ...values);

	return nice([0, high > 0 ? high : 1], 5).domain;
};

const radarLayout = (parts, rows, frame, chartProps) => {
	const maxRadius = Math.min(frame.width, frame.height) / 2;
	const cx = frame.left + percentOf(chartProps.cx, frame.width, frame.width / 2);
	const cy = frame.top + percentOf(chartProps.cy, frame.height, frame.height / 2);
	const outerRadius = percentOf(chartProps.outerRadius, maxRadius, maxRadius * 0.8);
	const startAngle = chartProps.startAngle === undefined ? 90 : chartProps.startAngle;
	const endAngle = chartProps.endAngle === undefined ? -270 : chartProps.endAngle;
	const n = rows.length;
	const step = n > 0 ? (endAngle - startAngle) / n : 0;
	const values = parts.series.flatMap((series) => rows.map((row) => valueOf(row, series.props.dataKey)));
	const domain = polarDomain(parts.polarradiusaxis, values);
	const toRadius = (value) => (domain[1] === domain[0] ? 0 : (value - domain[0]) / (domain[1] - domain[0]) * outerRadius);

	return {
		cx, cy, outerRadius, n, domain,
		angleOf: (index) => startAngle + index * step,
		toRadius,
		ticks: ticks(domain, 5)
	};
};

const radialLayout = (parts, rows, frame, chartProps) => {
	const maxRadius = Math.min(frame.width, frame.height) / 2;
	const cx = frame.left + percentOf(chartProps.cx, frame.width, frame.width / 2);
	const cy = frame.top + percentOf(chartProps.cy, frame.height, frame.height / 2);
	const innerRadius = percentOf(chartProps.innerRadius, maxRadius, 0);
	const outerRadius = percentOf(chartProps.outerRadius, maxRadius, maxRadius * 0.8);
	const startAngle = chartProps.startAngle === undefined ? 0 : chartProps.startAngle;
	const endAngle = chartProps.endAngle === undefined ? 360 : chartProps.endAngle;
	const n = Math.max(1, rows.length);
	const band = (outerRadius - innerRadius) / n;
	const gap = percentOf(chartProps.barCategoryGap === undefined ? "10%" : chartProps.barCategoryGap, band, 0);
	const barSize = Math.max(0, Math.min(chartProps.barSize || band - gap * 2, band));
	const values = parts.series.flatMap((series) => rows.map((row) => valueOf(row, series.props.dataKey)));
	const domain = polarDomain(parts.polarangleaxis && parts.polarangleaxis.props.type === "number" ? parts.polarangleaxis : null, values);
	const toAngle = (value) => startAngle + (endAngle - startAngle) * Math.max(0, Math.min(1, (value - domain[0]) / ((domain[1] - domain[0]) || 1)));

	return {
		cx, cy, startAngle, endAngle, toAngle,
		ringOf: (index) => {
			const inner = innerRadius + index * band + (band - barSize) / 2;

			return { innerRadius: inner, outerRadius: inner + barSize };
		}
	};
};

const KIND_LABELS = { pie: "Pie chart", radar: "Radar chart", radialbar: "Radial bar chart" };

/** Polar tooltip/legend payloads: a Pie or RadialBar names each row, a Radar each series. */
const polarPayload = (kind, parts, rows, index, sectors) => {
	const series = parts.series[0];

	if(!series) {
		return [];
	}

	if(kind === "radar") {
		const row = rows[index];

		return parts.series.map((entry) => ({
			dataKey: entry.props.dataKey,
			name: entry.props.name || entry.props.dataKey,
			value: row ? row[entry.props.dataKey] : undefined,
			color: entry.props.stroke || entry.props.fill || `var(--color-${entry.props.dataKey})`,
			payload: row
		}));
	}

	const nameKey = series.props.nameKey || "name";
	const row = rows[index];
	const name = row ? row[nameKey] : undefined;

	return row ? [{
		dataKey: series.props.dataKey,
		name: name === undefined ? series.props.dataKey : String(name),
		value: row[series.props.dataKey],
		color: (sectors[index] && sectors[index].fill) || sectorFill(series, row, index, name),
		payload: row
	}] : [];
};

const legendPayload = (kind, parts, rows) => {
	const series = parts.series[0];

	if(!series) {
		return [];
	}

	if(kind === "radar") {
		return parts.series.map((entry) => ({
			dataKey: entry.props.dataKey,
			color: entry.props.stroke || entry.props.fill || `var(--color-${entry.props.dataKey})`
		}));
	}

	const nameKey = series.props.nameKey || "name";

	return rows.map((row, index) => ({
		dataKey: row[nameKey],
		color: sectorFill(series, row, index, row[nameKey]),
		payload: row
	}));
};

/** Text for a recharts `tick` prop: false hides, an object styles. */
const tickAttrs = (tick) => (tick && typeof tick === "object" ? svgAttrs(tick) : {});

const makePolarChart = (kind) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["data", "margin", "class", "accessibilityLayer", "title", "aria-label",
		"cx", "cy", "innerRadius", "outerRadius", "startAngle", "endAngle", "barSize", "barCategoryGap"]);
	const parts = collectPolar(children);
	const margin = Object.assign({}, MARGIN, own.margin);
	const rows = () => read(own.data) || read(parts.series[0] && parts.series[0].props.data) || [];
	const box = state({ width: 0, height: 0, attached: false });
	const surface = state({ width: INITIAL.width, height: INITIAL.height });
	const meta = state({ version: 0 });
	const hover = state({ index: -1, x: 0, y: 0 });
	const tooltip = parts.tooltip ? parts.tooltip.props : null;
	const legend = parts.legend ? parts.legend.props : null;
	let root = null;

	const frame = () => ({
		left: margin.left,
		top: margin.top,
		width: Math.max(0, surface.width - margin.left - margin.right),
		height: Math.max(0, surface.height - margin.top - margin.bottom)
	});

	const sectorsOf = () => (kind === "pie" && parts.series[0] ? pieLayout(parts.series[0], rows(), frame()) : []);

	const point = (event) => {
		const rect = root.getBoundingClientRect();

		hover.x = event.clientX - rect.left;
		hover.y = event.clientY - rect.top;
	};

	const hoverable = (index) => ({
		onpointermove: (event) => {
			hover.index = index;
			point(event);
		},
		onpointerleave: () => {
			hover.index = -1;
		}
	});

	const drawPie = () => sectorsOf().flatMap((sector) => {
		const series = parts.series[0];
		const active = hover.index === sector.index && series.props.activeShape;
		const presentation = {
			fill: sector.fill,
			stroke: series.props.stroke === undefined ? "#fff" : series.props.stroke,
			strokeWidth: series.props.strokeWidth,
			class: series.props.class
		};
		// recharts' `shape`: draws every sector (with its index), e.g. to
		// enlarge a selected one; `activeShape` only the hovered one.
		const drawn = Object.assign({}, sector, presentation);
		let shape = Sector(drawn);

		if(active) {
			shape = series.props.activeShape(drawn);
		} else if(typeof series.props.shape === "function") {
			shape = series.props.shape(drawn);
		}

		return [el("g", Object.assign({ class: "recharts-layer recharts-pie-sector" }, hoverable(sector.index)), shape)];
	});

	const pieLabel = () => {
		const series = parts.series[0];
		const label = series ? labelOf(series) : null;
		const sector = sectorsOf()[0];

		if(!label || !sector) {
			return null;
		}

		const viewBox = { cx: sector.cx, cy: sector.cy, innerRadius: sector.innerRadius, outerRadius: sector.outerRadius, startAngle: 0, endAngle: 360 };

		if(typeof label.props.content === "function") {
			return label.props.content({ viewBox, value: label.props.value });
		}

		return el("text", Object.assign({ x: viewBox.cx, y: viewBox.cy, "text-anchor": "middle", "dominant-baseline": "middle", class: "fill-foreground" }, svgAttrs(label.props.style)), String(label.props.value === undefined ? "" : label.props.value));
	};

	const drawRadar = () => {
		const layout = radarLayout(parts, rows(), frame(), own);
		const angleAxis = parts.polarangleaxis ? parts.polarangleaxis.props : null;
		const radiusAxis = parts.polarradiusaxis ? parts.polarradiusaxis.props : null;
		const gridProps = parts.polargrid ? parts.polargrid.props : null;
		const indices = Array.from({ length: layout.n }, (_, i) => i);
		const ring = (radius) => (gridProps && gridProps.gridType === "circle"
			? el("circle", { cx: layout.cx, cy: layout.cy, r: radius, fill: "none" })
			: el("polygon", { points: indices.map((i) => polar(layout.cx, layout.cy, radius, layout.angleOf(i))).map((p) => `${p.x},${p.y}`).join(" "), fill: "none" }));
		const grid = gridProps ? el("g", { class: "recharts-polar-grid stroke-border", "stroke-dasharray": gridProps.strokeDasharray },
			...layout.ticks.filter((t) => t > layout.domain[0]).map((t) => ring(layout.toRadius(t))),
			...(gridProps.radialLines === false ? [] : indices.map((i) => {
				const end = polar(layout.cx, layout.cy, layout.outerRadius, layout.angleOf(i));

				return el("line", { x1: layout.cx, y1: layout.cy, x2: end.x, y2: end.y });
			}))) : null;
		const angleTicks = angleAxis && angleAxis.tick !== false ? el("g", { class: "recharts-polar-angle-axis fill-muted-foreground" },
			...indices.map((i) => {
				const angle = layout.angleOf(i);
				const at = polar(layout.cx, layout.cy, layout.outerRadius + POLAR_TICK, angle);
				const cos = Math.cos(-angle * RADIAN);
				const anchor = cos > 1e-5 ? "start" : (cos < -1e-5 ? "end" : "middle");
				const row = rows()[i];
				const value = row && angleAxis.dataKey ? row[angleAxis.dataKey] : i;

				return el("text", Object.assign({ x: at.x, y: at.y, "text-anchor": anchor, dy: "0.355em" }, tickAttrs(angleAxis.tick)),
					String(angleAxis.tickFormatter ? angleAxis.tickFormatter(value, i) : value));
			})) : null;
		const radiusTicks = radiusAxis && radiusAxis.tick !== false ? el("g", { class: "recharts-polar-radius-axis fill-muted-foreground" },
			...layout.ticks.map((t) => {
				const at = polar(layout.cx, layout.cy, layout.toRadius(t), radiusAxis.angle === undefined ? 0 : radiusAxis.angle);

				return el("text", Object.assign({ x: at.x, y: at.y, "text-anchor": "start" }, tickAttrs(radiusAxis.tick)), String(t));
			})) : null;
		const series = parts.series.map((entry) => {
			const p = entry.props;
			const color = p.stroke || p.fill || `var(--color-${p.dataKey})`;
			const points = indices.map((i) => polar(layout.cx, layout.cy, layout.toRadius(valueOf(rows()[i], p.dataKey)), layout.angleOf(i)));
			const dots = p.dot ? points.map((at, i) => el("circle", Object.assign(svgAttrs(Object.assign({ r: 3, fill: color }, typeof p.dot === "object" ? p.dot : {})), { cx: at.x, cy: at.y }, hoverable(i)))) : [];

			return el("g", { class: "recharts-layer recharts-radar", "data-key": p.dataKey },
				el("polygon", Object.assign(svgAttrs({ fill: p.fill || color, fillOpacity: p.fillOpacity, stroke: p.stroke, strokeWidth: p.strokeWidth, filter: p.filter }), {
					points: points.map((at) => `${at.x},${at.y}`).join(" ")
				})),
				...dots);
		});
		// Hovering a spoke's wedge picks its category (recharts' angle axis hit test).
		const hits = indices.map((i) => Sector({
			cx: layout.cx, cy: layout.cy, innerRadius: 0, outerRadius: layout.outerRadius,
			startAngle: layout.angleOf(i) - 180 / Math.max(1, layout.n),
			endAngle: layout.angleOf(i) + 180 / Math.max(1, layout.n),
			fill: "transparent"
		}));

		hits.forEach((hit, i) => Object.entries(hoverable(i)).forEach(([name, fn]) => hit.addEventListener(name.slice(2), fn)));

		return [grid, angleTicks, radiusTicks, el("g", {}, ...hits), ...series];
	};

	const drawRadial = () => {
		const layout = radialLayout(parts, rows(), frame(), own);

		return parts.series.map((entry) => {
			const p = entry.props;
			const nameKey = p.nameKey || "name";
			const labelProps = p.label && typeof p.label === "object" ? p.label : (p.label ? {} : null);

			return el("g", { class: "recharts-layer recharts-radial-bar", "data-key": p.dataKey }, ...rows().map((row, index) => {
				const ring = layout.ringOf(index);
				const geometry = { cx: layout.cx, cy: layout.cy, innerRadius: ring.innerRadius, outerRadius: ring.outerRadius, cornerRadius: p.cornerRadius };
				const value = valueOf(row, p.dataKey);
				const end = layout.toAngle(value);
				const background = p.background ? Sector(Object.assign({}, geometry, {
					startAngle: layout.startAngle,
					endAngle: layout.endAngle,
					class: "recharts-radial-bar-background-sector fill-muted"
				}, typeof p.background === "object" ? p.background : {})) : null;
				const bar = Sector(Object.assign({}, geometry, {
					startAngle: layout.startAngle,
					endAngle: end,
					fill: sectorFill(entry, row, index, row[nameKey]),
					filter: p.filter
				}));
				const labelAt = polar(layout.cx, layout.cy, (ring.innerRadius + ring.outerRadius) / 2, layout.startAngle + sign(layout.endAngle - layout.startAngle) * 4);
				const label = labelProps ? el("text", Object.assign({ "dominant-baseline": "central", "text-anchor": "start" }, svgAttrs(Object.assign({}, labelProps, { position: undefined })), { x: labelAt.x, y: labelAt.y }), String(value)) : null;
				const group = el("g", { class: "recharts-radial-bar-sector" }, background, bar, label);

				Object.entries(hoverable(index)).forEach(([name, fn]) => group.addEventListener(name.slice(2), fn));

				return group;
			}));
		});
	};

	const draw = () => {
		meta.version;

		return untracked(() => {
			if(kind === "pie") {
				return [...drawPie(), pieLabel()];
			}

			return kind === "radar" ? drawRadar() : drawRadial();
		});
	};

	const svg = el("svg", {
		// role="img" needs a name; the accessibility layer's role="application"
		// is named only by the caller, as recharts does.
		"aria-label": () => own["aria-label"] || own.title || (own.accessibilityLayer ? null : KIND_LABELS[kind]),
		role: own.accessibilityLayer ? "application" : "img",
		tabindex: own.accessibilityLayer ? "0" : null,
		class: "recharts-surface block min-h-0 w-full flex-1 overflow-visible outline-hidden",
		width: () => surface.width,
		height: () => surface.height,
		viewBox: () => `0 0 ${surface.width} ${surface.height}`,
		onblur: () => { hover.index = -1; }
	}, ...parts.raw, () => {
		surface.width;
		surface.height;
		rows();

		// A Pie's activeShape redraws the hovered sector.
		if(kind === "pie" && parts.series[0] && parts.series[0].props.activeShape) {
			hover.index;
		}

		return draw();
	});

	const tooltipNode = tooltip ? el("div", {
		class: "recharts-tooltip-wrapper",
		tabindex: "-1",
		style: () => {
			const base = { pointerEvents: "none", position: "absolute", top: "0", left: "0", zIndex: "10" };

			if(hover.index < 0) {
				return Object.assign(base, { visibility: "hidden" });
			}

			return Object.assign(base, { visibility: "visible", transform: `translate(${hover.x + TOOLTIP_OFFSET}px, ${hover.y + TOOLTIP_OFFSET}px)` });
		}
	}, () => {
		if(hover.index < 0) {
			return null;
		}

		const index = hover.index;

		meta.version;

		return untracked(() => {
			const options = tooltip.content && isDescriptor(tooltip.content) ? tooltip.content.props : {};
			const axis = parts.polarangleaxis ? parts.polarangleaxis.props : null;
			const row = rows()[index];
			const label = kind === "radar" && axis && axis.dataKey && row ? row[axis.dataKey] : undefined;

			return tooltipBody(options, label, polarPayload(kind, parts, rows(), index, sectorsOf()), configOf(root));
		});
	}) : null;

	const legendWrapper = legend ? el("div", {
		class: "recharts-legend-wrapper",
		style: { order: legend.verticalAlign === "top" ? "-1" : "1" }
	}, () => {
		meta.version;

		return untracked(() => legendBody(legendOptions(legend), legendPayload(kind, parts, rows()), configOf(root), legend.verticalAlign));
	}) : null;

	root = el("div", Object.assign({
		style: { position: "relative", display: "flex", flexDirection: "column", width: "100%", height: "100%", minWidth: "0" }
	}, rest, {
		class: cn("recharts-wrapper", own.class)
	}), tooltipNode, legendWrapper, svg);

	refreshers.set(root, () => { meta.version += 1; });

	const measureSurface = () => {
		const rect = svg.getBoundingClientRect();

		if(rect.width > 0 && rect.height > 0 && (rect.width !== surface.width || rect.height !== surface.height)) {
			surface.width = rect.width;
			surface.height = rect.height;
		}
	};

	if(typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(measureSurface);

		observer.observe(svg);
		onDispose(() => observer.disconnect());
	}

	// Shown once the box has a size; then measured, and the legend and
	// tooltip re-read the config they could not find before.
	const marker = when(() => box.width > 0 && box.height > 0, () => {
		requestAnimationFrame(() => {
			measureSurface();
			meta.version += 1;
		});

		return root;
	});

	polarMounts.set(marker, (node) => {
		box.attached = true;

		const measureBox = () => {
			const rect = node.getBoundingClientRect();

			box.width = rect.width;
			box.height = rect.height;
		};

		if(typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(measureBox);

			observer.observe(node);
			onDispose(() => observer.disconnect());
		}

		requestAnimationFrame(measureBox);
	});

	// Outside a ChartContainer there is no box to wait for.
	requestAnimationFrame(() => {
		if(!box.attached) {
			box.width = INITIAL.width;
			box.height = INITIAL.height;
		}
	});

	return marker;
};

/** `PieChart(props?, ChartTooltip(…), ChartLegend(…), Pie(…))` */
export const PieChart = makePolarChart("pie");

/** `RadarChart({ data, outerRadius }, PolarGrid(), PolarAngleAxis({ dataKey }), Radar({ dataKey }))` */
export const RadarChart = makePolarChart("radar");

/** `RadialBarChart({ data, innerRadius, outerRadius, startAngle, endAngle, barSize }, RadialBar({ dataKey }))` */
export const RadialBarChart = makePolarChart("radialbar");
