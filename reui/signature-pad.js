/**
 * reui/signature-pad.js — SignaturePad: pressure and velocity ink drawn with
 * a mouse, a finger or a stylus, with undo and redo, a native form field and
 * PNG, JPEG, SVG or JSON export.
 *
 *   SignaturePad({ onValueChange: (strokes) => … },
 *     SignaturePadArea({ variant: "muted", class: "h-60" },
 *       SignaturePadGuide(),
 *       SignaturePadPlaceholder(),
 *       SignaturePadControls({ position: "bottom-end" }, SignaturePadUndo(), SignaturePadClear())))
 *
 * The value is an array of strokes (`{ points: [[x, y, size], …], color? }`):
 * `value` (array, thunk, or `[state, "key"]`), `defaultValue`,
 * `onValueChange` (once per finished stroke, and on clear, undo and redo).
 * `setApi(api)` hands back the pad's API (as Carousel's does); `apiRef` (a
 * function or a `{ current }` box) is kept as an alias of it.
 * Ported from ReUI (https://reui.io/docs/components/signature-pad, MIT, Keenthemes).
 */

import { el, state, effect, batch, when, list, onDispose, renderable } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, part, variants, cn, controllable, read, uid } from "../utils/index.js";
import { BrushCleaningIcon, Undo2Icon, Redo2Icon, SaveIcon } from "../icons/index.js";

const HISTORY_LIMIT = 100;
/* Past ~100 degrees the averaged tangent flips and the outline pinches, so a
   stroke is split there and each piece gets its own round caps. */
const CORNER_COS = -0.17;

const AREA_BASE_CLASS = "relative h-40 w-full overflow-hidden border text-foreground outline-none touch-none select-none [-webkit-touch-callout:none] cursor-crosshair data-disabled:cursor-not-allowed data-disabled:opacity-50 data-readonly:cursor-default";

const AREA_STATE_CLASS = "focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-md transition-[color,box-shadow] focus-visible:ring-3 aria-invalid:ring-3";

const AREA_VARIANT_CLASS = {
	default: "border-input bg-transparent dark:bg-input/30 shadow-xs",
	muted: "border-border bg-muted/50",
	ghost: "border-transparent bg-transparent"
};

const CONTROLS_POSITION_CLASS = {
	"top-start": "top-2 start-2",
	"top-end": "top-2 end-2",
	"bottom-start": "bottom-2 start-2",
	"bottom-end": "bottom-2 end-2"
};

/**
 * The button the pad's controls are built on. Their `data-slot` is ReUI's
 * own (signature-pad-clear…), so they carry ReUI's base-vega button classes
 * verbatim rather than the stock new-york Button's.
 */
export const signaturePadButtonVariants = variants(
	"group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default: "bg-primary text-primary-foreground hover:bg-primary/80",
				outline: "border-border bg-background shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
				secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
				ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
				destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
				link: "text-primary underline-offset-4 hover:underline"
			},
			size: {
				default: "h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
				xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
				sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
				lg: "h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
				icon: "size-9",
				"icon-xs": "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
				"icon-sm": "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md",
				"icon-lg": "size-10"
			}
		},
		defaultVariants: {
			variant: "default",
			size: "default"
		}
	}
);

/* ---------------------------------------------------------------- geometry */

const round = (value) => Math.round(value * 100) / 100;
const pair = (x, y) => `${round(x)} ${round(y)}`;

const circlePath = (x, y, r) => {
	const radius = round(Math.max(r, 0.25));

	return `M${pair(x - radius, y)}a${radius} ${radius} 0 1 0 ${round(radius * 2)} 0a${radius} ${radius} 0 1 0 ${round(-radius * 2)} 0Z`;
};

/* The left and right offsets of every point, along the averaged tangent. */
const offsets = (points, from, to) => {
	return points.slice(from, to + 1).reduce((acc, point, offset) => {
		const index = from + offset;
		const [ax, ay] = points[Math.max(index - 1, from)];
		const [bx, by] = points[Math.min(index + 1, to)];
		const length = Math.hypot(bx - ax, by - ay);
		const normal = length > 1e-6 ? [-(by - ay) / length, (bx - ax) / length] : acc.normal;
		const r = point[2] / 2;

		return {
			normal,
			left: acc.left.concat([[point[0] + normal[0] * r, point[1] + normal[1] * r]]),
			right: acc.right.concat([[point[0] - normal[0] * r, point[1] - normal[1] * r]])
		};
	}, { normal: [0, 1], left: [], right: [] });
};

/**
 * One filled outline: the left offset forward, a round cap, the right offset
 * back, a round cap. Every arc sweeps the same way as the outline itself, so
 * overlapping pieces and self-crossing loops add up under `nonzero` fill.
 */
const outlinePath = (points, from, to) => {
	const [startX, startY, startSize] = points[from];

	if(from === to) {
		return circlePath(startX, startY, startSize / 2);
	}

	const { left, right } = offsets(points, from, to);
	const last = left.length - 1;
	const endRadius = round(points[to][2] / 2);
	const startRadius = round(startSize / 2);
	const forward = left.slice(1, last).map(([x, y], offset) => {
		const next = left[offset + 2];

		return `Q${pair(x, y)} ${pair((x + next[0]) / 2, (y + next[1]) / 2)}`;
	}).join("");
	const back = right.slice(1, last).reverse().map(([x, y], offset) => {
		const previous = right[last - 1 - offset - 1];

		return `Q${pair(x, y)} ${pair((x + previous[0]) / 2, (y + previous[1]) / 2)}`;
	}).join("");

	return `M${pair(...left[0])}${forward}L${pair(...left[last])}A${endRadius} ${endRadius} 0 0 0 ${pair(...right[last])}${back}L${pair(...right[0])}A${startRadius} ${startRadius} 0 0 0 ${pair(...left[0])}Z`;
};

const isCorner = (a, b, c) => {
	const ux = b[0] - a[0];
	const uy = b[1] - a[1];
	const vx = c[0] - b[0];
	const vy = c[1] - b[1];
	const lengths = Math.hypot(ux, uy) * Math.hypot(vx, vy);

	return lengths > 0 && (ux * vx + uy * vy) / lengths < CORNER_COS;
};

/**
 * The SVG path data of one stroke's filled outline, shared by the pad and
 * every export.
 *
 * @param {{ points: Array<[number, number, number]> }} stroke
 * @returns {string}
 */
export const getSignaturePadStrokePath = (stroke) => {
	const points = stroke.points;

	if(points.length === 0) {
		return "";
	}

	const corners = points.slice(1, -1)
		.map((point, offset) => offset + 1)
		.filter((index) => isCorner(points[index - 1], points[index], points[index + 1]));
	const starts = [0].concat(corners);
	const ends = corners.concat([points.length - 1]);

	return starts.map((start, index) => outlinePath(points, start, ends[index])).join("");
};

/**
 * The ink's bounding box, stroke width included, or `null` when there is no ink.
 *
 * @param {Array} strokes
 * @returns {{ x: number, y: number, width: number, height: number }|null}
 */
export const getSignaturePadBounds = (strokes) => {
	const all = strokes.flatMap((stroke) => Array.from(stroke.points));

	if(all.length === 0) {
		return null;
	}

	const box = all.reduce((acc, [x, y, size]) => {
		const r = size / 2;

		return {
			minX: Math.min(acc.minX, x - r),
			minY: Math.min(acc.minY, y - r),
			maxX: Math.max(acc.maxX, x + r),
			maxY: Math.max(acc.maxY, y + r)
		};
	}, { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

	return { x: box.minX, y: box.minY, width: box.maxX - box.minX, height: box.maxY - box.minY };
};

/* ------------------------------------------------------------------ export */

const resolveFrame = (strokes, options) => {
	const width = options.width;
	const height = options.height;
	const padding = options.padding === undefined ? 8 : options.padding;
	const crop = options.crop === undefined ? true : options.crop;

	if(width !== undefined && height !== undefined) {
		return { x: 0, y: 0, width, height };
	}

	const bounds = getSignaturePadBounds(strokes);

	if(!bounds) {
		return { x: 0, y: 0, width: width === undefined ? 1 : width, height: height === undefined ? 1 : height };
	}

	if(!crop) {
		return {
			x: 0,
			y: 0,
			width: width === undefined ? Math.ceil(bounds.x + bounds.width + padding) : width,
			height: height === undefined ? Math.ceil(bounds.y + bounds.height + padding) : height
		};
	}

	/* Round the edges, not the size: flooring x and ceiling only the width
	   could leave the right and bottom edges up to 1px inside the ink. */
	const x = Math.floor(bounds.x - padding);
	const y = Math.floor(bounds.y - padding);

	return {
		x,
		y,
		width: Math.ceil(bounds.x + bounds.width + padding) - x,
		height: Math.ceil(bounds.y + bounds.height + padding) - y
	};
};

const escapeAttribute = (value) => value.replace(/[&"<>]/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * A standalone SVG document string.
 *
 * @param {Array} strokes
 * @param {object} [options] see `SignaturePadExportOptions` in the typings
 * @returns {string}
 */
export const signaturePadToSVG = (strokes, options = {}) => {
	const { x, y, width, height } = resolveFrame(strokes, options);
	const color = options.color === undefined ? "#000000" : options.color;
	const background = options.background
		? `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${escapeAttribute(options.background)}"/>`
		: "";
	const paths = strokes.map((stroke) => {
		const d = getSignaturePadStrokePath(stroke);

		return d ? `<path d="${d}" fill="${escapeAttribute(stroke.color === undefined ? color : stroke.color)}"/>` : "";
	}).join("");

	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}">${background}${paths}</svg>`;
};

const drawToCanvas = (strokes, options) => {
	const { x, y, width, height } = resolveFrame(strokes, options);
	const scale = options.scale === undefined ? 2 : options.scale;
	const canvas = document.createElement("canvas");

	canvas.width = Math.max(1, Math.round(width * scale));
	canvas.height = Math.max(1, Math.round(height * scale));

	const context = canvas.getContext ? canvas.getContext("2d") : null;

	if(!context) {
		return canvas;
	}

	context.scale(scale, scale);
	context.translate(-x, -y);

	/* JPEG has no alpha, so transparent ink would land on black. */
	const background = options.background === undefined ? (options.type === "image/jpeg" ? "#ffffff" : "") : options.background;

	if(background) {
		context.fillStyle = background;
		context.fillRect(x, y, width, height);
	}

	strokes.forEach((stroke) => {
		const d = getSignaturePadStrokePath(stroke);

		if(d) {
			context.fillStyle = stroke.color === undefined ? (options.color === undefined ? "#000000" : options.color) : stroke.color;
			context.fill(new Path2D(d));
		}
	});

	return canvas;
};

/**
 * A PNG data URL, or `options.type`. Browser only.
 *
 * @param {Array} strokes
 * @param {object} [options]
 * @returns {string}
 */
export const signaturePadToDataURL = (strokes, options = {}) => {
	return drawToCanvas(strokes, options).toDataURL(options.type || "image/png", options.quality);
};

/**
 * For uploads: a `Blob` skips the base64 inflation of a data URL. Browser only.
 *
 * @param {Array} strokes
 * @param {object} [options]
 * @returns {Promise<Blob|null>}
 */
export const signaturePadToBlob = (strokes, options = {}) => {
	return new Promise((resolve) => {
		drawToCanvas(strokes, options).toBlob(resolve, options.type || "image/png", options.quality);
	});
};

/**
 * One string per format, and `""` for an empty pad so a `required` field
 * fails. `png` and `jpeg` need a browser.
 *
 * @param {Array} strokes
 * @param {("png"|"jpeg"|"svg"|"json")} [format] default "svg"
 * @param {object} [options]
 * @returns {string}
 */
export const serializeSignaturePad = (strokes, format = "svg", options = {}) => {
	if(strokes.length === 0) {
		return "";
	}

	if(format === "json") {
		return JSON.stringify(strokes);
	}

	if(format === "svg") {
		return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(signaturePadToSVG(strokes, options))}`;
	}

	return signaturePadToDataURL(strokes, Object.assign({}, options, { type: format === "jpeg" ? "image/jpeg" : "image/png" }));
};

/* ----------------------------------------------------------------- context */

/** The pad's controller, read by every part. */
const SignaturePadContext = createContext(null);

/**
 * A child built against the pad once the place it was put in finds one.
 * Children are built before their parent, so the pad is not known yet. The
 * lookup starts from an anchor comment, so a part rendered through a
 * fragment (an array or a reactive child) still resolves once inserted.
 */
const withPad = (build) => ({
	[renderable]: (parent) => {
		const anchor = document.createComment("signature-pad");

		parent.appendChild(anchor);
		when(() => SignaturePadContext.read(anchor), (pad) => build(pad))[renderable](parent);
	}
});

/* Structural, not identity: stores hand back a deep copy of the value, and
   identity alone read every copy as an outside change and voided undo. First
   and last point are enough to tell a copy from a real edit. */
const sameStrokes = (a, b) => {
	if(a === b) {
		return true;
	}

	if(a.length !== b.length) {
		return false;
	}

	return a.every((stroke, index) => {
		const other = b[index];

		if(stroke === other) {
			return true;
		}

		const points = stroke.points;
		const last = points.length - 1;

		return stroke.color === other.color &&
			points.length === other.points.length &&
			(last < 0 || (points[0].join() === other.points[0].join() && points[last].join() === other.points[last].join()));
	});
};

const API_KEYS = ["strokes", "isEmpty", "isDrawing", "canUndo", "canRedo", "disabled", "readOnly"];

/**
 * The pad's API for code outside its parts (a form library, a toolbar
 * elsewhere). Members are getters, so reading one inside an effect tracks it.
 */
const publicApi = (pad) => {
	const api = {
		clear: pad.clear,
		undo: pad.undo,
		redo: pad.redo,
		focus: pad.focus,
		toSVG: pad.toSVG,
		toDataURL: pad.toDataURL,
		toBlob: pad.toBlob,
		serialize: pad.serialize
	};

	API_KEYS.forEach((key) => {
		Object.defineProperty(api, key, { enumerable: true, get: () => pad[key]() });
	});

	return api;
};

/**
 * The pad's API from inside its tree (`useSignaturePad(node)` in a custom
 * part), or `null` outside a SignaturePad.
 *
 * @param {Node} node
 * @returns {object|null}
 */
export const useSignaturePad = (node) => {
	const pad = SignaturePadContext.find(node).value;

	return pad ? pad.api : null;
};

/* -------------------------------------------------------------------- root */

const freeze = (strokes) => Object.freeze(strokes.slice());

/**
 * SignaturePad root: holds the strokes, the undo history and the ink settings.
 *
 * @param {object} [props]
 * @param {Array|Function} [props.value] strokes (array, thunk, or [state, key])
 * @param {Array} [props.defaultValue] initial strokes when uncontrolled; a form reset restores them
 * @param {Function} [props.onValueChange] (strokes) => void, per finished stroke, clear, undo, redo
 * @param {Function} [props.onStrokeStart] ({ pointerType }) => void
 * @param {Function} [props.onStrokeEnd] (stroke) => void
 * @param {Function} [props.setApi] (api) => void — receives the pad's API
 * @param {Function|object} [props.apiRef] alias of setApi: called with (or `.current` set to) the API
 * @param {string|Function} [props.color] ink color; unset, the ink follows `currentColor`
 * @param {number|Function} [props.minWidth] ink diameter range in CSS pixels (default 0.8)
 * @param {number|Function} [props.maxWidth] (default 3.2)
 * @param {number} [props.smoothing] 0 is raw input (default 0.5)
 * @param {("auto"|"pressure"|"velocity")} [props.sizing]
 * @param {Array|Function} [props.pointerTypes] accept only these, e.g. ["pen"]
 * @param {boolean|Function} [props.disabled]
 * @param {boolean|Function} [props.readOnly]
 * @param {string} [props.name] submits the signature with a native form
 * @param {string} [props.form]
 * @param {boolean} [props.required]
 * @param {("png"|"jpeg"|"svg"|"json")} [props.format] what the form field carries (default svg)
 */
export const SignaturePad = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, [
		"class", "value", "defaultValue", "onValueChange", "onStrokeStart", "onStrokeEnd", "setApi", "apiRef",
		"color", "minWidth", "maxWidth", "smoothing", "sizing", "pointerTypes", "disabled", "readOnly", "readonly",
		"name", "form", "required", "format"
	]);
	const initialValue = freeze(own.defaultValue || []);
	const strokes = controllable(own.value, initialValue, own.onValueChange);
	const history = state({ past: Object.freeze([]), future: Object.freeze([]), present: strokes.get() });
	const local = state({ drawing: false });
	const areaBox = { node: null };

	const current = () => strokes.get() || [];
	const synced = () => sameStrokes(history.present, current());
	const past = () => (synced() ? history.past : []);
	const future = () => (synced() ? history.future : []);
	const flag = (value) => Boolean(read(value));
	const disabled = () => flag(own.disabled);
	const readOnly = () => flag(own.readOnly === undefined ? own.readonly : own.readOnly);
	const minWidth = () => {
		const value = read(own.minWidth);

		return value === undefined ? 0.8 : value;
	};

	const setStrokes = (next, nextHistory) => batch(() => {
		history.past = nextHistory.past;
		history.future = nextHistory.future;
		history.present = nextHistory.present;
		strokes.set(next);
	});

	const commit = (next) => {
		const frozen = freeze(next);

		setStrokes(frozen, {
			past: Object.freeze(past().concat([current()]).slice(-HISTORY_LIMIT)),
			future: Object.freeze([]),
			present: frozen
		});
	};

	/* With `crop: false` and no size, an export frames the area as rendered. */
	const withAreaFrame = (options = {}) => {
		const area = areaBox.node;

		if(options.crop !== false || !area) {
			return options;
		}

		return Object.assign({}, options, {
			width: options.width === undefined ? area.clientWidth : options.width,
			height: options.height === undefined ? area.clientHeight : options.height
		});
	};

	const pad = {
		strokes: current,
		isEmpty: () => current().length === 0,
		isDrawing: () => local.drawing,
		canUndo: () => past().length > 0,
		canRedo: () => future().length > 0,
		undoDepth: () => past().length,
		redoDepth: () => future().length,
		disabled,
		readOnly,
		interactive: () => !disabled() && !readOnly(),
		color: () => read(own.color),
		minWidth,
		maxWidth: () => {
			const value = read(own.maxWidth);

			return Math.max(minWidth(), value === undefined ? 3.2 : value);
		},
		smoothing: () => Math.min(Math.max(own.smoothing === undefined ? 0.5 : read(own.smoothing), 0), 1),
		sizing: () => read(own.sizing) || "auto",
		pointerTypes: () => read(own.pointerTypes),
		name: () => read(own.name),
		form: () => read(own.form),
		required: () => flag(own.required),
		format: () => read(own.format) || "svg",
		clear: () => {
			if(current().length > 0) {
				commit([]);
			}
		},
		undo: () => {
			const list = past();
			const previous = list[list.length - 1];

			if(!previous) {
				return;
			}

			setStrokes(previous, {
				past: Object.freeze(list.slice(0, -1)),
				future: Object.freeze([current()].concat(future())),
				present: previous
			});
		},
		redo: () => {
			const list = future();
			const next = list[0];

			if(!next) {
				return;
			}

			setStrokes(next, {
				past: Object.freeze(past().concat([current()])),
				future: Object.freeze(list.slice(1)),
				present: next
			});
		},
		focus: () => {
			if(areaBox.node) {
				areaBox.node.focus({ preventScroll: true });
			}
		},
		toSVG: (options) => signaturePadToSVG(current(), withAreaFrame(options)),
		toDataURL: (options) => signaturePadToDataURL(current(), withAreaFrame(options)),
		toBlob: (options) => signaturePadToBlob(current(), withAreaFrame(options)),
		serialize: (format, options) => serializeSignaturePad(current(), format, withAreaFrame(options)),
		setArea: (node) => {
			areaBox.node = node;
		},
		setDrawing: (drawing) => {
			local.drawing = drawing;
		},
		commitStroke: (stroke) => {
			commit(current().concat([stroke]));

			if(own.onStrokeEnd) {
				own.onStrokeEnd(stroke);
			}
		},
		resetToDefault: () => {
			if(!sameStrokes(current(), initialValue)) {
				commit(initialValue);
			}
		},
		strokeStart: (details) => {
			if(own.onStrokeStart) {
				own.onStrokeStart(details);
			}
		}
	};

	pad.api = publicApi(pad);

	if(own.setApi) {
		own.setApi(pad.api);
	}

	if(typeof own.apiRef === "function") {
		own.apiRef(pad.api);
	} else if(own.apiRef && typeof own.apiRef === "object") {
		own.apiRef.current = pad.api;
	}

	const root = el("div", Object.assign({
		"data-slot": "signature-pad",
		"data-empty": () => (pad.isEmpty() ? "true" : null),
		"data-drawing": () => (pad.isDrawing() ? "true" : null),
		"data-disabled": () => (disabled() ? "true" : null),
		"data-readonly": () => (readOnly() ? "true" : null)
	}, rest, {
		class: cn("flex w-full flex-col gap-2", own.class)
	}), ...children);

	return SignaturePadContext.provide(root, pad);
};

/* -------------------------------------------------------------------- area */

/* Strokes are immutable, so a stroke object keys its <path>; the same object
   twice in a value gets one row per occurrence. `ids` is the area's own
   stroke → number map (weak, so undone strokes are not kept alive). */
const keyedStrokes = (ids, strokes) => {
	const seen = new Map();

	return strokes.map((stroke) => {
		if(!ids.map.has(stroke)) {
			ids.next += 1;
			ids.map.set(stroke, ids.next);
		}

		const id = ids.map.get(stroke);
		const occurrence = (seen.get(id) || 0) + 1;

		seen.set(id, occurrence);

		return { key: `${id}:${occurrence}`, stroke };
	});
};

/**
 * The drawing surface. Children are overlays (a guide, a placeholder, pinned
 * controls) and must be `pointer-events-none` unless they are controls: a
 * stroke only starts on the area itself.
 *
 * @param {object} [props]
 * @param {("default"|"muted"|"ghost")} [props.variant]
 */
export const SignaturePadArea = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "aria-describedby"]);
	const variant = own.variant || "default";
	const statusId = uid("signature-pad-status");
	const labelled = rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
	const live = { stroke: null, frame: 0 };
	const livePath = el("path", {});
	const strokeIds = { map: new WeakMap(), next: 0 };
	const padOf = (node) => SignaturePadContext.find(node).value;

	/* Two text nodes, as React writes `{a}{b}`. */
	const status = withPad((pad) => el("span", { id: statusId, class: "sr-only" },
		() => (pad.isEmpty() ? "Empty" : "Signed"),
		() => (pad.readOnly() ? ", read only" : "")));

	const canvas = withPad((pad) => el("svg", {
		"data-slot": "signature-pad-canvas",
		"aria-hidden": "true",
		class: "pointer-events-none absolute inset-0 size-full overflow-visible"
	}, list(() => keyedStrokes(strokeIds, pad.strokes()), (entry) => entry.key, (entry) => el("path", {
		"data-slot": "signature-pad-stroke",
		d: getSignaturePadStrokePath(entry.stroke),
		fill: entry.stroke.color === undefined ? "currentColor" : entry.stroke.color
	})), livePath));

	const field = withPad((pad) => when(() => pad.name(), () => {
		const input = el("input", {
			type: "text",
			name: () => pad.name(),
			form: () => pad.form() || null,
			required: () => pad.required(),
			disabled: () => pad.disabled(),
			tabindex: "-1",
			"aria-hidden": "true",
			class: "pointer-events-none absolute bottom-0 left-1/2 size-px opacity-0"
		});

		/* Set imperatively: a PNG needs a canvas, which only exists in the browser. */
		effect(() => {
			input.value = serializeSignaturePad(pad.strokes(), pad.format());
		});

		/* A failed `required` check focuses this input; hand that to the pad. */
		input.addEventListener("focus", () => pad.focus());

		/* The restore waits a task, like a native reset's default action,
		   because any listener may still cancel it. */
		const timers = [];
		const onReset = (event) => {
			if(event.target !== input.form) {
				return;
			}

			timers.push(setTimeout(() => {
				if(!event.defaultPrevented) {
					pad.resetToDefault();
				}
			}));
		};

		document.addEventListener("reset", onReset, true);
		onDispose(() => {
			document.removeEventListener("reset", onReset, true);
			timers.forEach(clearTimeout);
		});

		return input;
	}));

	const area = el("div", Object.assign({
		role: "application",
		"aria-roledescription": "signature pad",
		"aria-label": labelled ? undefined : "Signature pad",
		"aria-describedby": own["aria-describedby"] ? () => `${read(own["aria-describedby"])} ${statusId}` : statusId,
		"data-slot": "signature-pad-area",
		"data-variant": variant
	}, rest, {
		class: cn(AREA_BASE_CLASS, AREA_STATE_CLASS, AREA_VARIANT_CLASS[variant], own.class)
	}), ...children, status, canvas, field);

	const paint = () => {
		live.frame = 0;
		livePath.setAttribute("d", live.stroke ? getSignaturePadStrokePath({ points: live.stroke.points }) : "");
	};

	const schedulePaint = () => {
		if(!live.frame) {
			live.frame = requestAnimationFrame(paint);
		}
	};

	const addSample = (pad, stroke, sample) => {
		const x = (sample.clientX - stroke.left) * stroke.scaleX;
		const y = (sample.clientY - stroke.top) * stroke.scaleY;
		const minWidth = pad.minWidth();
		const maxWidth = pad.maxWidth();
		const sizing = pad.sizing();
		const usePressure = sizing === "pressure" || (sizing === "auto" && stroke.pointerType === "pen");
		const pressed = minWidth + (maxWidth - minWidth) * Math.min(sample.pressure, 1);
		const previous = stroke.points[stroke.points.length - 1];

		stroke.rawX = x;
		stroke.rawY = y;

		if(!previous) {
			/* A pen at rest is slow, so it starts near full width. */
			stroke.size = usePressure ? pressed : minWidth + (maxWidth - minWidth) * 0.8;
			stroke.time = sample.timeStamp;
			stroke.points.push([round(x), round(y), round(stroke.size)]);

			return;
		}

		/* Streamline: each point moves only part of the way toward the pointer. */
		const follow = 1 - pad.smoothing() * 0.85;
		const sx = previous[0] + (x - previous[0]) * follow;
		const sy = previous[1] + (y - previous[1]) * follow;
		const distance = Math.hypot(sx - previous[0], sy - previous[1]);

		if(distance < 0.75) {
			return;
		}

		const speed = distance / Math.max(sample.timeStamp - stroke.time, 1);

		stroke.velocity = stroke.velocity * 0.3 + speed * 0.7;
		stroke.time = sample.timeStamp;

		const target = usePressure ? pressed : Math.max(maxWidth / (stroke.velocity + 1), minWidth);

		stroke.size += (target - stroke.size) * 0.35;
		stroke.points.push([round(sx), round(sy), round(stroke.size)]);
	};

	/* `commit: false` discards: a pointercancel is the platform taking the
	   pointer back, often a rejected palm. */
	const finish = (pointerId, commit) => {
		const stroke = live.stroke;
		const pad = padOf(area);

		if(!stroke || stroke.pointerId !== pointerId || !pad) {
			return;
		}

		live.stroke = null;
		cancelAnimationFrame(live.frame);
		live.frame = 0;
		livePath.setAttribute("d", "");
		pad.setDrawing(false);

		if(!commit) {
			return;
		}

		const last = stroke.points[stroke.points.length - 1];

		if(last && Math.hypot(stroke.rawX - last[0], stroke.rawY - last[1]) >= 0.5) {
			stroke.points.push([round(stroke.rawX), round(stroke.rawY), round(stroke.size)]);
		}

		const points = Object.freeze(stroke.points.map((point) => Object.freeze(point)));
		const color = pad.color();

		pad.commitStroke(Object.freeze(color === undefined || color === null ? { points } : { points, color }));
	};

	area.addEventListener("pointerdown", (event) => {
		const pad = padOf(area);
		const pointerType = event.pointerType;
		const accepted = pad && pad.pointerTypes();

		if(!pad || event.defaultPrevented || !pad.interactive() || event.target !== area || !event.isPrimary ||
			(pointerType === "mouse" && event.button !== 0) || (accepted && !accepted.includes(pointerType))) {
			return;
		}

		/* A pen landing mid-stroke means the touch stroke was a resting palm. */
		if(live.stroke) {
			if(live.stroke.pointerType !== "touch" || pointerType !== "pen") {
				return;
			}

			live.stroke = null;
		}

		/* No preventDefault: the native mousedown focuses the area without
		   `:focus-visible`. */
		try {
			area.setPointerCapture(event.pointerId);
		} catch(error) {
			/* Only a pointer that is no longer active refuses capture. */
		}

		const rect = area.getBoundingClientRect();
		const stroke = {
			pointerId: event.pointerId,
			pointerType,
			points: [],
			/* The ink layer starts inside the border, and a transformed ancestor
			   scales the rect but not the coordinate space. */
			left: rect.left + area.clientLeft * (rect.width / area.offsetWidth || 1),
			top: rect.top + area.clientTop * (rect.height / area.offsetHeight || 1),
			scaleX: rect.width ? area.offsetWidth / rect.width : 1,
			scaleY: rect.height ? area.offsetHeight / rect.height : 1,
			time: event.timeStamp,
			velocity: 0,
			size: 0,
			rawX: 0,
			rawY: 0
		};

		live.stroke = stroke;
		addSample(pad, stroke, event);
		schedulePaint();
		pad.setDrawing(true);
		pad.strokeStart({ pointerType });
	});

	area.addEventListener("pointermove", (event) => {
		const stroke = live.stroke;
		const pad = padOf(area);

		if(!stroke || stroke.pointerId !== event.pointerId || !pad) {
			return;
		}

		/* A fast pen reports several samples per frame; the coalesced list
		   keeps curves round instead of cutting across them. */
		const samples = event.getCoalescedEvents ? event.getCoalescedEvents() : [];

		(samples.length ? samples : [event]).forEach((sample) => addSample(pad, stroke, sample));
		schedulePaint();
	});

	area.addEventListener("pointerup", (event) => finish(event.pointerId, true));
	area.addEventListener("pointercancel", (event) => finish(event.pointerId, false));
	area.addEventListener("lostpointercapture", (event) => finish(event.pointerId, true));
	area.addEventListener("contextmenu", (event) => {
		/* A long press on touch opens the context menu mid-stroke. */
		if(live.stroke) {
			event.preventDefault();
		}
	});

	area.addEventListener("keydown", (event) => {
		const pad = padOf(area);

		if(!pad || event.defaultPrevented || !pad.interactive()) {
			return;
		}

		if(!(event.metaKey || event.ctrlKey) || event.altKey) {
			return;
		}

		/* The physical key when the layout types no Latin letter. */
		const typed = event.key.toLowerCase();
		const key = /^[a-z]$/.test(typed) ? typed : event.code.replace(/^Key/, "").toLowerCase();
		/* Pressed on a pinned control, the action may disable that control,
		   and focus would fall to <body>; it moves to the area instead. */
		const fromControl = event.target !== area;

		if(key === "z" && !event.shiftKey && pad.canUndo()) {
			event.preventDefault();
			pad.undo();

			if(fromControl) {
				pad.focus();
			}
		} else if((key === "y" || (key === "z" && event.shiftKey)) && pad.canRedo()) {
			event.preventDefault();
			pad.redo();

			if(fromControl) {
				pad.focus();
			}
		}
	});

	onDispose(() => cancelAnimationFrame(live.frame));

	return SignaturePadContext.watch(area, (pad, node) => {
		if(!pad) {
			return;
		}

		pad.setArea(node);

		const color = pad.color();
		const set = (name, value) => {
			if(value === null) {
				node.removeAttribute(name);
			} else {
				node.setAttribute(name, value);
			}
		};

		livePath.setAttribute("fill", color === undefined || color === null ? "currentColor" : color);
		set("aria-disabled", pad.disabled() ? "true" : null);
		set("tabindex", pad.interactive() ? "0" : "-1");
		set("data-empty", pad.isEmpty() ? "true" : null);
		set("data-drawing", pad.isDrawing() ? "true" : null);
		set("data-disabled", pad.disabled() ? "true" : null);
		set("data-readonly", pad.readOnly() ? "true" : null);
	});
};

/* ---------------------------------------------------------------- overlays */

const GUIDE_CROSS = () => el("svg", {
	viewBox: "0 0 12 12",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "1.5",
	"stroke-linecap": "round",
	class: "size-3"
}, el("path", { d: "M2 2l8 8M10 2l-8 8" }));

/** A dashed signing line with a cross at its start. Children replace the cross. */
export const SignaturePadGuide = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("div", Object.assign({ "data-slot": "signature-pad-guide", "aria-hidden": "true" }, rest, {
		class: cn("text-muted-foreground border-muted-foreground/40 pointer-events-none absolute inset-x-6 bottom-8 flex items-end gap-2 border-b border-dashed pb-1.5 text-xs", own.class)
	}), ...(children.length ? children : [GUIDE_CROSS()]));
};

/** Shown only while the pad is empty and nobody is drawing. Defaults to "Sign here". */
export const SignaturePadPlaceholder = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return withPad((pad) => when(() => pad.isEmpty() && !pad.isDrawing(), () => el("div", Object.assign({
		"data-slot": "signature-pad-placeholder",
		"aria-hidden": "true"
	}, rest, {
		class: cn("text-muted-foreground pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center text-sm", own.class)
	}), ...(children.length ? children : ["Sign here"]))));
};

const INSET_TOKEN = /^-?(top|bottom|start|end)-/;

/**
 * Drops the corner's inset tokens a caller's class sets again (`end-1` over
 * `end-2`), as tailwind-merge does.
 * TODO(merge.js): utils/merge.js has no `start-*` / `end-*` groups; with them
 * this goes away.
 */
const withoutOverriddenInsets = (base, classes) => {
	if(typeof classes !== "string") {
		return base;
	}

	const sides = classes.split(/\s+/).map((token) => INSET_TOKEN.exec(token)).filter(Boolean).map((match) => match[1]);

	return base.split(" ").filter((token) => !sides.includes(INSET_TOKEN.exec(token)[1])).join(" ");
};

/**
 * Pins a group of controls to a corner of the area, above the ink.
 * `position`: "top-start" | "top-end" (default) | "bottom-start" | "bottom-end".
 */
export const SignaturePadControls = part("div", "signature-pad-controls", (own) => {
	const position = own.position || "top-end";

	return cn("absolute z-10 flex items-center gap-1", withoutOverriddenInsets(CONTROLS_POSITION_CLASS[position], own.class), own.class);
}, {
	own: ["position"],
	data: (own) => ({ "data-position": own.position || "top-end" })
});

/* ---------------------------------------------------------------- controls */

/**
 * One pad control: an outline icon-sm button by default that takes text as
 * children. `isDisabled(pad)` and `action(pad)` are the control's own.
 */
const control = (slot, label, icon, isDisabled, action, extraKeys = []) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "size", "disabled", "onclick", "onClick"].concat(extraKeys));
	const variant = own.variant || "outline";
	const size = own.size || "icon-sm";
	const onclick = own.onclick || own.onClick;
	const content = children.length ? children : [icon({ "aria-hidden": "true" })];

	const node = el("button", Object.assign({
		type: "button",
		"data-slot": slot,
		"aria-label": children.length ? undefined : label,
		"data-variant": variant,
		"data-size": size
	}, rest, {
		class: signaturePadButtonVariants({ variant, size, class: own.class })
	}), ...content);

	node.addEventListener("click", (event) => {
		if(onclick) {
			onclick(event);
		}

		const pad = SignaturePadContext.find(node).value;

		if(event.defaultPrevented || !pad) {
			return;
		}

		action(pad, own);
	});

	return SignaturePadContext.watch(node, (pad) => {
		const off = Boolean(read(own.disabled)) || (pad ? isDisabled(pad) : false);

		node.disabled = off;
	});
};

/** Clears the pad, then hands focus to the area. Disabled while empty. */
export const SignaturePadClear = control("signature-pad-clear", "Clear signature", BrushCleaningIcon,
	(pad) => pad.isEmpty() || pad.disabled() || pad.readOnly(),
	(pad) => {
		pad.clear();
		pad.focus();
	});

/** Undoes the last change; at the start of history focus moves to the area. */
export const SignaturePadUndo = control("signature-pad-undo", "Undo", Undo2Icon,
	(pad) => !pad.canUndo() || pad.disabled() || pad.readOnly(),
	(pad) => {
		const depth = pad.undoDepth();

		pad.undo();

		if(depth === 1) {
			pad.focus();
		}
	});

/** Redoes the last undone change. */
export const SignaturePadRedo = control("signature-pad-redo", "Redo", Redo2Icon,
	(pad) => !pad.canRedo() || pad.disabled() || pad.readOnly(),
	(pad) => {
		const depth = pad.redoDepth();

		pad.redo();

		if(depth === 1) {
			pad.focus();
		}
	});

/**
 * Serializes the pad and hands the result to `onSave(value, strokes)`.
 * `format` (default "png") and `options` as for `serializeSignaturePad`.
 */
export const SignaturePadSave = control("signature-pad-save", "Save signature", SaveIcon,
	(pad) => pad.isEmpty() || pad.disabled(),
	(pad, own) => {
		if(own.onSave) {
			own.onSave(pad.serialize(own.format || "png", own.options), pad.strokes());
		}
	},
	["format", "options", "onSave"]);

/* ----------------------------------------------------------------- preview */

/**
 * Saved strokes as an inline SVG cropped to the ink, for lists, receipts and
 * documents. Needs no SignaturePad around it. `strokes` may be a thunk; the
 * preview renders nothing while there are none.
 *
 * @param {object} props
 * @param {Array|Function} props.strokes
 * @param {number} [props.padding] default 4
 * @param {string} [props.color] ink for strokes without their own (default currentColor)
 */
export const SignaturePadPreview = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "strokes", "padding", "color"]);
	const padding = own.padding === undefined ? 4 : own.padding;

	const build = (strokes) => {
		const { x, y, width, height } = resolveFrame(strokes, { padding });

		return el("svg", Object.assign({
			"data-slot": "signature-pad-preview",
			role: "img",
			"aria-label": "Signature",
			viewBox: `${x} ${y} ${width} ${height}`,
			width: String(width),
			height: String(height)
		}, rest, {
			class: cn("text-foreground h-auto max-w-full", own.class)
		}), ...strokes.map((stroke) => el("path", {
			d: getSignaturePadStrokePath(stroke),
			fill: stroke.color === undefined ? (read(own.color) || "currentColor") : stroke.color
		})));
	};

	if(typeof own.strokes === "function") {
		return when(() => {
			const strokes = own.strokes() || [];

			return strokes.length ? strokes : null;
		}, build);
	}

	const strokes = own.strokes || [];

	return strokes.length ? build(strokes) : null;
};
