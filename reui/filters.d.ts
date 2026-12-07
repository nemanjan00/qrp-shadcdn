/** Filters — a filter bar (chips) or a nested builder over a query tree (ReUI, MIT, Keenthemes). */

import type { Renderable } from "@nemanjan00/qrp";
import type { BaseProps, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

/* ------------------------------- Query tree ------------------------------- */

export type FilterCombinator = "and" | "or";

export interface FilterRule<V = unknown> {
	id: string;
	type: "rule";
	path: string[];
	/** `""` is a real, unfinished state: an attribute picked, no condition yet. */
	operator: string;
	value: V | undefined;
	negated?: boolean;
}

export interface FilterGroupNode<V = unknown> {
	id: string;
	type: "group";
	combinator: FilterCombinator;
	rules: FilterNode<V>[];
}

export type FilterNode<V = unknown> = FilterRule<V> | FilterGroupNode<V>;
export type FilterQuery<V = unknown> = FilterGroupNode<V>;

export type FilterChangeReason = "add" | "update" | "remove" | "duplicate" | "negate" | "reorder" | "combinator" | "clear";

export interface FilterChangeDetails<V = unknown, O = unknown> {
	reason: FilterChangeReason;
	rule: FilterRule<V> | null;
	field: FilterField<V, O> | null;
}

/* -------------------------------- Operators ------------------------------- */

export type FilterOperatorArity = "none" | "one" | "many" | "range";

export interface FilterOperator {
	value: string;
	label: string;
	arity?: FilterOperatorArity;
	inverse?: string;
	hidden?: boolean;
}

export type FilterValueType = "text" | "number" | "range" | "select" | "multiselect" | "boolean";

/* --------------------------------- Fields --------------------------------- */

export interface FilterOption<O = unknown> {
	value: string;
	label: string;
	icon?: Renderable;
	description?: string;
	keywords?: string[];
	disabled?: boolean;
	exclusive?: boolean;
	data?: O;
}

export interface FilterLoadContext {
	signal: AbortSignal;
	cursor?: string;
}

export interface FilterLoadResult<O = unknown> {
	items: FilterOption<O>[];
	nextCursor?: string;
	hasMore?: boolean;
}

export interface FilterValueDisplayContext<V = unknown, O = unknown> {
	value: V | undefined;
	values: unknown[];
	field: FilterField<V, O>;
	operator: FilterOperator;
	options: FilterOption<O>[];
	labels: FilterLabels;
}

export interface FilterValidateContext<V = unknown, O = unknown> extends FilterValueDisplayContext<V, O> {
	arity: FilterOperatorArity;
	rule: FilterRule<V>;
}

export interface FilterField<V = unknown, O = unknown> {
	id: string;
	label: string;
	/** A node (copied per use), or a function returning one. */
	icon?: Renderable | (() => Renderable);
	description?: string;
	keywords?: string[];
	count?: number;
	/** Children: this field is a branch the picker drills into. */
	fields?: FilterField<V, O>[];
	selectable?: boolean;
	disabled?: boolean;
	type?: FilterValueType;
	options?: FilterOption<O>[];
	loadOptions?: (query: string, context: FilterLoadContext) => FilterOption<O>[] | Promise<FilterOption<O>[] | FilterLoadResult<O>>;
	resolveValues?: (values: string[]) => FilterOption<O>[] | Promise<FilterOption<O>[]>;
	operators?: FilterOperator[] | ((field: FilterField<V, O>) => FilterOperator[]);
	defaultOperator?: string;
	/** An editor function, or the name of one in `editors`. */
	editor?: string | FilterEditor<V, O>;
	renderValue?: (context: FilterValueDisplayContext<V, O>) => Renderable;
	valueText?: (context: FilterValueDisplayContext<V, O>) => string;
	placeholder?: string;
	searchable?: boolean;
	pinSelected?: boolean;
	sortSelected?: "none" | "label" | "snapshot";
	validate?: (context: FilterValidateContext<V, O>) => string | null | undefined | false;
	/** Classes for this field's option panel. */
	className?: string;
	/** Carried through untouched (a storage column name, say). */
	column?: string;
	data?: unknown;
}

/* --------------------------------- Editors -------------------------------- */

export type FilterEditorHost = "create" | "amend";

export interface FilterOptionsState<O = unknown> {
	readonly items: FilterOption<O>[];
	readonly loading: boolean;
	readonly error: boolean;
	readonly hasMore: boolean;
	readonly query: string;
	setQuery(query: string): void;
	loadMore(): void;
	retry(): void;
	resolve(value: string): FilterOption<O> | undefined;
}

export interface FilterCommitOptions {
	close?: boolean;
}

export interface FilterEditorProps<V = unknown, O = unknown> {
	field: FilterField<V, O>;
	operator: FilterOperator;
	/** The live draft (a getter: read it inside thunks to track it). */
	readonly value: V | undefined;
	onValueChange(value: V | undefined): void;
	host: FilterEditorHost;
	/** Spread on the element that should take focus when the editor opens. */
	autoFocusProps: Record<string, string>;
	commit(value?: V, options?: FilterCommitOptions): void;
	cancel(): void;
	back(): void;
	options: FilterOptionsState<O>;
	labels: FilterLabels;
	size: "sm" | "default";
	announce(message: string): void;
}

export type FilterEditor<V = unknown, O = unknown> = (props: FilterEditorProps<V, O>) => Renderable;

export const FilterTextEditor: FilterEditor<any, any>;
export const FilterNumberEditor: FilterEditor<any, any>;
export const FilterRangeEditor: FilterEditor<any, any>;
export const FilterSelectEditor: FilterEditor<any, any>;
export const FilterMultiSelectEditor: FilterEditor<any, any>;
export const FilterBooleanEditor: FilterEditor<any, any>;
export const DEFAULT_FILTER_EDITORS: Record<FilterValueType, FilterEditor<any, any>>;
export function resolveFilterEditor(field: FilterField<any, any> | undefined, operator: FilterOperator | undefined, editors?: Record<string, FilterEditor<any, any>>): FilterEditor<any, any> | null;

/* --------------------------------- Labels --------------------------------- */

/** Every word the bar draws. Strings, or functions for the counted/positional ones. */
export interface FilterLabels {
	[key: string]: string | ((...args: any[]) => string);
}

export const DEFAULT_FILTER_LABELS: FilterLabels;
export function resolveFilterLabels(labels?: Partial<FilterLabels>): FilterLabels;

export interface FilterIssue {
	nodeId: string;
	column: "field" | "operator" | "value" | "group";
	reason: string;
	message?: string;
}

export function filterIssueLabel(issue: FilterIssue, labels: FilterLabels): string;

/* --------------------------------- Filters -------------------------------- */

export interface FilterEmptyStateContext {
	labels: FilterLabels;
	readOnly: boolean;
	mode: "popover" | "inline";
	addFilter(): void;
	addGroup(): void;
}

export interface FiltersProps<V = unknown, O = unknown> extends BaseProps {
	/** The field schema (nested via `fields`). */
	fields: MaybeThunk<FilterField<V, O>[]>;
	/** Controlled query: value, thunk or `[state, key]`. */
	query?: Controllable<FilterQuery<V>>;
	defaultQuery?: FilterQuery<V>;
	onQueryChange?: (query: FilterQuery<V>, details: FilterChangeDetails<V, O>) => void;
	/** Return false to veto a change. */
	onBeforeQueryChange?: (query: FilterQuery<V>, details: FilterChangeDetails<V, O>) => boolean | void;
	labels?: MaybeThunk<Partial<FilterLabels>>;
	operatorLabels?: MaybeThunk<Record<string, string>>;
	editors?: Record<string, FilterEditor<any, any>>;
	/** `"basic"`: a row of chips. `"advanced"`: the nested builder. */
	variant?: MaybeThunk<"basic" | "advanced">;
	advancedMode?: MaybeThunk<"popover" | "inline">;
	advancedAlign?: MaybeThunk<"start" | "center" | "end">;
	/** Rows reorder by drag and Alt+arrows (advanced), chips by Alt+arrows. */
	reorderable?: MaybeThunk<boolean>;
	size?: MaybeThunk<"sm" | "default">;
	disabled?: MaybeThunk<boolean>;
	readOnly?: MaybeThunk<boolean>;
	onConvertToAdvanced?: () => void;
	menuClassName?: string;
	fieldPickerClassName?: string;
	pathCollapse?: MaybeThunk<"none" | "start" | "middle">;
	maxPathSegments?: MaybeThunk<number>;
	/** Replaces the Add filter / Advanced filter trigger. */
	trigger?: Renderable;
	showClear?: MaybeThunk<boolean>;
	renderValue?: (context: FilterValueDisplayContext<V, O>) => Renderable;
	renderChip?: (rule: FilterRule<V>) => Renderable;
	renderEmpty?: (context: FilterEmptyStateContext) => Renderable;
	/** Seed for minted rule and group ids. */
	idPrefix?: string;
}

export const Filters: QsComponent<FiltersProps<any, any>>;
export function filtersBarVariants(props?: { size?: MaybeThunk<"sm" | "default">; class?: ClassValue }): string | (() => string);

/* ------------------------------- Query model ------------------------------ */

export function isFilterRule<V>(node: FilterNode<V>): node is FilterRule<V>;
export function isFilterGroup<V>(node: FilterNode<V>): node is FilterGroupNode<V>;
export function createFilterRule<V = unknown>(input: { id: string; path: string[]; operator?: string; value?: V; negated?: boolean }): FilterRule<V>;
export function createFilterGroup<V = unknown>(input: { id: string; combinator?: FilterCombinator; rules?: FilterNode<V>[] }): FilterGroupNode<V>;
export function createFilterQuery<V = unknown>(rules?: FilterNode<V>[], combinator?: FilterCombinator, id?: string): FilterQuery<V>;
export function flattenFilterRules<V>(query: FilterGroupNode<V>): FilterRule<V>[];
export function flattenFilterConditions<V>(query: FilterGroupNode<V>): FilterRule<V>[];
export function isFilterRuleComplete(rule: FilterRule<any>): boolean;
export function countFilterRules(query: FilterGroupNode<any>): number;
export function isFilterQueryEmpty(query: FilterGroupNode<any>): boolean;
export function collectFilterIssues<V>(query: FilterQuery<V>, arityOf: (rule: FilterRule<V>) => FilterOperatorArity | null, validateOf?: (rule: FilterRule<V>) => string | null | undefined | false): FilterIssue[];
export function findFilterNode<V>(query: FilterQuery<V>, id: string): { node: FilterNode<V>; parent: FilterGroupNode<V> | null; index: number } | null;
export function findFilterRule<V>(query: FilterQuery<V>, id: string): FilterRule<V> | null;
export function updateFilterRule<V>(query: FilterQuery<V>, id: string, updates: Partial<Omit<FilterRule<V>, "id" | "type">>): FilterQuery<V>;
export function removeFilterNode<V>(query: FilterQuery<V>, id: string): FilterQuery<V>;
export function insertFilterNode<V>(query: FilterQuery<V>, node: FilterNode<V>, parentId?: string, index?: number): FilterQuery<V>;
export function duplicateFilterNode<V>(query: FilterQuery<V>, id: string, nextId: () => string): FilterQuery<V>;
export function setFilterCombinator<V>(query: FilterQuery<V>, groupId: string, combinator: FilterCombinator): FilterQuery<V>;
export function toggleFilterCombinator<V>(query: FilterQuery<V>, groupId: string): FilterQuery<V>;
export function moveFilterNode<V>(query: FilterQuery<V>, id: string, delta: number): FilterQuery<V>;
export function moveFilterNodeTo<V>(query: FilterQuery<V>, id: string, parentId: string, index: number): FilterQuery<V>;
export function copyFilterNodeTo<V>(query: FilterQuery<V>, id: string, parentId: string, index: number, nextId: () => string): FilterQuery<V>;
export function wrapFilterNodeInGroup<V>(query: FilterQuery<V>, id: string, groupId: string, combinator?: FilterCombinator): FilterQuery<V>;
export function unwrapFilterGroup<V>(query: FilterQuery<V>, groupId: string): FilterQuery<V>;
export function clearFilterQuery<V>(query: FilterQuery<V>): FilterQuery<V>;
export function pruneFilterQuery<V>(query: FilterQuery<V>): FilterQuery<V>;

/* --------------------------------- Schema --------------------------------- */

export interface FilterIndex<V = unknown, O = unknown> {
	byPath: Map<string, FilterField<V, O>>;
	childrenOf: Map<string, FilterField<V, O>[]>;
	parentOf: Map<string, string>;
	all: { field: FilterField<V, O>; path: string[] }[];
	roots: FilterField<V, O>[];
	signature: string;
}

export type FilterPathSegment<V = unknown, O = unknown> = { type: "field"; field: FilterField<V, O> } | { type: "ellipsis"; hidden: FilterField<V, O>[] };

export const FILTER_FIELD_PICKER_CLASS: string;
export const FILTER_MENU_CLASS: string;
export const FILTER_MENU_LABEL_CLASS: string;
export const FILTER_ROOT_KEY: string;
export function joinFilterPath(path: string[]): string;
export function splitFilterPath(key: string): string[];
export function computeFilterSchemaSignature(fields: FilterField<any, any>[]): string;
export function buildFilterIndex<V, O>(fields: FilterField<V, O>[], previous?: FilterIndex<V, O> | null, precomputedSignature?: string): FilterIndex<V, O>;
export function getFilterField<V, O>(index: FilterIndex<V, O>, path: string[]): FilterField<V, O> | undefined;
export function getFilterFieldChain<V, O>(index: FilterIndex<V, O>, path: string[]): FilterField<V, O>[];
export function getFilterChildren<V, O>(index: FilterIndex<V, O>, path: string[]): FilterField<V, O>[];
export function isFilterBranch(field: FilterField<any, any>): boolean;
export function isFilterFieldSelectable(field: FilterField<any, any>): boolean;
export function isFilterFieldPickable(field: FilterField<any, any>): boolean;
export function getFilterFieldCount(field: FilterField<any, any>): number;
export function formatFilterPath(index: FilterIndex<any, any>, path: string[], separator: string): string;
export function collapseFilterPath<V, O>(chain: FilterField<V, O>[], options?: { maxSegments?: number; collapse?: "none" | "start" | "middle" }): FilterPathSegment<V, O>[];
export function filterCombinatorSlot(index: number): "where" | "toggle" | "echo";
export function foldFilterText(text: string): string;
export function normalizeFilterQuery(query: string): string;
export function matchesFilterQuery(field: { label: string; keywords?: string[] }, normalizedQuery: string): boolean;
export function filterFilterLevel<T extends { label: string; keywords?: string[] }>(fields: T[], normalizedQuery: string): T[];
export function searchFilterDeep<V, O>(index: FilterIndex<V, O>, normalizedQuery: string, limit?: number): { field: FilterField<V, O>; path: string[] }[];
export function filterFilterOptions<O>(options: FilterOption<O>[], normalizedQuery: string): FilterOption<O>[];
export function applyFilterExclusiveSelection(next: string[], previous: string[], isExclusive: (value: string) => boolean): string[];
export function createFilterIdFactory(seed: string): () => string;
export function warnFilterOnce(key: string, message: string): void;
export function resetFilterWarnings(): void;
export function findFilterSchemaIssues(fields: FilterField<any, any>[], resolveOperators: (field: FilterField<any, any>) => FilterOperator[]): {
	duplicatePaths: string[];
	emptyIds: string[];
	emptyBranches: string[];
	unknownDefaultOperators: string[];
};

/* -------------------------------- Operators ------------------------------- */

export const DEFAULT_FILTER_OPERATOR_LABELS: Record<string, string>;
export const DEFAULT_FILTER_VALUE_TYPE: FilterValueType;
export const DEFAULT_FILTER_OPERATORS: Record<FilterValueType, FilterOperator[]>;
export function createFilterOperators(labels: Record<string, string>): Record<FilterValueType, FilterOperator[]>;
export function resolveFilterOperators(field: FilterField<any, any>, catalog?: Record<FilterValueType, FilterOperator[]>): FilterOperator[];
export function visibleFilterOperators(operators: FilterOperator[]): FilterOperator[];
export function getFilterOperator(operators: FilterOperator[], value: string | null | undefined): FilterOperator | undefined;
export function getFilterArity(operator: FilterOperator | undefined): FilterOperatorArity;
export function operatorTakesValue(operator: FilterOperator | undefined): boolean;
export function getDefaultFilterOperator(field: FilterField<any, any>, operators: FilterOperator[]): string | undefined;
export function negateFilterOperator(operator: FilterOperator | undefined, operators: FilterOperator[], negated?: boolean): { operator: string | null; negated: boolean };
export function coerceFilterValue(value: unknown, from: FilterOperator | undefined, to: FilterOperator | undefined): unknown;

/* ---------------------------------- Draft --------------------------------- */

export type FilterDraftStep = "field" | "operator" | "value";

export interface FilterDraft<V = unknown> {
	step: FilterDraftStep;
	status: "editing" | "ready";
	ruleId: string | null;
	path: string[];
	cascaderPath: string[];
	operator: string | null;
	value: V | undefined;
	query: string;
}

export function createFilterDraft<V = unknown>(cascaderPath?: string[]): FilterDraft<V>;
export function filterDraftReducer<V>(draft: FilterDraft<V> | null, action: { type: string; [key: string]: unknown }): FilterDraft<V> | null;
export function isFilterDraftCommittable(draft: FilterDraft<any> | null): boolean;

/* ------------------------------ Lock and size ----------------------------- */

export interface FilterFlags {
	disabled?: boolean;
	readOnly?: boolean;
	size?: "sm" | "default";
}

export function isFilterLocked(flags: FilterFlags): boolean;
export function filterReadOnlyProps(flags: FilterFlags): { "aria-disabled": "true"; "data-readonly": "" } | null;
export function filterControlSizes(flags: FilterFlags): { button: "sm" | "default"; icon: "icon-sm" | "icon" };

/* ---------------------------------- Dates --------------------------------- */

export interface FilterRelativeDate {
	unit: "day" | "week" | "month" | "year";
	offset: number;
}

/** A stored date: one absolute day (`yyyy-MM-dd`), or one relative to today; `time` is `HH:mm`. */
export type FilterDateValue = { date: string; time?: string } | { relative: FilterRelativeDate; time?: string };

export const FILTER_DATE_FORMAT: string;
export const RELATIVE_TODAY: Readonly<FilterRelativeDate>;
export const RELATIVE_TOMORROW: Readonly<FilterRelativeDate>;
export const RELATIVE_YESTERDAY: Readonly<FilterRelativeDate>;
export const RELATIVE_NEXT_WEEK: Readonly<FilterRelativeDate>;
export function applyFilterRelative(relative: FilterRelativeDate, now: Date): Date;
export function resolveFilterDate(value: FilterDateValue | null | undefined, now?: Date): Date | null;
export function toFilterDateValue(date: Date, time?: string): FilterDateValue;
export function parseFilterDate(text: string, now?: Date): FilterDateValue | null;
export function formatFilterDate(value: FilterDateValue | null | undefined, now?: Date, pattern?: string): string;
export function isFilterTime(time: string): boolean;
