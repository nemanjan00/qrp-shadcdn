/**
 * reui/time-picker.js — TimePicker: a time of day picked from scrolling
 * hour, minute, second and AM/PM columns, in a popover or inline.
 *
 *   TimePicker({ value: [s, "time"], minuteStep: 15 })          // trigger + popover
 *   TimePicker({ value: () => s.time, onValueChange }, TimePickerPanel())   // inline
 *   TimePicker({ … }, TimePickerInput(), TimePickerContent({ align: "end" }))
 *
 * The value is `HH:mm` (or `HH:mm:ss` at `second` granularity) in 24-hour
 * time, or `null`: `value` (string, thunk, or `[state, "key"]`),
 * `defaultValue`, `onValueChange`. `hourCycle: 12 | 24` only changes the
 * display. `min`/`max` (an overnight window when `min` is after `max`),
 * `hourStep`/`minuteStep`/`secondStep` and `isTimeDisabled(value, time)`
 * limit what can be chosen. `requireConfirm` keeps picks a draft until OK.
 * Ported from ReUI (https://reui.io/docs/components/time-picker, MIT, Keenthemes).
 */

import { el, state, effect, derive, batch, when, list, mount, onChange, onDispose, untracked, renderable } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, controllable, read, uid } from "../utils/index.js";
import { Button } from "../components/button.js";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../components/input-group.js";
import { Popover, PopoverTrigger, PopoverContent } from "../components/popover.js";
import { ClockIcon } from "../icons/index.js";

/* -------------------------------------------------------------------- i18n */

export const DEFAULT_TIME_PICKER_I18N = Object.freeze({
	labels: Object.freeze({
		placeholder: "Select time",
		hour: "Hour",
		minute: "Minute",
		second: "Second",
		period: "AM/PM",
		am: "AM",
		pm: "PM",
		now: "Now",
		clear: "Clear",
		confirm: "OK",
		panelLabel: "Choose time",
		openPicker: "Open time picker"
	}),
	functions: Object.freeze({
		formatSegment: (value) => String(value).padStart(2, "0"),
		formatValue: (time, context) => {
			const hour = context.hourCycle === 12 ? time.hour % 12 || 12 : time.hour;
			const seconds = context.granularity === "second" ? `:${context.formatSegment(time.second, "second")}` : "";
			const text = `${context.formatSegment(hour, "hour")}:${context.formatSegment(time.minute, "minute")}${seconds}`;

			if(context.hourCycle === 24) {
				return text;
			}

			const period = time.hour < 12 ? context.labels.am : context.labels.pm;

			return context.periodPosition === "start" ? `${period} ${text}` : `${text} ${period}`;
		}
	})
});

/**
 * Merges per section, so an override can carry one key without restating the rest.
 *
 * @param {{ labels?: object, functions?: object }} [overrides]
 * @returns {{ labels: object, functions: object }}
 */
export const mergeTimePickerI18n = (overrides) => {
	if(!overrides || (!overrides.labels && !overrides.functions)) {
		return DEFAULT_TIME_PICKER_I18N;
	}

	return {
		labels: Object.assign({}, DEFAULT_TIME_PICKER_I18N.labels, overrides.labels),
		functions: Object.assign({}, DEFAULT_TIME_PICKER_I18N.functions, overrides.functions)
	};
};

/* ------------------------------------------------------------------ values */

const pad = (value) => String(value).padStart(2, "0");
const toSeconds = (time) => time.hour * 3600 + time.minute * 60 + time.second;
const periodOf = (hour) => (hour < 12 ? "am" : "pm");
const sameTime = (a, b) => a === b || (Boolean(a) && Boolean(b) && toSeconds(a) === toSeconds(b));

/**
 * Reads the value format, the one `<input type="time">` uses: `HH:mm` or
 * `HH:mm:ss` in 24-hour time. Anything else, `""` and `24:00` included, is null.
 *
 * @param {string|null|undefined} value
 * @returns {{ hour: number, minute: number, second: number }|null}
 */
export const parseTimeValue = (value) => {
	const match = /^\s*(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*$/.exec(value || "");

	if(!match) {
		return null;
	}

	const time = { hour: Number(match[1]), minute: Number(match[2]), second: Number(match[3] || 0) };

	return time.hour < 24 && time.minute < 60 && time.second < 60 ? time : null;
};

/**
 * Writes the value format: `HH:mm`, or `HH:mm:ss` at `second` granularity.
 *
 * @param {{ hour: number, minute: number, second: number }} time
 * @param {("hour"|"minute"|"second")} [granularity]
 * @returns {string}
 */
export const formatTimeValue = (time, granularity = "minute") => {
	const value = `${pad(time.hour)}:${pad(time.minute)}`;

	return granularity === "second" ? `${value}:${pad(time.second)}` : value;
};

/* NFKC folds full-width digits and colons; Arabic-Indic and Persian digits
   need their own map. */
const normalizeTyped = (text) => text
	.normalize("NFKC")
	.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
	.replace(/[\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
	.replace(/[\u00a0\u202f]/g, " ")
	.toLowerCase();

/* Packed digits: 930, 0930, 93015, 093015. */
const unpack = (digits) => {
	const hourLength = digits.length % 2 === 1 ? 1 : 2;
	const rest = digits.slice(hourLength).match(/.{1,2}/g) || [];

	return [digits.slice(0, hourLength)].concat(rest);
};

/**
 * Reads what a person types: `9`, `930`, `0930`, `9:30`, `14.30`, `14h30`,
 * `2:30 pm`, `2p`, a localized period on either side, and full-width,
 * Arabic-Indic or Persian digits. A 12-hour time typed without a period
 * takes `options.period`.
 *
 * @param {string} text
 * @param {object} [options]
 * @param {(12|24)} [options.hourCycle]
 * @param {("am"|"pm")} [options.period]
 * @param {{ am: string, pm: string }} [options.labels]
 * @returns {{ hour: number, minute: number, second: number }|null}
 */
export const parseTimeInput = (text, options = {}) => {
	const labels = options.labels || DEFAULT_TIME_PICKER_I18N.labels;
	const normalized = normalizeTyped(text).trim();
	/* Localized labels first: a lone "a" would also match inside "am". */
	const labelled = [[labels.pm, "pm"], [labels.am, "am"]]
		.map(([label, value]) => [normalizeTyped(label).trim(), value])
		.find(([needle]) => needle && normalized.includes(needle));
	const afterLabel = labelled ? normalized.replace(labelled[0], " ").trim() : normalized;
	const suffix = labelled ? null : /\s*([ap])\.?\s*(?:m\.?)?$/.exec(afterLabel);
	const period = labelled ? labelled[1] : (suffix ? (suffix[1] === "a" ? "am" : "pm") : undefined);
	const source = suffix ? afterLabel.slice(0, suffix.index) : afterLabel;

	if(/[^\d\s:.h]/.test(source)) {
		return null;
	}

	const parts = source.split(/[^\d]+/).filter(Boolean);

	if(parts.length === 1 && parts[0].length > 6) {
		return null;
	}

	const fields = parts.length === 1 && parts[0].length > 2 ? unpack(parts[0]) : parts;

	if(fields.length === 0 || fields.length > 3 || fields.slice(1).some((field) => field.length !== 2)) {
		return null;
	}

	const typedHour = Number(fields[0]);
	const minute = Number(fields[1] || 0);
	const second = Number(fields[2] || 0);

	if(minute > 59 || second > 59) {
		return null;
	}

	const resolved = period || (options.hourCycle === 12 && typedHour >= 1 && typedHour <= 12 ? (options.period || "am") : undefined);

	if(resolved && (typedHour < 1 || typedHour > 12)) {
		return null;
	}

	const hour = resolved ? (typedHour % 12) + (resolved === "pm" ? 12 : 0) : typedHour;

	return hour < 24 ? { hour, minute, second } : null;
};

/* -------------------------------------------------------------------- grid */

/* The selectable times: step-aligned values, a window and a predicate. Times
   are walked by index, second fastest, so every search is bounded. */

const stepValues = (step, limit) => {
	const size = Math.floor(step === undefined || step === null ? 1 : step);

	if(!Number.isFinite(size)) {
		return [0];
	}

	return Array.from({ length: Math.ceil(limit / Math.max(1, size)) }, (_, index) => index * Math.max(1, size));
};

const gridSize = (grid) => grid.hours.length * grid.minutes.length * grid.seconds.length;

const timeAt = (grid, index) => {
	const seconds = grid.seconds.length;
	const minutes = grid.minutes.length;

	return {
		hour: grid.hours[Math.floor(index / (minutes * seconds))],
		minute: grid.minutes[Math.floor(index / seconds) % minutes],
		second: grid.seconds[index % seconds]
	};
};

const lastAtOrBelow = (values, limit) => values.reduce((found, value, index) => (value <= limit ? index : found), 0);

/* The latest grid time at or before `seconds`. 00:00:00 is always on the grid. */
const floorIndex = (grid, seconds) => {
	const hour = lastAtOrBelow(grid.hours, seconds / 3600);
	const inHour = seconds - grid.hours[hour] * 3600;
	const minute = lastAtOrBelow(grid.minutes, inHour / 60);
	const second = lastAtOrBelow(grid.seconds, inHour - grid.minutes[minute] * 60);

	return (hour * grid.minutes.length + minute) * grid.seconds.length + second;
};

/* `min` after `max` is an overnight window, 22:00 to 02:00. */
const spanInWindow = (grid, from, to) => {
	if(grid.min !== null && grid.max !== null && grid.min > grid.max) {
		return to >= grid.min || from <= grid.max;
	}

	return (grid.min === null || to >= grid.min) && (grid.max === null || from <= grid.max);
};

const isEnabled = (grid, time) => {
	const seconds = toSeconds(time);

	return spanInWindow(grid, seconds, seconds) &&
		!(grid.isTimeDisabled && grid.isTimeDisabled(formatTimeValue(time, grid.granularity), time));
};

const matches = (time, filter) => (filter.hour === undefined || time.hour === filter.hour) &&
	(filter.minute === undefined || time.minute === filter.minute) &&
	(filter.second === undefined || time.second === filter.second) &&
	(filter.period === undefined || periodOf(time.hour) === filter.period);

/** Whether any enabled time matches `filter`. Hours outside the window cost O(1). */
const hasEnabled = (grid, filter) => grid.hours
	.filter((hour) => (filter.hour === undefined || hour === filter.hour) &&
		(filter.period === undefined || periodOf(hour) === filter.period) &&
		spanInWindow(grid, hour * 3600, hour * 3600 + 3599))
	.some((hour) => grid.minutes
		.filter((minute) => filter.minute === undefined || minute === filter.minute)
		.some((minute) => grid.seconds
			.filter((second) => filter.second === undefined || second === filter.second)
			.some((second) => isEnabled(grid, { hour, minute, second }))));

/**
 * The enabled time closest to `target` among those matching `filter`,
 * walking outwards from it. A tie goes to the earlier time.
 */
const nearestEnabled = (grid, target, filter = {}) => {
	const goal = toSeconds(target);
	const total = gridSize(grid);
	const walk = { back: floorIndex(grid, goal), ahead: floorIndex(grid, goal) + 1 };

	while(walk.back >= 0 || walk.ahead < total) {
		const behind = walk.back >= 0 ? timeAt(grid, walk.back) : null;
		const next = walk.ahead < total ? timeAt(grid, walk.ahead) : null;
		const useBack = Boolean(behind) && (!next || goal - toSeconds(behind) <= toSeconds(next) - goal);
		const time = useBack ? behind : next;

		if(matches(time, filter) && isEnabled(grid, time)) {
			return time;
		}

		if(useBack) {
			walk.back -= 1;
		} else {
			walk.ahead += 1;
		}
	}

	return null;
};

/** The first enabled time from `start` in `direction`, optionally wrapping round the day. */
const walkEnabled = (grid, start, direction, wrap) => {
	const total = gridSize(grid);
	const steps = Array.from({ length: total }, (_, step) => start + step * direction);
	const index = steps.find((raw) => {
		if((raw < 0 || raw >= total) && !wrap) {
			return true;
		}

		return isEnabled(grid, timeAt(grid, ((raw % total) + total) % total));
	});

	if(index === undefined || ((index < 0 || index >= total) && !wrap)) {
		return null;
	}

	return timeAt(grid, ((index % total) + total) % total);
};

/** The next enabled time after `from`, or before it with -1, wrapping at midnight. */
const stepEnabled = (grid, from, direction) => {
	const index = floorIndex(grid, toSeconds(from));
	const onGrid = sameTime(timeAt(grid, index), from);
	const start = direction === 1 ? index + 1 : (onGrid ? index - 1 : index);

	return walkEnabled(grid, start, direction, true);
};

/** The earliest enabled time, counted from `min` so a night shift starts at 22:00. */
const firstEnabledTime = (grid) => {
	if(grid.min === null) {
		return walkEnabled(grid, 0, 1, true);
	}

	const index = floorIndex(grid, grid.min);
	const start = toSeconds(timeAt(grid, index)) < grid.min ? index + 1 : index;

	return walkEnabled(grid, start, 1, true);
};

const parseSeconds = (value) => {
	const time = parseTimeValue(value);

	return time ? toSeconds(time) : null;
};

/* `Array.prototype.findLast` is ES2023. */
const findLast = (items, test) => items.slice().reverse().find(test);

/* ----------------------------------------------------------------- context */

/** The picker's controller, read by every part. */
const TimePickerContext = createContext(null);
/** "inline" unless a part renders inside `TimePickerContent`. */
const SurfaceContext = createContext("inline");

/** A memoised reactive computation whose result is never proxied. */
const computed = (fn) => {
	const box = derive(() => Object.freeze({ v: fn() }));

	return () => box.value.v;
};

/**
 * A part built against the picker once the place it was put in finds one.
 * Children are built before their parent; the anchor comment is what the
 * lookup starts from, so a part rendered through a fragment still resolves.
 */
const withTp = (build) => ({
	[renderable]: (parent) => {
		const anchor = document.createComment("time-picker");

		parent.appendChild(anchor);
		when(() => TimePickerContext.read(anchor), (tp) => build(tp, SurfaceContext.find(anchor).value))[renderable](parent);
	}
});

/** Children rendered into `node` after it carries the picker and the surface. */
const shell = (tp, surface, node, children) => {
	TimePickerContext.provide(node, tp);
	SurfaceContext.provide(node, surface);
	children.flat(Infinity).forEach((child) => {
		const handle = mount(node, () => child);

		onDispose(() => handle.dispose());
	});

	return node;
};

const LIST_SELECTOR = "[data-slot=\"time-picker-column-list\"]:not([aria-disabled=\"true\"])";

/* The only clock read, inside an action. It floors to the steps, then looks
   forward before back. */
const pickNow = (tp) => {
	const now = new Date();
	const grid = tp.grid();
	const granularity = tp.granularity();
	const seconds = now.getHours() * 3600 +
		(granularity === "hour" ? 0 : now.getMinutes() * 60) +
		(granularity === "second" ? now.getSeconds() : 0);
	const index = floorIndex(grid, seconds);
	const time = walkEnabled(grid, index, 1, false) || walkEnabled(grid, index - 1, -1, false);

	if(time) {
		tp.select(time);
	}
};

const publicApi = (tp) => ({
	get value() {
		const time = tp.time();

		return time ? formatTimeValue(time, tp.granularity()) : null;
	},
	get time() {
		return tp.time();
	},
	get open() {
		return tp.open();
	},
	setOpen: tp.setOpen,
	setValue: (value) => tp.commit(parseTimeValue(value)),
	now: () => pickNow(tp),
	clear: () => tp.select(null),
	confirm: tp.confirm
});

/**
 * The picker's state and actions from inside its tree (a custom part), or
 * `null` outside a TimePicker.
 *
 * @param {Node} node
 * @returns {object|null}
 */
export const useTimePicker = (node) => {
	const tp = TimePickerContext.find(node).value;

	return tp ? tp.api : null;
};

/* -------------------------------------------------------------------- root */

const ROOT_KEYS = [
	"class", "value", "defaultValue", "onValueChange", "open", "defaultOpen", "onOpenChange",
	"hourCycle", "granularity", "periodPosition", "hourStep", "minuteStep", "secondStep", "min", "max",
	"isTimeDisabled", "requireConfirm", "fade", "disabled", "readOnly", "readonly", "invalid",
	"name", "form", "required", "inputRef", "id", "aria-label", "aria-labelledby", "aria-describedby",
	"i18n", "placeholder"
];

/**
 * TimePicker root. Without children it renders a trigger and a popover.
 *
 * @param {object} [props]
 * @param {string|null|Function|Array} [props.value] `HH:mm[:ss]`, thunk, or [state, key]
 * @param {string|null} [props.defaultValue] initial value; a form reset restores it
 * @param {Function} [props.onValueChange] (value: string|null) => void
 * @param {boolean|Function|Array} [props.open] popover open state
 * @param {boolean} [props.defaultOpen]
 * @param {Function} [props.onOpenChange] (open) => void
 * @param {(12|24)} [props.hourCycle] display only (default 24)
 * @param {("hour"|"minute"|"second")} [props.granularity] default "minute"
 * @param {("start"|"end")} [props.periodPosition] where AM/PM goes (default "end")
 * @param {number} [props.hourStep]
 * @param {number} [props.minuteStep]
 * @param {number} [props.secondStep]
 * @param {string|Function} [props.min] earliest selectable time, inclusive
 * @param {string|Function} [props.max] latest selectable time, inclusive
 * @param {Function} [props.isTimeDisabled] (value, time) => boolean
 * @param {boolean} [props.requireConfirm] picks stay a draft until OK
 * @param {boolean} [props.fade] fade a column's scrolled-out ends (default true)
 * @param {boolean|Function} [props.disabled]
 * @param {boolean|Function} [props.readOnly]
 * @param {boolean|Function} [props.invalid]
 * @param {string} [props.name] submits the value with a native form
 * @param {string} [props.form]
 * @param {boolean} [props.required]
 * @param {Function|object} [props.inputRef] the hidden form field
 * @param {string} [props.id] lands on the trigger or the input
 * @param {object} [props.i18n] `{ labels?, functions? }` overrides
 * @param {string} [props.placeholder] for the default trigger
 */
export const TimePicker = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ROOT_KEYS);
	const id = own.id || uid("time-picker");
	const initialValue = own.defaultValue === undefined ? null : own.defaultValue;
	const value = controllable(own.value, initialValue, own.onValueChange);
	const openState = controllable(own.open, Boolean(own.defaultOpen), own.onOpenChange);
	const local = state({ draft: null });
	const boxes = { goal: null, focusTarget: null, columns: null, trigger: null };
	const flag = (input) => Boolean(read(input));

	const disabled = () => flag(own.disabled);
	const readOnly = () => flag(own.readOnly === undefined ? own.readonly : own.readOnly);
	const granularity = () => read(own.granularity) || "minute";
	const hourCycle = () => read(own.hourCycle) || 24;
	const periodPosition = () => read(own.periodPosition) || "end";
	const raw = () => value.get() || null;
	const time = computed(() => parseTimeValue(raw()));
	const i18n = computed(() => mergeTimePickerI18n(read(own.i18n)));
	const grid = computed(() => Object.freeze({
		hours: stepValues(read(own.hourStep), 24),
		minutes: granularity() === "hour" ? [0] : stepValues(read(own.minuteStep), 60),
		seconds: granularity() === "second" ? stepValues(read(own.secondStep), 60) : [0],
		min: parseSeconds(read(own.min)),
		max: parseSeconds(read(own.max)),
		granularity: granularity(),
		isTimeDisabled: own.isTimeDisabled
	}));
	const firstEnabled = computed(() => firstEnabledTime(grid()));

	/* Every open and close drops the draft, a parent's included. */
	onChange(() => Boolean(openState.get()), () => {
		local.draft = null;
	});

	const setOpen = (next) => {
		if(next && disabled()) {
			return;
		}

		/* Radix's onCloseAutoFocus: a close with focus still in the popover
		   hands it to the popover trigger, even when the popover was opened
		   from the text input (Alt+ArrowDown). */
		const content = !next && boxes.columns ? boxes.columns.closest("[data-slot=popover-content]") : null;

		if(content && boxes.trigger && content.contains(content.ownerDocument.activeElement)) {
			boxes.trigger.focus({ preventScroll: true });
		}

		openState.set(next);
	};

	const commit = (next) => batch(() => {
		local.draft = null;

		const nextValue = next ? formatTimeValue(next, untracked(granularity)) : null;

		if(nextValue !== untracked(raw)) {
			value.set(nextValue);
		}
	});

	const tp = {
		id,
		time,
		display: () => (local.draft ? local.draft.time : time()),
		grid,
		firstEnabled,
		hourCycle,
		granularity,
		periodPosition,
		i18n,
		disabled,
		readOnly,
		invalid: () => flag(own.invalid),
		requireConfirm: () => flag(own.requireConfirm),
		required: () => flag(own.required),
		fade: () => (own.fade === undefined ? true : flag(own.fade)),
		label: own["aria-label"],
		labelledBy: own["aria-labelledby"],
		describedBy: own["aria-describedby"],
		open: () => Boolean(openState.get()),
		setOpen,
		select: (next) => {
			if(disabled() || readOnly()) {
				return;
			}

			if(tp.requireConfirm()) {
				local.draft = Object.freeze({ time: next });
			} else {
				commit(next);
			}
		},
		commit,
		confirm: () => {
			const draft = local.draft;

			if(draft) {
				commit(draft.time);
			}

			if(openState.get()) {
				setOpen(false);
			}
		},
		hasDraft: () => local.draft !== null,
		discardDraft: () => {
			local.draft = null;
		},
		format: (next) => {
			const config = i18n();

			return config.functions.formatValue(next, {
				hourCycle: hourCycle(),
				granularity: granularity(),
				periodPosition: periodPosition(),
				labels: config.labels,
				formatSegment: config.functions.formatSegment
			});
		},
		getGoal: () => boxes.goal,
		setGoal: (next) => {
			boxes.goal = next;
		},
		registerFocusTarget: (node) => {
			if(node) {
				boxes.focusTarget = node;
			}
		},
		registerColumns: (node) => {
			boxes.columns = node;
		},
		getColumns: () => boxes.columns,
		registerTrigger: (node) => {
			boxes.trigger = node;
		}
	};

	tp.api = publicApi(tp);

	const kids = children.length ? children : [
		TimePickerTrigger({ class: own.class, placeholder: own.placeholder }),
		TimePickerContent()
	];

	/* The parts render inside a holder that already carries the picker, so
	   the trigger and the content exist before the popover root looks for them. */
	const holder = shell(tp, "inline", document.createElement("div"), kids);
	const nodes = Array.from(holder.childNodes);

	nodes.forEach((node) => {
		TimePickerContext.provide(node, tp);
		SurfaceContext.provide(node, "inline");
	});

	const popover = Popover({ open: tp.open, onOpenChange: (next) => setOpen(next) }, ...nodes);
	const hasField = Boolean(own.name) || tp.required();

	if(!hasField) {
		return popover;
	}

	const field = el("input", {
		type: "text",
		name: own.name,
		form: own.form,
		required: tp.required(),
		disabled: () => disabled(),
		value: () => {
			const current = time();

			return current ? formatTimeValue(current, granularity()) : "";
		},
		tabindex: "-1",
		"aria-hidden": "true",
		"data-slot": "time-picker-field",
		class: "pointer-events-none absolute size-px max-w-px opacity-0",
		/* A failed `required` check focuses this field; hand that to the control. */
		onfocus: (event) => {
			const target = boxes.focusTarget || (boxes.columns ? boxes.columns.querySelector(LIST_SELECTOR) : null);

			if(target) {
				target.focus();
			} else {
				event.currentTarget.blur();
			}
		}
	});

	if(typeof own.inputRef === "function") {
		own.inputRef(field);
	} else if(own.inputRef && typeof own.inputRef === "object") {
		own.inputRef.current = field;
	}

	/* The restore waits a task, like a native reset's default action, because
	   any listener may still cancel it. */
	const timers = [];
	const onReset = (event) => {
		if(event.target !== field.form) {
			return;
		}

		timers.push(setTimeout(() => {
			if(!event.defaultPrevented) {
				commit(parseTimeValue(initialValue));
			}
		}));
	};

	document.addEventListener("reset", onReset, true);
	onDispose(() => {
		document.removeEventListener("reset", onReset, true);
		timers.forEach(clearTimeout);
	});

	return [popover, field];
};

/* ---------------------------------------------------------------- triggers */

const clockIcon = () => ClockIcon({ "aria-hidden": "true" });

/** The committed value as text, or the placeholder. For custom trigger content. */
export const TimePickerValue = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "placeholder"]);

	return withTp((tp) => el("span", Object.assign({
		id: `${tp.id}-value`,
		"data-slot": "time-picker-value",
		"data-placeholder": () => (tp.time() ? null : "")
	}, rest, {
		class: cn("truncate", own.class)
	}), () => {
		const time = tp.time();

		if(time) {
			return tp.format(time);
		}

		return own.placeholder === undefined ? tp.i18n().labels.placeholder : own.placeholder;
	}));
};

/* `normal-case` and `tracking-normal` undo uppercase button text: the
   trigger reads as a field, not an action. */
const TRIGGER_CLASS = "justify-between font-normal normal-case tracking-normal tabular-nums data-placeholder:text-muted-foreground";

/**
 * A Button that opens the picker. Children replace the value and the clock.
 * Takes Button props (`variant` defaults to "outline", `size`) and `placeholder`.
 */
export const TimePickerTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "placeholder", "aria-labelledby"]);

	return withTp((tp) => {
		const labelledBy = own["aria-labelledby"] || tp.labelledBy;
		const content = children.length ? children : [
			TimePickerValue({ placeholder: own.placeholder }),
			el("span", { "data-icon": "inline-end", "aria-hidden": "true", class: "text-muted-foreground flex" }, clockIcon())
		];
		const button = Button(Object.assign({
			variant: own.variant || "outline",
			disabled: () => tp.disabled(),
			"aria-label": tp.label,
			"aria-describedby": tp.describedBy,
			"aria-invalid": () => (tp.invalid() ? "true" : null),
			"data-invalid": () => (tp.invalid() ? "" : null)
		}, rest, {
			/* The value stays in the name: a label alone replaces a button's text. */
			"aria-labelledby": labelledBy ? `${labelledBy} ${tp.id}-value` : undefined,
			id: tp.id,
			"data-slot": "time-picker-trigger",
			"data-placeholder": () => (tp.time() ? null : ""),
			class: cn(TRIGGER_CLASS, own.class)
		}), ...content);

		tp.registerFocusTarget(button);
		tp.registerTrigger(button);

		return PopoverTrigger(button);
	});
};

/**
 * A typable field with a clock button that opens the picker. Text is read on
 * blur and Enter; ArrowUp and ArrowDown step to the next selectable time and
 * Alt+ArrowDown opens the popover.
 */
export const TimePickerInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "placeholder", "onblur", "onkeydown", "oninput"]);

	return withTp((tp) => {
		/* `null` while the field shows the value rather than an edit in progress. */
		const edit = state({ text: null });
		const shown = () => {
			const time = tp.time();

			return edit.text === null ? (time ? tp.format(time) : "") : edit.text;
		};
		const mask = () => {
			if(tp.hourCycle() === 12) {
				return tp.periodPosition() === "start" ? "-- --:--" : "--:-- --";
			}

			return tp.granularity() === "second" ? "--:--:--" : "--:--";
		};

		const parse = (source) => {
			const labels = tp.i18n().labels;

			if(tp.hourCycle() === 24) {
				return parseTimeInput(source, { labels });
			}

			/* No period typed: prefer the one on screen, but not over a time
			   that only the other half of the day allows. */
			const time = tp.time();
			const first = tp.firstEnabled();
			const period = time ? periodOf(time.hour) : (first ? periodOf(first.hour) : "am");
			const here = parseTimeInput(source, { hourCycle: 12, labels, period });
			const there = parseTimeInput(source, { hourCycle: 12, labels, period: period === "am" ? "pm" : "am" });

			if(!here || !there || sameTime(here, there)) {
				return here;
			}

			const inBounds = (typed) => spanInWindow(tp.grid(), toSeconds(typed), toSeconds(typed));

			if(inBounds(here)) {
				return here;
			}

			return inBounds(there) ? there : here;
		};

		const commitText = () => {
			const text = edit.text;

			if(text === null) {
				return;
			}

			edit.text = null;

			if(!text.trim()) {
				tp.commit(null);
				return;
			}

			const time = tp.time();

			/* A custom formatValue may not parse back; unchanged text is no edit. */
			if(text === (time ? tp.format(time) : "")) {
				return;
			}

			const typed = parse(text);

			if(!typed) {
				return;
			}

			const granularity = tp.granularity();
			const truncated = {
				hour: typed.hour,
				minute: granularity === "hour" ? 0 : typed.minute,
				second: granularity === "second" ? typed.second : 0
			};
			/* Snaps to the steps as well as the bounds. */
			const next = nearestEnabled(tp.grid(), truncated);

			if(next) {
				tp.commit(next);
			}
		};

		const input = InputGroupInput(Object.assign({
			value: shown,
			placeholder: () => (own.placeholder === undefined ? mask() : own.placeholder),
			disabled: () => tp.disabled(),
			readonly: () => tp.readOnly(),
			required: () => tp.required(),
			autocomplete: "off",
			autocorrect: "off",
			autocapitalize: "off",
			spellcheck: false,
			"aria-keyshortcuts": "Alt+ArrowDown",
			"aria-label": tp.label,
			"aria-labelledby": tp.labelledBy,
			"aria-describedby": tp.describedBy,
			"aria-invalid": () => (tp.invalid() ? "true" : null),
			class: "tabular-nums"
		}, rest, {
			id: tp.id
		}));

		input.addEventListener("input", (event) => {
			if(own.oninput) {
				own.oninput(event);
			}

			edit.text = event.target.value;
		});

		input.addEventListener("blur", (event) => {
			if(own.onblur) {
				own.onblur(event);
			}

			commitText();
		});

		input.addEventListener("keydown", (event) => {
			if(own.onkeydown) {
				own.onkeydown(event);
			}

			if(event.defaultPrevented) {
				return;
			}

			if(event.key === "Enter") {
				commitText();
			} else if(event.key === "Escape" && edit.text !== null) {
				event.preventDefault();
				edit.text = null;
			} else if(event.altKey && event.key === "ArrowDown") {
				event.preventDefault();
				commitText();
				tp.setOpen(true);
			} else if((event.key === "ArrowUp" || event.key === "ArrowDown") && !event.altKey && !tp.readOnly()) {
				event.preventDefault();

				const direction = event.key === "ArrowUp" ? 1 : -1;
				const grid = tp.grid();
				const from = (edit.text !== null && parse(edit.text)) || tp.time();
				const fallback = direction === 1 ? tp.firstEnabled() : walkEnabled(grid, gridSize(grid) - 1, -1, true);
				const next = from ? stepEnabled(grid, from, direction) : fallback;

				edit.text = null;

				if(next) {
					tp.commit(next);
				}
			}
		});

		tp.registerFocusTarget(input);

		const trigger = InputGroupButton({
			size: "icon-xs",
			disabled: () => tp.disabled(),
			"aria-label": tp.i18n().labels.openPicker,
			/* Base UI's popover trigger always carries an id. */
			id: uid("time-picker-input-trigger"),
			"data-slot": "time-picker-input-trigger"
		}, clockIcon());

		tp.registerTrigger(trigger);

		return InputGroup({
			"data-slot": "time-picker-input",
			"data-disabled": () => (tp.disabled() ? "" : null),
			class: own.class
		}, input, InputGroupAddon({ align: "inline-end" }, PopoverTrigger(trigger)));
	});
};

/* ------------------------------------------------------------------- panel */

const TABBABLE = "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex=\"-1\"])";

/**
 * The popover: columns and footer by default. Tab cycles inside it.
 * Takes PopoverContent props (`align` defaults to "start", `side`, offsets).
 */
export const TimePickerContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "align", "onkeydown"]);

	return withTp((tp) => {
		const labels = tp.i18n().labels;
		/* Base UI's popup is focusable by script (tabindex -1), so a click
		   inside it that lands on no control keeps focus in the popover. */
		const node = PopoverContent(Object.assign({
			tabindex: "-1",
			align: own.align || "start",
			"aria-labelledby": tp.labelledBy,
			"aria-label": tp.labelledBy ? undefined : (tp.label || labels.panelLabel)
		}, rest, {
			class: cn("w-auto gap-0 overflow-hidden p-0", own.class)
		}));

		node.addEventListener("keydown", (event) => {
			if(own.onkeydown) {
				own.onkeydown(event);
			}

			if(event.defaultPrevented || event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
				return;
			}

			const items = Array.from(node.querySelectorAll(TABBABLE));
			const active = node.ownerDocument.activeElement;
			const first = items[0];
			const last = items[items.length - 1];

			if(!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			} else if(event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			}
		});

		return shell(tp, "popup", node, children.length ? children : [TimePickerColumns(), TimePickerFooter()]);
	});
};

/**
 * The columns and the footer, rendered in place: put it straight inside a
 * TimePicker, with no trigger or content, for an always-open picker.
 */
export const TimePickerPanel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return withTp((tp, surface) => {
		const inline = surface === "inline";
		const node = el("div", Object.assign({
			role: inline ? "group" : undefined,
			"aria-labelledby": inline ? tp.labelledBy : undefined,
			"aria-label": inline && !tp.labelledBy ? (tp.label || tp.i18n().labels.panelLabel) : undefined,
			"data-slot": "time-picker-panel",
			"data-disabled": () => (tp.disabled() ? "" : null)
		}, rest, {
			class: cn("flex w-fit flex-col", own.class)
		}));

		return shell(tp, surface, node, children.length ? children : [TimePickerColumns(), TimePickerFooter()]);
	});
};

/**
 * The row of columns: one per unit the picker needs by default. Always left
 * to right, because a time reads hour first in right-to-left text too.
 */
export const TimePickerColumns = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return withTp((tp, surface) => {
		const period = () => (tp.hourCycle() === 12 ? TimePickerColumn({ type: "period" }) : null);
		const granularity = tp.granularity();
		const defaults = [
			tp.periodPosition() === "start" ? period() : null,
			TimePickerColumn({ type: "hour" }),
			granularity !== "hour" ? TimePickerColumn({ type: "minute" }) : null,
			granularity === "second" ? TimePickerColumn({ type: "second" }) : null,
			tp.periodPosition() === "end" ? period() : null
		].filter(Boolean);
		const node = el("div", Object.assign({
			dir: "ltr",
			"data-slot": "time-picker-columns"
		}, rest, {
			class: cn("flex divide-x", own.class)
		}), el("span", { id: `${tp.id}-current`, hidden: true }, () => {
			const display = tp.display();

			return display ? tp.format(display) : tp.i18n().labels.placeholder;
		}));

		tp.registerColumns(node);

		return shell(tp, surface, node, children.length ? children : defaults);
	});
};

/* Row height and list padding copy the shadcn Select item and group. */
const COLUMN_CLASS = "group/time-picker-column flex min-w-16 flex-1 flex-col [--time-picker-option-height:calc(var(--spacing)*8)] [--time-picker-list-padding:calc(var(--spacing)*1)]";

const LABEL_CLASS = "text-muted-foreground text-center text-xs whitespace-nowrap transition-colors select-none group-has-focus-visible/time-picker-column:text-foreground px-2 pt-2.5 pb-1.5";

/* Five rows unless an ancestor sets `--time-picker-rows`. The fade masks only
   an end with rows scrolled past it. */
const LIST_CLASS = "group/time-picker-list relative flex h-[calc(var(--time-picker-option-height)*var(--time-picker-rows,5)+var(--spacing)*(var(--time-picker-rows,5)-1)+var(--time-picker-list-padding)*2)] flex-col gap-1 overflow-y-auto overscroll-contain px-2 py-(--time-picker-list-padding) outline-none [scrollbar-width:none] data-empty:focus-visible:outline-solid data-empty:focus-visible:outline-2 data-empty:focus-visible:-outline-offset-2 data-empty:focus-visible:outline-ring data-fade:[mask-image:linear-gradient(to_bottom,transparent,#000_var(--time-picker-fade-start,0px),#000_calc(100%-var(--time-picker-fade-end,0px)),transparent)] data-overflow-start:[--time-picker-fade-start:var(--time-picker-fade-size,var(--time-picker-option-height))] data-overflow-end:[--time-picker-fade-end:var(--time-picker-fade-size,var(--time-picker-option-height))] [&::-webkit-scrollbar]:hidden";

const OPTION_CLASS = "flex h-(--time-picker-option-height) shrink-0 cursor-default items-center justify-center tabular-nums transition-[color,background-color,box-shadow] duration-100 select-none not-aria-selected:hover:bg-accent not-aria-selected:hover:text-accent-foreground aria-selected:bg-primary aria-selected:font-medium aria-selected:text-primary-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50 forced-colors:aria-selected:bg-[Highlight] forced-colors:aria-selected:text-[HighlightText] forced-colors:group-focus-visible/time-picker-list:data-highlighted:outline-solid forced-colors:group-focus-visible/time-picker-list:data-highlighted:outline-2 group-focus-visible/time-picker-list:data-highlighted:ring-3 ring-ring/50 rounded-sm text-sm";

/* Marks which ends of a list have rows scrolled out of view, for the fade. */
const syncOverflow = (list) => {
	list.toggleAttribute("data-overflow-start", list.scrollTop > 1);
	list.toggleAttribute("data-overflow-end", list.scrollTop + list.clientHeight < list.scrollHeight - 1);
};

const columnValueOf = (time, type) => (type === "period" ? periodOf(time.hour) : time[type]);

const columnOptions = (type, grid, flags, hourCycle, period, i18n) => {
	const formatSegment = i18n.functions.formatSegment;

	if(type === "period") {
		return ["am", "pm"].map((value, index) => ({ value, label: i18n.labels[value], typed: null, disabled: !flags[index] }));
	}

	if(type === "hour") {
		return grid.hours
			.map((hour, index) => ({ hour, index }))
			.filter(({ hour }) => hourCycle !== 12 || periodOf(hour) === period)
			.map(({ hour, index }) => {
				const shown = hourCycle === 12 ? hour % 12 || 12 : hour;

				return { value: hour, label: formatSegment(shown, "hour"), typed: shown, disabled: !flags[index] };
			});
	}

	const values = type === "minute" ? grid.minutes : grid.seconds;

	return values.map((value, index) => ({ value, label: formatSegment(value, type), typed: value, disabled: !flags[index] }));
};

/**
 * The row the keyboard sits on: the selection; for a value off the steps the
 * enabled row below it; when empty, the first enabled time's row.
 */
const highlightFor = (options, enabled, selectedIndex, current, first) => {
	if(selectedIndex !== -1) {
		return selectedIndex;
	}

	const fallback = enabled.length ? enabled[0] : -1;

	if(typeof current === "number") {
		const below = findLast(enabled, (index) => typeof options[index].value === "number" && options[index].value < current);

		return below === undefined ? fallback : below;
	}

	const preferred = enabled.find((index) => options[index].value === first);

	return preferred === undefined ? fallback : preferred;
};

const buildColumn = (tp, own, rest) => {
	const type = own.type;
	const baseId = uid("time-picker-column");
	const headerId = `${baseId}-label`;
	const typeahead = { text: "", at: 0 };

	const listPeriod = () => {
		const display = tp.display();
		const first = tp.firstEnabled();

		if(display) {
			return periodOf(display.hour);
		}

		return first ? periodOf(first.hour) : "am";
	};
	/* Availability is the expensive part; labels are recomputed freely. */
	const flags = computed(() => {
		const grid = tp.grid();

		if(type === "period") {
			return [hasEnabled(grid, { period: "am" }), hasEnabled(grid, { period: "pm" })];
		}

		if(type === "hour") {
			return grid.hours.map((hour) => hasEnabled(grid, { hour }));
		}

		const display = tp.display();
		const values = type === "minute" ? grid.minutes : grid.seconds;

		return values.map((value) => hasEnabled(grid, {
			hour: display ? display.hour : undefined,
			minute: type === "second" ? (display ? display.minute : undefined) : value,
			second: type === "second" ? value : undefined
		}));
	});
	const options = computed(() => columnOptions(type, tp.grid(), flags(), tp.hourCycle(), listPeriod(), tp.i18n()));
	const current = () => {
		const display = tp.display();

		return display ? columnValueOf(display, type) : undefined;
	};
	const selectedIndex = () => {
		const value = current();

		return options().findIndex((option) => option.value === value);
	};
	const enabled = () => options().flatMap((option, index) => (option.disabled ? [] : [index]));
	const highlightIndex = () => {
		const first = tp.firstEnabled();

		return highlightFor(options(), enabled(), selectedIndex(), current(), first && !tp.display() ? columnValueOf(first, type) : undefined);
	};
	const highlighted = () => {
		const index = highlightIndex();

		return index === -1 ? undefined : options()[index];
	};
	const optionId = (value) => `${baseId}-${value}`;
	const highlightedId = () => {
		const option = highlighted();

		return option ? optionId(option.value) : null;
	};
	const interactive = () => !tp.disabled();
	const editable = () => interactive() && !tp.readOnly();
	const optionOf = (value) => options().find((option) => option.value === value);

	const pick = (option) => {
		if(!option || option.disabled || !editable()) {
			return;
		}

		/* Aim from the last goal while the value is still what it produced, so
		   09:15 through a clamped 08:30 comes back to 09:15, not 09:30. */
		const kept = tp.getGoal();
		const display = tp.display();
		const base = kept && sameTime(kept.result, display) ? kept.goal : (display || { hour: 0, minute: 0, second: 0 });
		const isPeriod = option.value === "am" || option.value === "pm";
		const target = isPeriod
			? Object.assign({}, base, { hour: (base.hour % 12) + (option.value === "pm" ? 12 : 0) })
			: Object.assign({}, base, { [type]: option.value });
		const filter = type === "period" ? { period: option.value } : { [type]: option.value };
		const time = nearestEnabled(tp.grid(), target, filter);

		if(!time) {
			return;
		}

		tp.setGoal({ goal: target, result: time });
		tp.select(time);
	};

	const listNode = el("div", {
		role: "listbox",
		"aria-labelledby": headerId,
		"aria-describedby": `${tp.id}-current`,
		"aria-activedescendant": highlightedId,
		"aria-disabled": () => (tp.disabled() ? "true" : null),
		"aria-readonly": () => (tp.readOnly() ? "true" : null),
		tabindex: () => (interactive() ? "0" : "-1"),
		"data-slot": "time-picker-column-list",
		"data-empty": () => (highlighted() ? null : ""),
		"data-fade": () => (tp.fade() ? "" : null),
		class: LIST_CLASS,
		onscroll: (event) => syncOverflow(event.currentTarget)
	}, list(() => options().map((option) => option.value), (value) => value, (value) => el("div", {
		id: optionId(value),
		role: "option",
		"aria-selected": () => String(current() === value),
		"aria-disabled": () => {
			const option = optionOf(value);

			return option && option.disabled ? "true" : null;
		},
		"data-highlighted": () => {
			const option = highlighted();

			return option && option.value === value ? "" : null;
		},
		"data-slot": "time-picker-option",
		class: OPTION_CLASS,
		onclick: () => {
			if(editable()) {
				pick(optionOf(value));
			}
		}
	}, () => {
		const option = optionOf(value);

		return option ? option.label : "";
	})));

	/* Centers the highlighted row, instantly, whenever it changes, and again
	   when the list resizes: rows take their height from the style, which can
	   settle after it opens. */
	const center = () => {
		const id = untracked(highlightedId);
		const option = id ? listNode.querySelector(`[id="${id}"]`) : null;

		if(option) {
			listNode.scrollTop = option.offsetTop - (listNode.clientHeight - option.offsetHeight) / 2;
		}

		syncOverflow(listNode);
	};

	effect(() => {
		highlightedId();
		/* After the rows of this change are in place. */
		queueMicrotask(center);
	});

	if(typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(center);

		observer.observe(listNode);
		onDispose(() => observer.disconnect());
	}

	listNode.addEventListener("keydown", (event) => {
		if(!interactive() || event.ctrlKey || event.metaKey || event.isComposing) {
			return;
		}

		if(event.altKey) {
			if(event.key === "ArrowUp" && tp.open()) {
				event.preventDefault();
				tp.confirm();
			}

			return;
		}

		const all = options();
		const indexes = enabled();
		const selected = selectedIndex();
		const highlight = highlightIndex();
		const value = current();
		const down = event.key === "ArrowDown" || event.key === "PageDown";
		/* Where the arrows start: the selected row, between rows for a value
		   off the steps, and just short of the highlight when empty. */
		const position = (() => {
			if(selected !== -1) {
				return selected;
			}

			if(typeof value === "number") {
				const above = all.findIndex((option) => typeof option.value === "number" && option.value > value);

				return (above === -1 ? all.length : above) - 0.5;
			}

			if(highlight === -1) {
				return -0.5;
			}

			return highlight + (down ? -0.5 : 0.5);
		})();
		const move = (index) => {
			event.preventDefault();

			if(index !== undefined) {
				pick(all[index]);
			}
		};
		const last = indexes[indexes.length - 1];

		switch(event.key) {
			case "ArrowDown":
				return move(indexes.find((index) => index > position));
			case "ArrowUp":
				return move(findLast(indexes, (index) => index < position));
			case "Home":
				return move(indexes[0]);
			case "End":
				return move(last);
			case "PageDown": {
				const found = indexes.find((index) => index >= position + 5);

				return move(found === undefined ? last : found);
			}
			case "PageUp": {
				const found = findLast(indexes, (index) => index <= position - 5);

				return move(found === undefined ? indexes[0] : found);
			}
			case "ArrowLeft":
			case "ArrowRight": {
				event.preventDefault();

				const columns = tp.getColumns();
				const lists = columns ? Array.from(columns.querySelectorAll(LIST_SELECTOR)) : [];
				const target = lists[lists.indexOf(listNode) + (event.key === "ArrowRight" ? 1 : -1)];

				if(target) {
					target.focus();
				}

				return undefined;
			}
			case " ":
				event.preventDefault();

				if(highlight !== -1 && highlight !== selected) {
					pick(all[highlight]);
				}

				return undefined;
			case "Enter":
				event.preventDefault();

				if(highlight !== -1 && highlight !== selected) {
					pick(all[highlight]);
				}

				tp.confirm();

				return undefined;
			case "Escape":
				/* Inline, Escape drops a draft; in the popover it closes it. */
				if(!tp.open() && tp.hasDraft()) {
					event.preventDefault();
					event.stopPropagation();
					tp.discardDraft();
				}

				return undefined;
			default:
				break;
		}

		const key = normalizeTyped(event.key);

		if(key.length !== 1) {
			return undefined;
		}

		if(type === "period") {
			const letter = key === "a" ? "am" : (key === "p" ? "pm" : "");
			const found = indexes.filter((index) => all[index].value === letter || normalizeTyped(all[index].label).startsWith(key));

			if(found.length) {
				/* The same letter again moves to the next match. */
				move(found[(found.indexOf(highlight) + 1) % found.length]);
			}

			return undefined;
		}

		if(!/\d/.test(key)) {
			return undefined;
		}

		/* Two digits within a second read as one number: 1 then 4 is 14. */
		const fresh = event.timeStamp - typeahead.at > 1000;
		const joined = !fresh && typeahead.text.length === 1 ? typeahead.text + key : key;
		const find = (text) => all.findIndex((option) => !option.disabled && option.typed === Number(text));
		const typed = find(joined) === -1 && joined.length === 2 ? key : joined;
		const exact = find(typed);
		/* "3" on a 15 minute step reaches 30. */
		const index = exact === -1
			? all.findIndex((option) => !option.disabled && option.typed !== null && pad(option.typed).startsWith(typed))
			: exact;

		typeahead.text = typed;
		typeahead.at = event.timeStamp;

		if(index !== -1) {
			move(index);
		}

		return undefined;
	});

	return el("div", Object.assign({
		"data-slot": "time-picker-column",
		"data-type": type
	}, rest, {
		class: cn(COLUMN_CLASS, own.class)
	}), el("div", {
		id: headerId,
		"data-slot": "time-picker-column-label",
		class: LABEL_CLASS
	}, () => (own.label === undefined ? tp.i18n().labels[type] : read(own.label))), listNode);
};

/**
 * One unit as a listbox: `type` is "hour" | "minute" | "second" | "period".
 * Selection follows the keyboard, like a native wheel. Renders nothing for a
 * unit the granularity or the hour cycle leaves out. `label` replaces the header.
 */
export const TimePickerColumn = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "type", "label"]);

	return withTp((tp) => {
		const type = own.type;
		const hidden = (type === "period" && tp.hourCycle() !== 12) ||
			(type === "minute" && tp.granularity() === "hour") ||
			(type === "second" && tp.granularity() !== "second");

		return hidden ? null : buildColumn(tp, own, rest);
	});
};

/* ------------------------------------------------------------------ footer */

const FOOTER_CLASS = "flex items-center justify-between gap-2 border-t p-1.5";

/** The action row. Without children: Now and Clear, plus OK in a popover or under `requireConfirm`. */
export const TimePickerFooter = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return withTp((tp, surface) => {
		const defaults = [
			TimePickerNow(),
			TimePickerClear(),
			surface === "popup" || tp.requireConfirm() ? TimePickerConfirm() : null
		].filter(Boolean);
		const node = el("div", Object.assign({ "data-slot": "time-picker-footer" }, rest, {
			class: cn(FOOTER_CLASS, own.class)
		}));

		return shell(tp, surface, node, children.length ? children : defaults);
	});
};

/* One footer action: a ghost (or given) Button whose click runs `action`. */
const action = (slot, labelKey, defaults, isDisabled, run) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["variant", "size", "class", "onclick"]);

	return withTp((tp) => {
		const node = Button(Object.assign({
			type: "button",
			variant: own.variant || defaults.variant(tp),
			size: own.size || "sm",
			disabled: () => isDisabled(tp),
			"data-slot": slot
		}, rest, {
			class: cn(defaults.class, own.class)
		}), ...(children.length ? children : [() => tp.i18n().labels[labelKey]]));

		node.addEventListener("click", (event) => {
			if(own.onclick) {
				own.onclick(event);
			}

			if(!event.defaultPrevented) {
				run(tp, node);
			}
		});

		return node;
	});
};

/** Sets the current time, floored to the steps and moved inside the bounds. */
export const TimePickerNow = action("time-picker-now", "now", { variant: () => "ghost" },
	(tp) => tp.disabled() || tp.readOnly(),
	(tp) => pickNow(tp));

/** Empties the value, then hands focus to the first column. */
export const TimePickerClear = action("time-picker-clear", "clear", { variant: () => "ghost", class: "text-muted-foreground" },
	(tp) => tp.disabled() || tp.readOnly(),
	(tp) => {
		tp.select(null);

		const columns = tp.getColumns();
		const first = columns ? columns.querySelector(LIST_SELECTOR) : null;

		if(first) {
			first.focus({ preventScroll: true });
		}
	});

/** Commits a pending draft and closes the popover. */
export const TimePickerConfirm = action("time-picker-confirm", "confirm", { variant: (tp) => (tp.requireConfirm() ? "default" : "secondary") },
	(tp) => tp.disabled(),
	(tp) => tp.confirm());
