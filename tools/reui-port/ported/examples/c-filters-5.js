// Ported from ReUI's c-filters-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, untracked } from "@nemanjan00/qrp";
import { Button, Calendar, Input } from "@nemanjan00/qrp-shadcdn";
import { Filters, createFilterQuery, createFilterRule, formatFilterDate, parseFilterDate, resolveFilterDate, toFilterDateValue } from "@nemanjan00/qrp-shadcdn/reui/filters";
import { Calendar as CalendarGlyph, CalendarRange } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/**
 * One date value, or two.
 *
 * The tuple is what an `arity: "range"` operator carries, matching how every
 * other range in the primitive is stored: a plain array the host normalises to
 * `values` for free.
 */

const isRange = value => Array.isArray(value);

/* -------------------------------------------------------------------------- */
/*                              Panel geometry                                */
/* -------------------------------------------------------------------------- */

/**
 * The grid IS the panel's width, and its height is the whole budget.
 *
 * The chip's value popover is `w-auto`, so whatever this editor measures, the
 * popover measures. An earlier version put a fixed `w-72` on the panel and left
 * the calendar at its natural size inside it, and a calendar is seven columns
 * of `--cell-size`: 224px in most styles, 196 in nova and lyra, 168 in mira,
 * never 288. So every style drew a strip of empty popover down one side of the
 * grid. The cell is PINNED here instead, so seven of them is a width this file
 * knows, and the calendar's own padding goes to zero because the panel already
 * carries some.
 *
 * The row gap is the height half, and it was the one that overflowed. The
 * shadcn calendar gives every week `mt-2`, so a 28px cell runs on a 36px pitch:
 * flush across, airy down, and six of those gaps are 48px of a popover that has
 * roughly 380 to spend before it flips up over the bar it is anchored to. The
 * two arbitrary variants below out-specify the defaults they replace (both are
 * a descendant selector against a bare utility class), so the grid tightens
 * without the primitive being touched. `tbody tr` rather than `.rdp-week`
 * because the table is the calendar's own markup, not a class name it happens
 * to carry.
 *
 * One constant, both panels: a single date and a range are the same grid at the
 * same density, and the range simply draws two of them.
 */
const DAY_GRID = "p-0 [--cell-size:--spacing(7)] [&_.rdp-month]:gap-2 [&_tbody_tr]:mt-1";

/* -------------------------------------------------------------------------- */
/*                                One date                                    */
/* -------------------------------------------------------------------------- */

/**
 * Two ways to say one day, and no third.
 *
 * A box that parses a phrase and a grid that takes a click. The panel used to
 * carry a Today / Yesterday pair under the grid as well, and both of those are
 * words the box above already understands, so the row was a third route to a
 * value that had two - and 44px of a popover that has to open inside the card
 * without covering the chip it belongs to. The placeholder is what carries the
 * vocabulary now, which is where a control's own instructions belong.
 */
// `props` is read through, not destructured: `props.value` is the editor's
// live draft (a getter), which React re-renders this body with.
function SingleDateBody(props) {
	const {
		onValueChange,
		commit,
		cancel,
		autoFocusProps,
		field
	} = props;
	const current = () => isRange(props.value) ? props.value[0] : props.value;
	const s = state({
		text: formatFilterDate(untracked(current))
	});
	const selected = () => resolveFilterDate(current()) ?? undefined;
	return el("div", {
		class: "flex flex-col gap-2 p-2"
	}, Input({
		...autoFocusProps,
		value: () => s.text,
		placeholder: "today, next friday...",
		"aria-label": field.label,
		oninput: event => {
			s.text = event.target.value;
			// Null means nothing matched, so a half-typed phrase never wipes the
			// value the user already had.
			const parsed = parseFilterDate(event.target.value);
			if (parsed) onValueChange(parsed);
		},
		onkeydown: event => {
			if (event.key === "Enter") {
				event.preventDefault();
				commit(parseFilterDate(s.text) ?? untracked(current));
			}
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				cancel();
			}
		}
	}), Calendar({
		mode: "single",
		class: DAY_GRID,
		selected: selected,
		defaultMonth: untracked(selected),
		onSelect: date => {
			if (date) commit(toFilterDateValue(date));
		}
	}));
}

/* -------------------------------------------------------------------------- */
/*                                Two dates                                   */
/* -------------------------------------------------------------------------- */

/** Relative on both ends, so a saved view keeps meaning "the last 7 days". */
const RANGE_PRESETS = [["Last 7 days", [{
	relative: {
		unit: "day",
		offset: -6
	}
}, {
	relative: {
		unit: "day",
		offset: 0
	}
}]], ["Last 30 days", [{
	relative: {
		unit: "day",
		offset: -29
	}
}, {
	relative: {
		unit: "day",
		offset: 0
	}
}]]];
function DateRangeBody(props) {
	const {
		onValueChange,
		commit,
		cancel,
		autoFocusProps,
		labels
	} = props;
	const tuple = () => isRange(props.value) ? props.value : undefined;
	const from = () => resolveFilterDate(tuple()?.[0]) ?? undefined;
	const to = () => resolveFilterDate(tuple()?.[1]) ?? undefined;
	return el("div", {
		class: "flex flex-col gap-2 p-2"
	}, el("div", {
		class: "grid grid-cols-2 gap-1.5"
	}, RANGE_PRESETS.map(([label, preset], index) => Button({
		...(index === 0 ? autoFocusProps : {}),
		variant: "outline",
		size: "sm",
		onclick: () => commit(preset)
	}, label))), Calendar({
		mode: "range",
		numberOfMonths: 2,
		class: DAY_GRID,
		selected: () => ({
			from: from(),
			to: to()
		}),
		defaultMonth: untracked(from),
		onSelect: range => {
			if (!range?.from) return;
			onValueChange([toFilterDateValue(range.from), toFilterDateValue(range.to ?? range.from)]);
		}
	}), el("div", {
		class: "-mx-2 flex items-center justify-end gap-1.5 border-t px-2 pt-2"
	}, Button({
		variant: "ghost",
		size: "sm",
		onclick: cancel
	}, labels.discard), Button({
		size: "sm",
		disabled: () => !tuple(),
		onclick: () => commit()
	}, labels.apply)));
}

/**
 * A date control the CONSUMER owns.
 *
 * The primitive deliberately ships no date editor: every product wants a
 * different one, and baking a half-opinionated calendar into the core would put
 * a date library in every install. An editor is a plain component that receives
 * the draft value, the chosen OPERATOR and what commit means, so this one reads
 * the operator's arity and shows one calendar or two without the primitive
 * knowing anything about dates.
 */
function DateEditor(props) {
	return props.operator.arity === "range" ? DateRangeBody(props) : SingleDateBody(props);
}

/* -------------------------------------------------------------------------- */
/*                                   Schema                                   */
/* -------------------------------------------------------------------------- */

/** Dates need their own operator set, since the core ships none. */
const dateOperators = [{
	value: "is",
	label: "is",
	inverse: "is_not"
}, {
	value: "is_not",
	label: "is not",
	inverse: "is"
}, {
	value: "is_before",
	label: "is before",
	inverse: "is_on_or_after"
}, {
	value: "is_after",
	label: "is after",
	inverse: "is_on_or_before"
}, {
	value: "is_on_or_before",
	label: "is on or before",
	inverse: "is_after"
}, {
	value: "is_on_or_after",
	label: "is on or after",
	inverse: "is_before"
}, {
	value: "between",
	label: "is between",
	arity: "range",
	inverse: "not_between"
}, {
	value: "not_between",
	label: "is not between",
	arity: "range",
	inverse: "between"
}, {
	value: "empty",
	label: "is empty",
	arity: "none",
	inverse: "not_empty"
}, {
	value: "not_empty",
	label: "is not empty",
	arity: "none",
	inverse: "empty"
}];

/**
 * The value as one plain string. `renderValue` draws the chip, but the
 * ACCESSIBLE name falls back to `String(value)`, and a date token is an
 * object, so without this the chip announced "[object Object]" to exactly the
 * audience the visible phrase is hidden from. One function serves both hooks.
 */
const dateText = (value, valueRange) => {
	const typed = value;
	if (isRange(typed)) {
		return valueRange(formatFilterDate(typed[0]), formatFilterDate(typed[1]));
	}
	return formatFilterDate(typed) || "Select time";
};

/**
 * The icon arrives as an argument rather than being built inside.
 *
 * The shadcn CLI rewrites an `IconPlaceholder` attribute to a real import at
 * install time and only accepts string LITERALS, so the five names have to be
 * written out at the call site. Everything the two fields genuinely share - the
 * operator catalog, the editor, both value hooks - stays here.
 */
const dateField = (id, label, defaultOperator, icon) => ({
	id,
	label,
	operators: dateOperators,
	defaultOperator,
	// A component, assignable directly: `FilterEditorRef` accepts a concrete
	// editor on an unknown-typed field.
	editor: DateEditor,
	// The chip shows the PHRASE, so "today" keeps saying today rather than
	// freezing to the day the filter was made.
	renderValue: ({
		value,
		labels
	}) => dateText(value, labels.valueRange),
	// And the same phrase as TEXT, which is what the accessible names, the
	// titles and the advanced builder's cell read. Required alongside a
	// `renderValue` whenever the stored value does not stringify.
	valueText: ({
		value,
		labels
	}) => dateText(value, labels.valueRange),
	icon
});

// Two fields, one per control: the single picker opens on "is", the two-month
// picker on "is between". Either field reaches either control by changing the
// condition, which is the point of an editor that reads the operator's arity.
const fields = [dateField("createdAt", "Created", "is", lucideIcon("calendar", CalendarGlyph, {})), dateField("window", "Active window", "between", lucideIcon("calendar-range", CalendarRange, {}))];
export default function Pattern() {
	const s = state({
		query: (() => createFilterQuery([createFilterRule({
			id: "seed-1",
			path: ["window"],
			operator: "between",
			value: [{
				relative: {
					unit: "day",
					offset: -6
				}
			}, {
				relative: {
					unit: "day",
					offset: 0
				}
			}]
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
