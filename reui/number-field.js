/**
 * reui/number-field.js — NumberField: a numeric input with stepper buttons and
 * an optional scrub area (drag the label to change the value).
 *
 *   NumberField({ defaultValue: 5, min: 0, max: 100 },
 *     NumberFieldScrubArea({ label: "Amount" }),
 *     NumberFieldGroup(NumberFieldDecrement(), NumberFieldInput(), NumberFieldIncrement())
 *   )
 *
 * `value` (number|null, thunk, or `[state, "key"]`) / `defaultValue` /
 * `onValueChange`, `onValueCommitted`, `min`, `max`, `step` (1), `smallStep`
 * (0.1, Alt), `largeStep` (10, Shift), `format` / `locale` (Intl.NumberFormat),
 * `snapOnStep`, `allowOutOfRange`, `disabled`, `readOnly`, `required`, `name`,
 * `id` (given to the input), `size: "sm" | "default" | "lg"`.
 * Like Base UI's NumberField.Root it returns a fragment: the field, then a
 * hidden `type="number"` input carrying the value for forms.
 * Ported from ReUI (https://reui.io/docs/components/number-field, MIT, Keenthemes),
 * behavior after Base UI's NumberField (MIT).
 */

import { el, state, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, variants, cn, read, uid, controllable } from "../utils/index.js";
import { Label } from "../components/label.js";
import { MinusIcon, PlusIcon } from "../icons/index.js";

const START_AUTO_CHANGE_DELAY = 400;
const CHANGE_VALUE_TICK_DELAY = 60;
const PIXEL_SENSITIVITY = 2;
const NAVIGATE_KEYS = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab", "Enter", "Escape"];
const BASE_NON_NUMERIC_SYMBOLS = [".", ",", "．", "，", "٫", "٬"];
const PLUS_SIGNS = ["+", "＋", "﹢"];
const MINUS_SIGNS = ["-", "−", "－", "‒", "–", "—", "﹣"];
const ANY_MINUS_RE = /[-−－‒–—﹣]/gu;
const ANY_PLUS_RE = /[+＋﹢]/gu;
const ANY_MINUS_DETECT_RE = /[-−－‒–—﹣]/u;
const ANY_PLUS_DETECT_RE = /[+＋﹢]/u;
const NUMERAL_RE = /\p{Nd}/u;
const FORMAT_CONTROL_RE = /\p{Cf}/gu;
const PERCENT_RE = /[%٪％﹪]/u;
const HIDDEN_INPUT_STYLE = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: 0px; position: fixed; top: 0px; left: 0px;";
const HIDDEN_NAMED_INPUT_STYLE = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: -1px; position: absolute;";
const CURSOR_STYLE = "position: fixed; top: 0px; left: 0px; pointer-events: none;";

const NumberFieldContext = createContext(null);

export const numberFieldGroupVariants = variants("relative flex w-full justify-between border border-input data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive focus-within:has-aria-invalid:border-destructive focus-within:has-aria-invalid:ring-destructive/20 dark:focus-within:has-aria-invalid:ring-destructive/40 rounded-md bg-transparent dark:bg-input/30 transition-colors focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3", {
	variants: {
		size: {
			sm: "h-7 text-sm",
			default: "h-8 text-sm",
			lg: "h-9 text-sm"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

export const numberFieldButtonVariants = variants("relative flex shrink-0 cursor-pointer items-center justify-center transition-colors pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 hover:bg-accent", {
	variants: {
		size: {
			sm: "px-2 [&_svg:not([class*='size-'])]:size-3.5",
			default: "px-2.5 [&_svg:not([class*='size-'])]:size-4",
			lg: "px-3 [&_svg:not([class*='size-'])]:size-4"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

export const numberFieldInputVariants = variants("w-full min-w-0 flex-1 bg-transparent text-center tabular-nums outline-none", {
	variants: {
		size: {
			sm: "px-2 py-0.5",
			default: "px-2.5 py-1",
			lg: "px-2.5 py-1.5"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

// --- number formatting / parsing (Base UI's utils/parse, trimmed) -----------

const formatters = new Map();

const formatterFor = (locale, format) => {
	const key = JSON.stringify([locale || null, format || null]);

	if(!formatters.has(key)) {
		formatters.set(key, new Intl.NumberFormat(locale, format));
	}

	return formatters.get(key);
};

const formatNumber = (value, locale, format) => {
	if(value === null || value === undefined) {
		return "";
	}

	return formatterFor(locale, format).format(value);
};

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const localeDetails = (locale, format) => {
	const parts = formatterFor(locale, format).formatToParts(-11111.1);
	const details = parts.reduce((acc, part) => Object.assign(acc, { [part.type]: part.value }), {});
	const decimal = formatterFor(locale).formatToParts(0.1).find((part) => part.type === "decimal");

	return Object.assign(details, { decimal: decimal ? decimal.value : "." });
};

/**
 * Parse a (possibly formatted) number in `locale`; null when it isn't one.
 *
 * @param {string} text
 * @param {string} [locale]
 * @param {Intl.NumberFormatOptions} [format]
 * @returns {number|null}
 */
export const parseNumber = (text, locale, format) => {
	const details = localeDetails(locale, format);
	const signed = text.replace(FORMAT_CONTROL_RE, "").trim().replace(ANY_MINUS_RE, "-").replace(ANY_PLUS_RE, "+");
	const negative = /^\s*-|-\s*$/.test(signed);
	const bare = signed.replace(/([+-])\s*$/, "").replace(/^\s*([+-])/, "");
	const group = details.group;
	const groupRe = group ? (/\p{Zs}/u.test(group) ? /\p{Zs}/gu : new RegExp(escapeRegExp(group), "g")) : null;
	const replacements = [
		[groupRe, ""],
		[new RegExp(escapeRegExp(details.decimal), "g"), "."],
		[/[．٫]/g, "."],
		[/[，٬]/g, ""],
		[details.currency ? new RegExp(escapeRegExp(details.currency), "g") : null, ""],
		[/[%٪％﹪‰؉]/g, ""],
		[/\p{Nd}/gu, (ch) => String(ch.charCodeAt(0) % 16)]
	];
	const unformatted = replacements.reduce((acc, [re, replacement]) => (re ? acc.replace(re, replacement) : acc), bare);
	const lastDot = unformatted.lastIndexOf(".");
	const normalized = lastDot === -1 ? unformatted : `${unformatted.slice(0, lastDot).replace(/\./g, "")}.${unformatted.slice(lastDot + 1).replace(/\./g, "")}`;

	if(/^[-+]?Infinity$/i.test(bare) || bare.includes("∞")) {
		return null;
	}

	const parsed = parseFloat((negative ? "-" : "") + normalized);
	const percent = (format && format.style === "percent") || PERCENT_RE.test(text);
	const value = percent && !(format && format.style === "unit") ? parsed / 100 : parsed;

	return Number.isFinite(value) ? value : null;
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const hasRounding = (format) => Boolean(format) && ["maximumFractionDigits", "minimumFractionDigits", "maximumSignificantDigits", "minimumSignificantDigits"].some((key) => format[key] !== undefined);

const removeFloatingPointErrors = (value, format) => {
	if(!Number.isFinite(value)) {
		return value;
	}

	if(!hasRounding(format)) {
		const rounded = parseFloat(value.toPrecision(15));
		const tolerance = Math.min(Number.EPSILON * Math.max(1, Math.abs(value)), 1e-10);

		return Math.abs(rounded - value) <= tolerance ? rounded : value;
	}

	const formatter = formatterFor("en-US", Object.assign({}, format, { useGrouping: false, style: "decimal", currency: undefined, unit: undefined }));
	const rounded = parseNumber(formatter.format(value), "en-US", {});

	return rounded === null ? value : rounded;
};

const snapToStep = (value, base, step, nearest) => {
	const size = Math.abs(step);
	const direction = Math.sign(step);
	const raw = value - base + size * 1e-10 * direction;

	if(nearest) {
		return base + Math.round(raw / step) * step;
	}

	return base + (direction > 0 ? Math.floor(raw / size) : Math.ceil(raw / size)) * size;
};

// --- the root ---------------------------------------------------------------

/**
 * @param {object} [props]
 * @param {number|null|Function|Array} [props.value] number, thunk, or [state, key]
 * @param {number|null} [props.defaultValue]
 * @param {Function} [props.onValueChange] (value) => void, on every change
 * @param {Function} [props.onValueCommitted] (value) => void, on blur / key / press release
 * @param {number} [props.min]
 * @param {number} [props.max]
 * @param {number} [props.step] default 1
 * @param {number} [props.smallStep] Alt + arrow, default 0.1
 * @param {number} [props.largeStep] Shift + arrow, default 10
 * @param {Intl.NumberFormatOptions} [props.format]
 * @param {string} [props.locale]
 * @param {boolean} [props.snapOnStep] snap stepped values to multiples of the step
 * @param {boolean} [props.allowOutOfRange] typed values are not clamped
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.readOnly]
 * @param {boolean} [props.required]
 * @param {string} [props.name] name of the hidden form input
 * @param {string} [props.id] id of the text input (labels point at it)
 * @param {("sm"|"default"|"lg")} [props.size]
 * @returns {DocumentFragment}
 */
export const NumberField = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "id", "size", "value", "bind", "defaultValue", "onValueChange", "onValueCommitted", "min", "max", "step", "smallStep", "largeStep", "format", "locale", "snapOnStep", "allowOutOfRange", "disabled", "readOnly", "required", "name"]);
	const size = own.size || "default";
	const step = own.step === undefined || own.step === "any" ? 1 : own.step;
	const smallStep = own.smallStep === undefined ? 0.1 : own.smallStep;
	const largeStep = own.largeStep === undefined ? 10 : own.largeStep;
	const minWithDefault = own.min === undefined ? Number.MIN_SAFE_INTEGER : own.min;
	const maxWithDefault = own.max === undefined ? Number.MAX_SAFE_INTEGER : own.max;
	const disabled = () => Boolean(read(own.disabled));
	const readOnly = () => Boolean(read(own.readOnly));
	const value = controllable(own.bind || own.value, own.defaultValue === undefined ? null : own.defaultValue, own.onValueChange);
	const current = () => {
		const raw = value.get();

		return raw === undefined ? null : raw;
	};
	// `text` is what the input shows; `sync` is false while the user is typing
	// (Base UI's allowInputSyncRef), so a clamped value doesn't rewrite the text.
	const live = state({ text: formatNumber(untracked(current), own.locale, own.format), sync: true, scrubbing: false });
	const memo = { lastChanged: null, pendingCommit: false, input: null };

	const stepAmount = (event) => {
		if(event && event.altKey) {
			return smallStep;
		}

		if(event && event.shiftKey) {
			return largeStep;
		}

		return step;
	};

	const validated = (raw, signedStep, small, shouldClamp) => {
		if(raw === null) {
			return null;
		}

		const base = small || minWithDefault === Number.MIN_SAFE_INTEGER ? (own.min === undefined ? 0 : own.min) : minWithDefault;
		const snapped = signedStep && own.snapOnStep ? snapToStep(raw, base, signedStep, small) : raw;
		const clamped = shouldClamp ? clamp(snapped, minWithDefault, maxWithDefault) : snapped;

		if(!signedStep && !hasRounding(own.format)) {
			return clamped;
		}

		const rounded = removeFloatingPointErrors(clamped, own.format);

		return shouldClamp ? clamp(rounded, minWithDefault, maxWithDefault) : rounded;
	};

	/**
	 * @param {number|null} raw
	 * @param {object} details `{ reason, direction, event }`
	 * @returns {boolean} whether the value changed
	 */
	const setValue = (raw, details) => {
		const isInput = details.reason.startsWith("input");
		const event = details.event;
		const next = validated(raw, details.direction ? stepAmount(event) * details.direction : undefined, Boolean(event && event.altKey), !own.allowOutOfRange || !isInput);
		const changed = next !== current();

		if(changed) {
			value.set(next);
			memo.pendingCommit = true;
		}

		memo.lastChanged = next;

		if(live.sync) {
			live.text = formatNumber(next, own.locale, own.format);
		}

		return changed;
	};

	const increment = (amount, details) => {
		const previous = details.currentValue === null || details.currentValue === undefined ? current() : details.currentValue;

		if(typeof previous !== "number") {
			return setValue(0, { reason: details.reason, event: details.event });
		}

		return setValue(previous + amount * details.direction, { reason: details.reason, event: details.event, direction: details.direction });
	};

	const commit = (committed) => {
		memo.pendingCommit = false;

		if(own.onValueCommitted) {
			own.onValueCommitted(committed);
		}
	};

	const focusInput = () => {
		const input = memo.input;

		if(input) {
			const length = input.value.length;

			input.setSelectionRange(length, length);
			input.focus();
		}
	};

	const allowedKeys = () => {
		const parts = formatterFor(own.locale, own.format).formatToParts(-11111.1);
		const literal = parts
			.filter((part) => !["integer", "fraction", "exponentInteger", "compact"].includes(part.type))
			.flatMap((part) => Array.from(part.value).concat(/\p{Zs}/u.test(part.value) ? [" "] : []));
		const percent = own.format && own.format.style === "percent" ? ["%", "٪", "％", "﹪"] : [];
		const minus = minWithDefault < 0 || own.allowOutOfRange ? MINUS_SIGNS : [];

		return new Set(BASE_NON_NUMERIC_SYMBOLS.concat([localeDetails(own.locale, own.format).decimal], literal, percent, PLUS_SIGNS, minus)
			.filter((key) => minus.length || !ANY_MINUS_DETECT_RE.test(key)));
	};

	// The value moves the text whenever input sync is on (not mid-typing).
	effect(() => {
		const next = formatNumber(current(), own.locale, own.format);

		if(untracked(() => live.sync) && untracked(() => live.text) !== next) {
			live.text = next;
		}
	});

	const controller = {
		size,
		fieldId: own.id || uid("number-field"),
		min: own.min,
		max: own.max,
		minWithDefault,
		maxWithDefault,
		locale: own.locale,
		format: own.format,
		live,
		memo,
		current,
		disabled,
		readOnly,
		required: () => Boolean(read(own.required)),
		stepAmount,
		setValue,
		increment,
		commit,
		focusInput,
		allowedKeys
	};

	const root = el("div", Object.assign({}, rest, {
		"data-slot": "number-field",
		"data-size": size,
		"data-disabled": () => (disabled() ? "" : null),
		"data-readonly": () => (readOnly() ? "" : null),
		"data-scrubbing": () => (live.scrubbing ? "" : null),
		class: cn("flex w-full flex-col items-start gap-2", own.class)
	}), ...children);

	const formAttributes = Object.fromEntries(Object.entries({ name: own.name, min: own.min, max: own.max }).filter(([, attribute]) => attribute !== undefined));
	const hidden = el("input", Object.assign(formAttributes, {
		type: "number",
		"aria-hidden": "true",
		tabindex: "-1",
		step: own.step === undefined ? 1 : own.step,
		disabled,
		readonly: readOnly,
		required: () => Boolean(read(own.required)),
		style: own.name ? HIDDEN_NAMED_INPUT_STYLE : HIDDEN_INPUT_STYLE
	}));

	effect(() => {
		const next = current();

		hidden.value = next === null ? "" : String(next);
	});

	hidden.addEventListener("focus", focusInput);
	// Browser autofill writes the hidden input.
	hidden.addEventListener("change", () => {
		if(!disabled() && !readOnly()) {
			setValue(Number.isNaN(hidden.valueAsNumber) ? null : hidden.valueAsNumber, { reason: "none" });
		}
	});

	NumberFieldContext.provide(root, controller);

	const fragment = document.createDocumentFragment();

	fragment.append(root, hidden);

	return fragment;
};

// --- parts ------------------------------------------------------------------

const sizeOf = (own, field) => own.size || (field && field.size) || "default";

/** `NumberFieldGroup(props?, …children)` — the bordered row of input + buttons. */
export const NumberFieldGroup = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "size"]);
	const node = el("div", Object.assign({ role: "group" }, rest, { "data-slot": "number-field-group" }), ...children);

	return NumberFieldContext.watch(node, (field) => {
		node.setAttribute("class", read(cn(numberFieldGroupVariants({ size: sizeOf(own, field) }), own.class)));

		if(field) {
			effect(() => {
				if(field.disabled()) {
					node.setAttribute("data-disabled", "");
				} else {
					node.removeAttribute("data-disabled");
				}
			});
		}
	});
};

/** `NumberFieldInput(props?)` — the text input. */
export const NumberFieldInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "size"]);
	const node = el("input", Object.assign({
		type: "text",
		inputmode: "numeric",
		autocomplete: "off",
		autocorrect: "off",
		spellcheck: "false",
		"aria-roledescription": "Number field"
	}, rest, { "data-slot": "number-field-input" }));
	const field = () => NumberFieldContext.find(node).value;
	const editable = () => field() && !field().disabled() && !field().readOnly();

	node.addEventListener("input", () => {
		const f = field();

		if(!f) {
			return;
		}

		f.live.sync = false;

		const text = node.value;

		if(text.trim() === "") {
			f.live.text = text;
			f.setValue(null, { reason: "input-clear" });
			return;
		}

		const allowed = f.allowedKeys();
		const valid = Array.from(text).every((ch) => NUMERAL_RE.test(ch) || ANY_MINUS_DETECT_RE.test(ch) || allowed.has(ch) || /\p{Cf}/u.test(ch));

		if(!valid) {
			// React's controlled input snaps back to the last accepted text.
			node.value = f.live.text;
			return;
		}

		f.live.text = text;

		const parsed = parseNumber(text, f.locale, f.format);

		if(parsed !== null) {
			f.setValue(parsed, { reason: "input-change" });
		}
	});

	node.addEventListener("keydown", (event) => {
		const f = field();

		if(event.defaultPrevented || !editable()) {
			return;
		}

		const manual = !f.live.sync;
		const allowed = f.allowedKeys();
		const text = f.live.text;
		const start = node.selectionStart;
		const end = node.selectionEnd;
		const allSelected = start === 0 && end === text.length;
		const selectionHas = (index) => start !== null && end !== null && index >= start && index < end;
		const details = localeDetails(f.locale, f.format);
		const signAllowed = [[ANY_MINUS_DETECT_RE, ANY_MINUS_RE], [ANY_PLUS_DETECT_RE, ANY_PLUS_RE]].reduce((acc, [detect, global]) => {
			if(detect.test(event.key) && Array.from(allowed).some((key) => detect.test(key))) {
				const existing = text.search(global);

				return !(ANY_MINUS_DETECT_RE.test(text) || ANY_PLUS_DETECT_RE.test(text)) || allSelected || (existing !== -1 && selectionHas(existing));
			}

			return acc;
		}, allowed.has(event.key));
		const symbolAllowed = [details.decimal, details.currency, details.percentSign].filter(Boolean).reduce((acc, symbol) => {
			if(event.key === symbol) {
				const index = text.indexOf(symbol);

				return index === -1 || allSelected || selectionHas(index);
			}

			return acc;
		}, signAllowed);
		const isStepKey = event.key === "ArrowUp" || event.key === "ArrowDown";

		if(event.keyCode === 229 || (event.altKey && !isStepKey) || event.ctrlKey || event.metaKey || symbolAllowed || NUMERAL_RE.test(event.key) || NAVIGATE_KEYS.includes(event.key)) {
			return;
		}

		const boundary = (() => {
			if(event.key === "Home" && f.min !== undefined) {
				return f.min;
			}

			if(event.key === "End" && f.max !== undefined) {
				return f.max;
			}

			return null;
		})();

		if(event.key.length > 1 && !isStepKey && boundary === null) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();

		if(!isStepKey && boundary === null) {
			return;
		}

		const currentValue = manual ? parseNumber(text, f.locale, f.format) : null;

		f.live.sync = true;

		if(isStepKey && !manual) {
			f.memo.lastChanged = f.current();
		}

		const changed = isStepKey
			? f.increment(f.stepAmount(event), { direction: event.key === "ArrowUp" ? 1 : -1, currentValue, event, reason: "keyboard" })
			: f.setValue(boundary, { reason: "keyboard", event });

		if(changed) {
			f.commit(f.memo.lastChanged);
		}
	});

	node.addEventListener("blur", () => {
		const f = field();

		if(!f || f.disabled() || f.readOnly()) {
			return;
		}

		const manual = !f.live.sync;
		const pending = f.memo.pendingCommit;
		const text = f.live.text;

		f.live.sync = true;

		if(text.trim() === "") {
			f.setValue(null, { reason: "input-clear" });

			if(manual || pending || f.current() !== null) {
				f.commit(null);
			}

			return;
		}

		const parsed = parseNumber(text, f.locale, f.format);

		if(parsed === null) {
			return;
		}

		const committed = (() => {
			if(hasRounding(f.format)) {
				return removeFloatingPointErrors(parsed, f.format);
			}

			return manual ? parsed : f.current();
		})();
		const update = f.current() !== committed;

		if(update) {
			f.setValue(committed, { reason: "input-blur" });
		}

		const final = update ? f.memo.lastChanged : committed;

		if(manual || update || pending) {
			f.commit(final);
		}

		const canonical = formatNumber(final, f.locale, f.format);

		if(f.live.text !== canonical) {
			f.live.text = canonical;
		}
	});

	node.addEventListener("paste", (event) => {
		const f = field();

		if(event.defaultPrevented || !editable() || !event.clipboardData) {
			return;
		}

		event.preventDefault();

		const pasted = event.clipboardData.getData("text/plain") || "";
		const start = node.selectionStart || 0;
		const next = f.live.text.slice(0, start) + pasted + f.live.text.slice(node.selectionEnd || 0);
		const parsed = parseNumber(next, f.locale, f.format);

		if(parsed !== null) {
			f.live.sync = false;
			f.setValue(parsed, { reason: "input-paste" });
			f.live.text = next;
			node.setSelectionRange(start + pasted.length, start + pasted.length);
		}
	});

	return NumberFieldContext.watch(node, (f) => {
		node.setAttribute("class", read(cn(numberFieldInputVariants({ size: sizeOf(own, f) }), own.class)));

		if(!f) {
			return;
		}

		f.memo.input = node;
		node.id = f.fieldId;

		effect(() => {
			const text = f.live.text;

			if(node.value !== text) {
				node.value = text;
			}
		});

		effect(() => {
			node.disabled = f.disabled();
			node.readOnly = f.readOnly();
			node.required = f.required();
		});
	});
};

// TODO(qrp-shadcdn): utils/merge.js files `border-s-0` / `border-e-0` under
// border colors, so a caller's `border-input` drops them (tailwind-merge keeps
// them: they are logical border widths). Put the side width back unless the
// caller set a width for that side itself.
const SIDE_WIDTH_RE = { s: /^border-(s|x)(-\d+)?$|^border(-\d+)?$/, e: /^border-(e|x)(-\d+)?$|^border(-\d+)?$/ };

const stepperClass = (size, isIncrement, userClass) => {
	const side = isIncrement ? "border-s-0" : "border-e-0";
	const merged = read(cn(numberFieldButtonVariants({ size }), isIncrement ? "rounded-e-md border-s-0" : "rounded-s-md border-e-0", userClass));
	const tokens = merged.split(/\s+/).filter(Boolean);
	const userTokens = String(read(cn(userClass)) || "").split(/\s+/);
	const sideRe = SIDE_WIDTH_RE[isIncrement ? "s" : "e"];

	if(tokens.includes(side) || userTokens.some((token) => sideRe.test(token.replace(/!$/, "")))) {
		return merged;
	}

	return tokens.concat([side]).join(" ");
};

const stepper = (isIncrement) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "size", "disabled"]);
	const slot = isIncrement ? "number-field-increment" : "number-field-decrement";
	const direction = isIncrement ? 1 : -1;
	const node = el("button", Object.assign({
		type: "button",
		tabindex: "-1",
		"aria-label": isIncrement ? "Increase" : "Decrease",
		style: "-webkit-user-select: none; user-select: none;"
	}, rest, { "data-slot": slot }), ...(children.length ? children : [isIncrement ? PlusIcon() : MinusIcon()]));
	const field = () => NumberFieldContext.find(node).value;
	const timers = { start: null, tick: null, pointerType: "" };

	const isDisabled = (f) => {
		const value = f.current();
		const atBoundary = value !== null && (isIncrement ? value >= f.maxWithDefault : value <= f.minWithDefault);

		return Boolean(read(own.disabled)) || f.disabled() || atBoundary;
	};

	const tick = (event) => {
		const f = field();

		return f.increment(f.stepAmount(event), { direction, event, reason: isIncrement ? "increment-press" : "decrement-press" });
	};

	const stop = () => {
		clearTimeout(timers.start);
		clearInterval(timers.tick);
		timers.start = null;
		timers.tick = null;
	};

	// Typed text that hasn't been committed becomes the value before stepping.
	const commitTyped = (f) => {
		const typed = !f.live.sync;

		f.live.sync = true;

		if(!typed) {
			f.memo.lastChanged = f.current();
			return;
		}

		const parsed = parseNumber(f.live.text, f.locale, f.format);

		if(parsed !== null) {
			f.setValue(parsed, { reason: isIncrement ? "increment-press" : "decrement-press" });
		}
	};

	node.addEventListener("pointerdown", (event) => {
		const f = field();

		if(!f || event.defaultPrevented || event.button || f.readOnly() || isDisabled(f)) {
			return;
		}

		timers.pointerType = event.pointerType;
		commitTyped(f);
		f.memo.lastChanged = null;

		if(event.pointerType === "touch") {
			return;
		}

		f.focusInput();
		event.preventDefault();
		stop();

		const release = () => {
			stop();
			f.commit(f.memo.lastChanged === null ? f.current() : f.memo.lastChanged);
		};

		window.addEventListener("pointerup", release, { once: true });

		if(!tick(event)) {
			stop();
			return;
		}

		timers.start = setTimeout(() => {
			timers.tick = setInterval(() => {
				if(isDisabled(f) || !tick(event)) {
					stop();
				}
			}, CHANGE_VALUE_TICK_DELAY);
		}, START_AUTO_CHANGE_DELAY);
	});

	node.addEventListener("mouseleave", stop);
	node.addEventListener("mouseup", stop);

	node.addEventListener("click", (event) => {
		const f = field();
		const pointerType = timers.pointerType;

		timers.pointerType = "";

		// A mouse/pen press already stepped on pointerdown.
		if(!f || event.defaultPrevented || f.readOnly() || isDisabled(f) || (event.detail > 0 && pointerType && pointerType !== "touch")) {
			return;
		}

		commitTyped(f);

		const previous = f.current();

		tick(event);

		const committed = f.memo.lastChanged === null ? f.current() : f.memo.lastChanged;

		if(committed !== previous) {
			f.commit(committed);
		}
	});

	onDispose(stop);

	return NumberFieldContext.watch(node, (f) => {
		node.setAttribute("class", stepperClass(sizeOf(own, f), isIncrement, own.class));

		if(!f) {
			return;
		}

		node.setAttribute("aria-controls", f.fieldId);

		effect(() => {
			const off = isDisabled(f);

			node.disabled = off;
			node.setAttribute("aria-disabled", String(off));

			if(off) {
				node.setAttribute("data-disabled", "");
				stop();
			} else {
				node.removeAttribute("data-disabled");
			}
		});
	});
};

/** `NumberFieldDecrement(props?, icon?)` — steps down; a minus icon by default. */
export const NumberFieldDecrement = stepper(false);

/** `NumberFieldIncrement(props?, icon?)` — steps up; a plus icon by default. */
export const NumberFieldIncrement = stepper(true);

const CursorGrowIcon = () => el("svg", {
	fill: "black",
	height: "14",
	stroke: "white",
	viewBox: "0 0 24 14",
	width: "26",
	xmlns: "http://www.w3.org/2000/svg"
}, el("path", { d: "M19.5 5.5L6.49737 5.51844V2L1 6.9999L6.5 12L6.49737 8.5L19.5 8.5V12L25 6.9999L19.5 2V5.5Z" }));

/**
 * `NumberFieldScrubArea({ label, direction = "horizontal", pixelSensitivity = 2 })`
 * — a label you drag sideways to change the value (Pointer Lock with a
 * virtual cursor, like Base UI).
 */
export const NumberFieldScrubArea = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "label", "direction", "pixelSensitivity"]);
	const vertical = own.direction === "vertical";
	const sensitivity = own.pixelSensitivity || PIXEL_SENSITIVITY;
	const label = Label({ class: "cursor-ew-resize" }, own.label);
	const node = el("span", Object.assign({ role: "presentation", style: "touch-action: none; -webkit-user-select: none; user-select: none;" }, rest, {
		"data-slot": "number-field-scrub-area",
		class: cn("flex cursor-ew-resize", own.class)
	}), label, ...children);
	const field = () => NumberFieldContext.find(node).value;

	node.addEventListener("pointerdown", (event) => {
		const f = field();

		if(!f || event.defaultPrevented || event.button || f.disabled() || f.readOnly()) {
			return;
		}

		const touch = event.pointerType === "touch";
		const cursor = touch ? null : el("span", { role: "presentation", style: CURSOR_STYLE, class: "drop-shadow-[0_1px_1px_#0008] filter" }, CursorGrowIcon());
		const coords = { x: event.clientX - 13, y: event.clientY - 7 };
		const place = () => {
			if(cursor) {
				cursor.style.transform = `translate3d(${coords.x}px,${coords.y}px,0)`;
			}
		};
		const wrap = (coord, half, low, high) => {
			if(coord + half < low) {
				return high - half;
			}

			if(coord + half > high) {
				return low - half;
			}

			return coord;
		};
		const scrub = { delta: 0, moved: false };

		if(event.pointerType === "mouse") {
			event.preventDefault();
			f.focusInput();
		}

		f.live.scrubbing = true;

		const onMove = (move) => {
			move.preventDefault();
			coords.x = wrap(Math.round(coords.x + move.movementX), 13, 0, window.innerWidth);
			coords.y = wrap(Math.round(coords.y + move.movementY), 7, 0, window.innerHeight);
			place();

			const delta = vertical ? move.movementY : move.movementX;
			const total = scrub.delta + delta;

			if(Math.abs(total) < sensitivity) {
				scrub.delta = total;
				return;
			}

			scrub.delta = 0;
			scrub.moved = true;

			const amount = (vertical ? -move.movementY : move.movementX) * f.stepAmount(move);

			if(amount !== 0) {
				f.live.sync = true;
				f.increment(Math.abs(amount), { direction: amount >= 0 ? 1 : -1, event: move, reason: "scrub" });
			}
		};

		const onUp = () => {
			window.removeEventListener("pointermove", onMove, true);
			window.removeEventListener("pointerup", onUp, true);

			try {
				document.exitPointerLock();
			} catch(_error) {
				// Pointer lock was never granted.
			}

			if(cursor) {
				cursor.remove();
			}

			f.live.scrubbing = false;
			f.commit(f.memo.lastChanged === null ? f.current() : f.memo.lastChanged);
		};

		window.addEventListener("pointermove", onMove, true);
		window.addEventListener("pointerup", onUp, true);

		if(cursor && document.body.requestPointerLock) {
			Promise.resolve()
				.then(() => document.body.requestPointerLock())
				.then(() => {
					if(f.live.scrubbing) {
						document.body.append(cursor);
						place();
					}
				})
				.catch(() => null);
		}
	});

	return NumberFieldContext.watch(node, (f) => {
		if(f) {
			label.setAttribute("for", f.fieldId);
		}
	});
};
