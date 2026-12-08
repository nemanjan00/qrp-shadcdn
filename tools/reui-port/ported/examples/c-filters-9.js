// Ported from ReUI's c-filters-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Input, InputGroup, InputGroupAddon, InputGroupInput, InputGroupText, InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, Textarea, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Filters, createFilterQuery, createFilterRule } from "@nemanjan00/qrp-shadcdn/reui/filters";
import { Banknote, Globe, KeyRound, Tags } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const asArray = value => Array.isArray(value) ? value : [];
const toNumber = raw => {
	const parsed = Number(raw.replace(/,/g, ""));
	return raw.trim() === "" || Number.isNaN(parsed) ? undefined : parsed;
};

/**
 * One panel width for the whole example, and it is the shipped text editor's.
 *
 * These four editors replace built-in ones, so they are measured against them
 * rather than against each other: `w-64` is what `FilterTextEditor` sizes its
 * panel to, and a bar whose custom editors each picked their own width would
 * resize its popover every time a different chip was opened. The access code
 * editor below is the one exception, and it says why.
 */
const PANEL = "flex w-64 flex-col gap-2 p-2";

/** The footer the shipped editors draw, to the pixel. */
const FOOTER = "flex items-center justify-end gap-1.5 pt-1";

/** A helper line under a control. Carries the error wording too. */
const HELPER = "text-muted-foreground text-xs";

/* -------------------------------------------------------------------------- */
/*                              Money, one or two                             */
/* -------------------------------------------------------------------------- */

/**
 * An input group carrying the unit, so the value never has to.
 *
 * Storing "$1,200/mo" would make every consumer parse the display back out
 * again. The currency and the period are ADDONS instead: the input holds a bare
 * number, the group says what the number means, and the chip's `renderValue`
 * puts the symbol back for reading.
 *
 * One editor answers both arities. `range` renders two groups joined by
 * `rangeSeparator`, which is the word `valueRange` puts between the bounds on
 * the chip, so the editor and the chip read as one sentence. It used to say
 * `and`, and the chip has never said that.
 */
function AmountEditor({
	value,
	onValueChange,
	commit,
	cancel,
	labels,
	field,
	operator,
	autoFocusProps
}) {
	const dual = operator.arity === "range";
	const tuple = Array.isArray(value) ? value : [];
	const single = typeof value === "number" ? value : undefined;
	const s = state({
		from: (() => dual ? String(tuple[0] ?? "") : String(single ?? ""))(),
		to: (() => dual ? String(tuple[1] ?? "") : "")()
	});
	// Takes both halves rather than reading state, because a change handler runs
	// BEFORE its own setState lands: deriving the draft from `from` inside the
	// `from` handler would publish the previous keystroke every time.
	const draft = (low, high) => {
		if (!dual) return toNumber(low);
		const start = toNumber(low);
		const end = toNumber(high);
		return start === undefined || end === undefined ? undefined : [start, end];
	};
	const money = children => InputGroup(InputGroupAddon(InputGroupText("$")), children, InputGroupAddon({
		align: "inline-end"
	}, InputGroupText("/mo")));
	const onKeyDown = event => {
		if (event.key === "Enter") {
			event.preventDefault();
			commit(draft(s.from, s.to));
		}
		if (event.key === "Escape") {
			event.preventDefault();
			event.stopPropagation();
			cancel();
		}
	};
	return el("div", {
		class: PANEL
	}, money(InputGroupInput({
		...autoFocusProps,
		inputMode: "decimal",
		value: () => s.from,
		"aria-label": dual ? labels.rangeFrom(field.label) : field.label,
		placeholder: field.placeholder,
		oninput: event => {
			s.from = event.target.value;
			onValueChange(draft(event.target.value, s.to));
		},
		onkeydown: onKeyDown
	})), dual ? [el("span", {
		class: cn(HELPER, "ps-1")
	}, labels.rangeSeparator), money(InputGroupInput({
		inputMode: "decimal",
		value: () => s.to,
		"aria-label": labels.rangeTo(field.label),
		oninput: event => {
			s.to = event.target.value;
			onValueChange(draft(s.from, event.target.value));
		},
		onkeydown: onKeyDown
	}))] : null, el("div", {
		class: FOOTER
	}, Button({
		variant: "ghost",
		size: "sm",
		onclick: cancel
	}, labels.discard), Button({
		size: "sm",
		onclick: () => commit(draft(s.from, s.to))
	}, labels.apply)));
}

/* -------------------------------------------------------------------------- */
/*                              A pasted term list                            */
/* -------------------------------------------------------------------------- */

/** A textarea, so a list of terms is pasted rather than typed one at a time. */
function KeywordList({
	value,
	onValueChange,
	commit,
	cancel,
	autoFocusProps,
	labels,
	field
}) {
	const current = asArray(value);
	const s = state({
		text: (() => current.join("\n"))()
	});
	const hintId = uid("filters-hint");
	const parse = raw => raw.split("\n").map(line => line.trim()).filter(Boolean);
	return el("div", {
		class: PANEL
	}, Textarea({
		...autoFocusProps,
		rows: 4,
		value: () => s.text,
		"aria-label": field.label,
		"aria-describedby": hintId,
		placeholder: field.placeholder,
		oninput: event => {
			s.text = event.target.value;
			onValueChange(parse(event.target.value));
		},
		onkeydown: event => {
			// Enter is a newline here, so the commit key has to be the modified
			// one. Escape still discards, as it does in every other editor.
			if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
				event.preventDefault();
				commit(parse(s.text));
			}
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				cancel();
			}
		}
	}), el("span", {
		id: hintId,
		class: HELPER
	}, "One per line"), el("div", {
		class: FOOTER
	}, Button({
		variant: "ghost",
		size: "sm",
		onclick: cancel
	}, labels.discard), Button({
		size: "sm",
		onclick: () => commit(parse(s.text))
	}, labels.apply)));
}

/* -------------------------------------------------------------------------- */
/*                             A fixed width code                             */
/* -------------------------------------------------------------------------- */

/**
 * A value with a known LENGTH, so completion is the commit.
 *
 * There is no Apply here and no Escape handler either: the control knows when
 * the value is whole, so `onComplete` closes the popover, and an incomplete code
 * is never written into the query at all. Dismissing by clicking away discards
 * the draft the same way `cancel` would.
 *
 * The one panel here that is NOT `PANEL`. Six slots are a measured object whose
 * width is the style's own control size, from mira's 28px to sera's 40px, so
 * the panel takes its width from the control rather than the other way round.
 * At `w-64` the slots would sit in a pool of empty space in mira and overflow
 * it in sera.
 */
function AccessCodeEditor({
	value,
	onValueChange,
	commit,
	field,
	autoFocusProps
}) {
	return el("div", {
		class: "p-2"
	}, InputOTP({
		...autoFocusProps,
		maxLength: 6,
		value: typeof value === "string" ? value : "",
		"aria-label": field.label,
		inputMode: "text",
		pattern: "^[a-zA-Z0-9]*$",
		onValueChange: next => onValueChange(next.toUpperCase()),
		onComplete: next => commit(next.toUpperCase())
	}, InputOTPGroup(InputOTPSlot({
		index: 0
	}), InputOTPSlot({
		index: 1
	}), InputOTPSlot({
		index: 2
	})), InputOTPSeparator(), InputOTPGroup(InputOTPSlot({
		index: 3
	}), InputOTPSlot({
		index: 4
	}), InputOTPSlot({
		index: 5
	}))));
}

/* -------------------------------------------------------------------------- */
/*                            A validated free text                           */
/* -------------------------------------------------------------------------- */

const DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/**
 * Free text that refuses to commit while it is wrong.
 *
 * Validation belongs to the editor, not to the primitive: what counts as a
 * legal value is a field's own business, and a core that tried to own it would
 * need a schema language nobody asked for. The editor simply declines to call
 * `commit`, so an invalid draft can never reach the query and the chip never
 * shows a value the backend will reject.
 */
function DomainEditor({
	value,
	onValueChange,
	commit,
	cancel,
	labels,
	field,
	autoFocusProps
}) {
	const s = state({
		text: (() => typeof value === "string" ? value : "")()
	});
	const hintId = uid("filters-hint");
	const invalid = () => s.text.trim() !== "" && !DOMAIN.test(s.text.trim());
	const submit = () => {
		if (invalid() || s.text.trim() === "") return;
		commit(s.text.trim().toLowerCase());
	};
	return el("div", {
		class: PANEL
	}, Input({
		...autoFocusProps,
		value: () => s.text,
		"aria-label": field.label,
		"aria-invalid": () => String(invalid()),
		"aria-describedby": hintId,
		placeholder: field.placeholder,
		oninput: event => {
			s.text = event.target.value;
			onValueChange(event.target.value);
		},
		onkeydown: event => {
			if (event.key === "Enter") {
				event.preventDefault();
				submit();
			}
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				cancel();
			}
		}
	}), el("span", {
		id: hintId,
		"aria-live": "polite",
		class: () => cn(HELPER, invalid() && "text-destructive")
	}, () => invalid() ? "Needs a dot, as in acme.com" : "example.com"), el("div", {
		class: FOOTER
	}, Button({
		variant: "ghost",
		size: "sm",
		onclick: cancel
	}, labels.discard), Button({
		size: "sm",
		disabled: () => invalid(),
		onclick: submit
	}, labels.apply)));
}

/* -------------------------------------------------------------------------- */
/*                                   Schema                                   */
/* -------------------------------------------------------------------------- */

const fields = [{
	id: "spend",
	label: "Monthly spend",
	type: "number",
	// Ships with a range operator selected, so the editor opens as two groups.
	defaultOperator: "between",
	placeholder: "0",
	editor: AmountEditor,
	renderValue: ({
		value,
		labels
	}) => Array.isArray(value) ? labels.valueRange(`$${Number(value[0]).toLocaleString()}`, `$${Number(value[1]).toLocaleString()}`) : typeof value === "number" ? `$${value.toLocaleString()}` : "any amount",
	icon: lucideIcon("banknote", Banknote, {})
}, {
	id: "keywords",
	label: "Keywords",
	type: "multiselect",
	defaultOperator: "has_any_of",
	placeholder: "onboarding\nchurn\nrenewal",
	editor: KeywordList,
	// The first term, plus what it stands in for. A pasted list collapses to
	// "5 selected" by default, which names none of them; the leading term with
	// an overflow count beside it is the same treatment c-filters-1 gives a
	// stack of people, and it fits in the same space.
	renderValue: ({
		values
	}) => values.length === 0 ? "none" : el("span", {
		class: "flex items-center gap-1.5"
	}, String(values[0]), values.length > 1 ? el("span", {
		class: "text-muted-foreground text-xs tabular-nums"
	}, "+", values.length - 1) : null),
	icon: lucideIcon("tags", Tags, {})
}, {
	id: "accessCode",
	label: "Access code",
	type: "text",
	// Only the two operators a fixed width code can answer. A `contains` on a
	// six character code would be a filter nobody means.
	operators: [{
		value: "is",
		label: "is",
		inverse: "is_not"
	}, {
		value: "is_not",
		label: "is not",
		inverse: "is"
	}],
	defaultOperator: "is",
	editor: AccessCodeEditor,
	renderValue: ({
		value
	}) => typeof value === "string" && value ? el("span", {
		class: "font-mono tracking-wider"
	}, value) : "any code",
	icon: lucideIcon("key-round", KeyRound, {})
}, {
	id: "domain",
	label: "Domain",
	type: "text",
	defaultOperator: "is",
	placeholder: "acme.com",
	editor: DomainEditor,
	icon: lucideIcon("globe", Globe, {})
}];
export default function Pattern() {
	const s = state({
		query: (() => createFilterQuery([createFilterRule({
			id: "seed-1",
			path: ["spend"],
			operator: "between",
			value: [500, 2500]
		}), createFilterRule({
			id: "seed-2",
			path: ["accessCode"],
			operator: "is",
			value: "R7K2QX"
		}),
		/*
      THREE chips, not four, and the arithmetic decides which three.
       The bar is a wrapping row whose chips sit in an inner toolbar, and a
      flex child that wraps internally claims its whole line, so a fourth chip
      that spills does not simply take a second row: it hands the toolbar both
      rows and strands Add filter and Clear alone on a third. At the width a
      catalog card gives this bar (1128px) the four chips run 1164 to 1314
      across the styles, against a budget of 977 to 1036.
       Keywords is the one that goes, and the arithmetic picks it rather than
      taste. Spend is the widest chip in every style, but it is the input
      group this example leads with, so it stays and one of the other three
      goes. Only dropping Keywords clears the budget in all eight: spend, code
      and domain run 839 to 943. Keeping Keywords instead wraps in four styles
      (with domain) or six (with code). Its editor and its overflow display
      are one press of Add filter away.
    */
		createFilterRule({
			id: "seed-3",
			path: ["domain"],
			operator: "is",
			value: "acme.com"
		})]))()
	});
	return Filters({
		fields: fields,
		query: () => s.query,
		onQueryChange: value => {
			s.query = value;
		},
		showClear: true
	});
}
