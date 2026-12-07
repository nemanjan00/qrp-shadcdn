/**
 * reui/filters.js — Filters: a filter bar over a query TREE. The basic chrome
 * is a row of chips (attribute, condition, value, kebab) with an Add filter
 * popover; the advanced chrome is a nested builder over the same tree
 * (`variant: "advanced"`, in a popover or inline). Every edit goes through one
 * mutation boundary, so `disabled`, `readOnly` and `onBeforeQueryChange` gate
 * them all.
 *
 *   Filters({ fields, query: () => s.query, onQueryChange: (next) => { s.query = next; }, showClear: true })
 *   Filters({ variant: "advanced", advancedMode: "inline", reorderable: true, fields, query, onQueryChange })
 *
 * The query model, operators, labels and date helpers are pure functions
 * (reui/filters.core.js, reui/filters.date.js), exported here too.
 *
 * Ported from ReUI (https://reui.io/docs/components/filters, MIT, Keenthemes).
 */

export {
	Filters,
	filtersBarVariants,
	DEFAULT_FILTER_EDITORS,
	resolveFilterEditor,
	FilterTextEditor,
	FilterNumberEditor,
	FilterRangeEditor,
	FilterSelectEditor,
	FilterMultiSelectEditor,
	FilterBooleanEditor
} from "./filters.chrome.js";
export * from "./filters.core.js";
export * from "./filters.date.js";
