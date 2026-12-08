/**
 * components/input-otp.js — InputOTP: one-time-code input with per-character
 * slots, in the model of the `input-otp` package: one real (transparent)
 * <input> covers the slots, so typing, paste, autofill and SMS one-time-code
 * suggestions all work natively.
 *
 *   InputOTP({ maxLength: 6, value: [form, "code"], pattern: REGEXP_ONLY_DIGITS, onComplete },
 *     InputOTPGroup(InputOTPSlot({ index: 0 }), InputOTPSlot({ index: 1 }), InputOTPSlot({ index: 2 })),
 *     InputOTPSeparator(),
 *     InputOTPGroup(InputOTPSlot({ index: 3 }), InputOTPSlot({ index: 4 }), InputOTPSlot({ index: 5 })))
 *
 * https://ui.shadcn.com/docs/components/input-otp
 */

import { el, state, effect } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, part, controllable } from "../utils/index.js";
import { MinusIcon } from "../icons/index.js";

export const REGEXP_ONLY_DIGITS = "^\\d+$";
export const REGEXP_ONLY_CHARS = "^[a-zA-Z]+$";
export const REGEXP_ONLY_DIGITS_AND_CHARS = "^[a-zA-Z0-9]+$";

export const InputOTPGroup = part("div", "input-otp-group", "flex items-center");

// The fake caret of each slot (shown only while the slot is active and empty).
const carets = new WeakMap();

export const InputOTPSlot = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["index", "class"]);
	// The character is the slot's own text, like input-otp's `{char}`.
	const slot = el("div", Object.assign({
		"data-slot": "input-otp-slot",
		"data-index": String(own.index || 0),
		"data-active": "false",
		class: cn("relative flex h-9 w-9 items-center justify-center border-y border-r border-input text-sm shadow-xs transition-all outline-none first:rounded-l-md first:border-l last:rounded-r-md aria-invalid:border-destructive data-[active=true]:z-10 data-[active=true]:border-ring data-[active=true]:ring-[3px] data-[active=true]:ring-ring/50 data-[active=true]:aria-invalid:border-destructive data-[active=true]:aria-invalid:ring-destructive/20 dark:bg-input/30 dark:data-[active=true]:aria-invalid:ring-destructive/40", own.class)
	}, rest), document.createTextNode(""));

	carets.set(slot, el("div", {
		class: "pointer-events-none absolute inset-0 flex items-center justify-center"
	}, el("div", { class: "h-4 w-px animate-caret-blink bg-foreground duration-1000" })));

	return slot;
};

/** Show a slot's character, and its caret only while it has one (input-otp's hasFakeCaret). */
const paintSlot = (slot, char, active) => {
	const caret = carets.get(slot);
	const text = slot.firstChild;

	if(text.nodeValue !== char) {
		text.nodeValue = char;
	}

	slot.setAttribute("data-active", String(active));

	if(active && char === "") {
		if(caret.parentNode !== slot) {
			slot.append(caret);
		}
	} else {
		caret.remove();
	}
};

export const InputOTPSeparator = (...args) => {
	const { props, children } = parseArgs(args);

	return el("div", Object.assign({ "data-slot": "input-otp-separator", role: "separator" }, props), ...(children.length ? children : [MinusIcon()]));
};

const toRegExp = (pattern) => {
	if(!pattern) {
		return null;
	}

	return pattern instanceof RegExp ? pattern : new RegExp(pattern);
};

/**
 * `InputOTP(props, ...groups)`.
 *
 * @param {object} props
 * @param {number} props.maxLength number of characters
 * @param {*} [props.value] string; value, thunk, or `[state, "key"]`
 * @param {Function} [props.onValueChange] (value) => void — like every other control
 * @param {Function} [props.onChange] alias of onValueChange (input-otp's name)
 * @param {Function} [props.onComplete] (value) => void, once all slots are filled
 * @param {string|RegExp} [props.pattern] allowed full value, e.g. REGEXP_ONLY_DIGITS
 * @param {boolean} [props.disabled]
 * @param {string} [props.containerClassName] classes for the slot container
 * @param {string} [props.class] classes for the real <input>
 * @returns {HTMLElement} the container
 */
export const InputOTP = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["maxLength", "maxlength", "value", "defaultValue", "onValueChange", "onChange", "onComplete", "pattern", "class", "containerClassName", "disabled"]);
	const maxLength = Number(own.maxLength || own.maxlength) || 6;
	const pattern = toRegExp(own.pattern);
	const onValueChange = own.onValueChange || own.onChange;
	const value = controllable(own.value === undefined ? own.defaultValue : own.value, "", onValueChange);
	const ui = state({ focused: false });
	const digits = own.pattern === REGEXP_ONLY_DIGITS;

	// Named by default; a caller's id (a <label for>), aria-label or
	// aria-labelledby takes over, as with input-otp's bare <input>.
	const labelled = ["id", "aria-label", "aria-labelledby"].some((key) => rest[key] !== undefined);

	const input = el("input", Object.assign({
		"data-slot": "input-otp",
		"data-input-otp": "true",
		autocomplete: "one-time-code",
		inputmode: digits ? "numeric" : "text",
		spellcheck: false,
		maxLength,
		disabled: own.disabled,
		class: cn("disabled:cursor-not-allowed", own.class),
		style: {
			position: "absolute",
			inset: "0",
			width: "100%",
			height: "100%",
			opacity: "0",
			color: "transparent",
			caretColor: "transparent",
			background: "transparent",
			border: "0",
			outline: "none",
			fontSize: "16px",
			pointerEvents: "all"
		}
	}, labelled ? {} : { "aria-label": "One-time code" }, rest));

	// input-otp's DOM: the slots, then the input in an overlay box; the
	// container is positioned inline. `data-input-otp-container` marks it.
	const container = el("div", {
		"data-input-otp-container": "true",
		class: cn("flex items-center gap-2 has-disabled:opacity-50", own.containerClassName),
		style: { position: "relative", cursor: "text", userSelect: "none", pointerEvents: "none" }
	}, ...children, el("div", { style: { position: "absolute", inset: "0", pointerEvents: "none" } }, input));

	const slots = [...container.querySelectorAll("[data-slot=input-otp-slot]")];

	const keepCaretAtEnd = () => {
		const end = input.value.length;

		input.setSelectionRange(end, end);
	};

	input.addEventListener("input", () => {
		const next = input.value.slice(0, maxLength);
		const previous = value.get() || "";

		if(next !== "" && pattern && !pattern.test(next)) {
			input.value = previous;
			keepCaretAtEnd();

			return;
		}

		value.set(next);
		keepCaretAtEnd();

		if(next.length === maxLength && own.onComplete) {
			own.onComplete(next);
		}
	});

	input.addEventListener("focus", () => {
		ui.focused = true;
		keepCaretAtEnd();
	});

	input.addEventListener("blur", () => {
		ui.focused = false;
	});

	["click", "keyup", "select"].forEach((type) => input.addEventListener(type, keepCaretAtEnd));

	effect(() => {
		const current = value.get() || "";

		if(input.value !== current) {
			input.value = current;
		}

		slots.forEach((slot) => {
			const index = Number(slot.getAttribute("data-index"));
			const char = current[index] || "";
			const active = ui.focused && index === Math.min(current.length, maxLength - 1);

			paintSlot(slot, char, active);
		});
	});

	return container;
};
