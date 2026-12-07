/**
 * reui/filters.core.js — the pure half of Filters: the query tree and its
 * edits, the schema index, the operator catalog, the English copy and the
 * create-flow reducer. No DOM, no qrp: every function here is a table test.
 * Ported from ReUI (https://reui.io/docs/components/filters, MIT, Keenthemes).
 */

/* -------------------------------------------------------------------------- */
/*                                 Query tree                                 */
/* -------------------------------------------------------------------------- */

export const isFilterRule = (node) => node.type === "rule";

export const isFilterGroup = (node) => node.type === "group";

/**
 * A rule. `id` is passed in, never generated here, so a server render and a
 * client render agree on it.
 *
 * @param {object} input
 * @param {string} input.id
 * @param {string[]} input.path field path, root first
 * @param {string} input.operator "" while no condition is chosen
 * @param {*} [input.value]
 * @param {boolean} [input.negated]
 */
export const createFilterRule = (input) => {
	const rule = {
		id: input.id,
		type: "rule",
		path: input.path,
		operator: input.operator,
		value: input.value
	};

	if(input.negated) {
		rule.negated = true;
	}

	return rule;
};

/** A group: `{ id, combinator?, rules? }`. */
export const createFilterGroup = (input) => ({
	id: input.id,
	type: "group",
	combinator: input.combinator || "and",
	rules: input.rules || []
});

/** An empty query. The root is always a group, never a bare array. */
export const createFilterQuery = (rules = [], combinator = "and", id = "root") => ({ id, type: "group", combinator, rules });

/** Every rule in the tree, depth first. Groups are flattened away. */
export const flattenFilterRules = (query) => {
	const walk = (node) => (isFilterRule(node) ? [node] : node.rules.flatMap(walk));

	return walk(query);
};

/** Whether a rule has a condition yet; `operator: ""` is a real, unfinished state. */
export const isFilterRuleComplete = (rule) => rule.operator !== "";

const valuesOf = (value) => {
	if(value === undefined || value === null) {
		return [];
	}

	return Array.isArray(value) ? value : [value];
};

/**
 * Flattens a query to conditions. Lossy: safe only when every group shares the
 * root's combinator. Incomplete rules are left out.
 */
export const flattenFilterConditions = (query) => flattenFilterRules(query)
	.filter(isFilterRuleComplete)
	.map((rule) => ({
		path: rule.path,
		field: rule.path[0],
		operator: rule.operator,
		values: valuesOf(rule.value),
		negated: Boolean(rule.negated)
	}));

/** How many rules the query holds, at any depth. */
export const countFilterRules = (query) => flattenFilterRules(query).length;

/** Whether the query would match everything. */
export const isFilterQueryEmpty = (query) => countFilterRules(query) === 0;

const isBlankFilterValue = (value) => value === undefined || value === null || value === "";

const compareFilterBounds = (from, to) => {
	if(typeof from === "number" && typeof to === "number") {
		return Number.isNaN(from) || Number.isNaN(to) ? null : from - to;
	}

	if(from instanceof Date && to instanceof Date) {
		const a = from.getTime();
		const b = to.getTime();

		return Number.isNaN(a) || Number.isNaN(b) ? null : a - b;
	}

	if(typeof from === "string" && typeof to === "string") {
		const a = Date.parse(from);
		const b = Date.parse(to);

		return Number.isNaN(a) || Number.isNaN(b) ? null : a - b;
	}

	return null;
};

const issueFor = (child, arity, validateOf) => {
	if(!isFilterRuleComplete(child)) {
		return { nodeId: child.id, column: "operator", reason: "missing-operator" };
	}

	if(arity === "none") {
		return null;
	}

	const values = valuesOf(child.value);

	if(arity === "range") {
		if(values.length < 2 || isBlankFilterValue(values[0]) || isBlankFilterValue(values[1])) {
			return { nodeId: child.id, column: "value", reason: "incomplete-range" };
		}

		const order = compareFilterBounds(values[0], values[1]);

		return order !== null && order > 0 ? { nodeId: child.id, column: "value", reason: "reversed-range" } : null;
	}

	if(values.length === 0 || values.every(isBlankFilterValue)) {
		return { nodeId: child.id, column: "value", reason: "missing-value" };
	}

	const message = validateOf ? validateOf(child) : null;

	return message ? { nodeId: child.id, column: "value", reason: "custom", message } : null;
};

/**
 * Every reason a query cannot run as written, in document order.
 *
 * @param {object} query
 * @param {Function} arityOf (rule) => arity, or null for a rule it cannot judge
 * @param {Function} [validateOf] (rule) => message or falsy
 * @returns {object[]} `{ nodeId, column, reason, message? }`
 */
export const collectFilterIssues = (query, arityOf, validateOf) => {
	const visit = (group, isRoot) => {
		const own = !isRoot && group.rules.length === 0 ? [{ nodeId: group.id, column: "group", reason: "empty-group" }] : [];

		return own.concat(group.rules.flatMap((child) => {
			if(isFilterGroup(child)) {
				return visit(child, false);
			}

			const arity = arityOf(child);

			if(arity === null) {
				return [];
			}

			const issue = issueFor(child, arity, validateOf);

			return issue ? [issue] : [];
		}));
	};

	return visit(query, true);
};

/** Locates a node and its parent: `{ node, parent, index }`, or null. */
export const findFilterNode = (query, id) => {
	if(query.id === id) {
		return { node: query, parent: null, index: -1 };
	}

	const walk = (group) => group.rules.reduce((found, child, index) => {
		if(found) {
			return found;
		}

		if(child.id === id) {
			return { node: child, parent: group, index };
		}

		return isFilterGroup(child) ? walk(child) : null;
	}, null);

	return walk(query);
};

/** The rule with this id, or null when the id names a group or is unknown. */
export const findFilterRule = (query, id) => {
	const found = findFilterNode(query, id);

	return found && isFilterRule(found.node) ? found.node : null;
};

/** Rebuilds the tree through `transform` on the matching group; untouched subtrees keep identity. */
const rewriteGroup = (group, shouldRewrite, transform) => {
	if(shouldRewrite(group)) {
		return transform(group);
	}

	let changed = false;
	const rules = group.rules.map((child) => {
		if(!isFilterGroup(child)) {
			return child;
		}

		const next = rewriteGroup(child, shouldRewrite, transform);

		if(next !== child) {
			changed = true;
		}

		return next;
	});

	return changed ? Object.assign({}, group, { rules }) : group;
};

/** Replaces a rule's fields. Unknown ids return the query unchanged. */
export const updateFilterRule = (query, id, updates) => rewriteGroup(
	query,
	(group) => group.rules.some((child) => child.id === id && isFilterRule(child)),
	(group) => Object.assign({}, group, {
		rules: group.rules.map((child) => (child.id === id && isFilterRule(child) ? Object.assign({}, child, updates) : child))
	})
);

/** Removes a node, plus any group it empties, all the way up (not the root). */
export const removeFilterNode = (query, id) => {
	const prune = (group) => {
		let changed = false;
		const rules = group.rules.flatMap((child) => {
			if(child.id === id) {
				changed = true;
				return [];
			}

			if(isFilterGroup(child)) {
				const next = prune(child);

				if(next !== child) {
					changed = true;
				}

				return next.rules.length === 0 ? [] : [next];
			}

			return [child];
		});

		return changed ? Object.assign({}, group, { rules }) : group;
	};

	return prune(query);
};

/** Inserts a node into a group (default the root), at `index` or the end. */
export const insertFilterNode = (query, node, parentId, index) => {
	const targetId = parentId === undefined ? query.id : parentId;

	return rewriteGroup(query, (group) => group.id === targetId, (group) => {
		const rules = group.rules.slice();
		const at = index === undefined ? rules.length : Math.max(0, Math.min(index, rules.length));

		rules.splice(at, 0, node);

		return Object.assign({}, group, { rules });
	});
};

const cloneFilterNode = (node, nextId) => {
	if(isFilterRule(node)) {
		return Object.assign({}, node, { id: nextId() });
	}

	const id = nextId();

	return Object.assign({}, node, { id, rules: node.rules.map((child) => cloneFilterNode(child, nextId)) });
};

/** Copies a node in beside the original, under fresh ids all the way down. */
export const duplicateFilterNode = (query, id, nextId) => {
	const found = findFilterNode(query, id);

	if(!found || !found.parent) {
		return query;
	}

	return insertFilterNode(query, cloneFilterNode(found.node, nextId), found.parent.id, found.index + 1);
};

export const setFilterCombinator = (query, groupId, combinator) => rewriteGroup(
	query,
	(group) => group.id === groupId,
	(group) => (group.combinator === combinator ? group : Object.assign({}, group, { combinator }))
);

export const toggleFilterCombinator = (query, groupId) => {
	const found = findFilterNode(query, groupId);

	if(!found || !isFilterGroup(found.node)) {
		return query;
	}

	return setFilterCombinator(query, groupId, found.node.combinator === "and" ? "or" : "and");
};

/** Moves a node within its own group. Out of range moves are no-ops. */
export const moveFilterNode = (query, id, delta) => {
	const found = findFilterNode(query, id);

	if(!found || !found.parent) {
		return query;
	}

	const from = found.index;
	const to = from + delta;

	if(to < 0 || to >= found.parent.rules.length || delta === 0) {
		return query;
	}

	return rewriteGroup(query, (group) => group.id === found.parent.id, (group) => {
		const rules = group.rules.slice();
		const moved = rules.splice(from, 1)[0];

		rules.splice(to, 0, moved);

		return Object.assign({}, group, { rules });
	});
};

const containsFilterNode = (node, id) => node.id === id || (!isFilterRule(node) && node.rules.some((child) => containsFilterNode(child, id)));

const detachFilterNode = (group, id) => {
	let changed = false;
	const rules = group.rules.flatMap((child) => {
		if(child.id === id) {
			changed = true;
			return [];
		}

		if(isFilterGroup(child)) {
			const next = detachFilterNode(child, id);

			if(next !== child) {
				changed = true;
			}

			return [next];
		}

		return [child];
	});

	return changed ? Object.assign({}, group, { rules }) : group;
};

/** Moves a node into another group at an index. Refuses cycles and the root. */
export const moveFilterNodeTo = (query, id, parentId, index) => {
	const found = findFilterNode(query, id);

	if(!found || !found.parent || containsFilterNode(found.node, parentId)) {
		return query;
	}

	const destination = findFilterNode(query, parentId);

	if(!destination || !isFilterGroup(destination.node)) {
		return query;
	}

	const sameParent = found.parent.id === parentId;
	const target = sameParent && found.index < index ? index - 1 : index;

	if(sameParent && target === found.index) {
		return query;
	}

	return insertFilterNode(detachFilterNode(query, id), found.node, parentId, target);
};

/** Copies a node into a group at a position (the Alt-drag). */
export const copyFilterNodeTo = (query, id, parentId, index, nextId) => {
	const found = findFilterNode(query, id);

	if(!found || !found.parent) {
		return query;
	}

	const destination = findFilterNode(query, parentId);

	if(!destination || !isFilterGroup(destination.node)) {
		return query;
	}

	return insertFilterNode(query, cloneFilterNode(found.node, nextId), parentId, index);
};

/** Wraps a node in a new group: the keyboard path to nesting. */
export const wrapFilterNodeInGroup = (query, id, groupId, combinator = "or") => {
	const found = findFilterNode(query, id);

	if(!found || !found.parent) {
		return query;
	}

	return rewriteGroup(query, (group) => group.id === found.parent.id, (group) => Object.assign({}, group, {
		rules: group.rules.map((child) => (child.id === id ? createFilterGroup({ id: groupId, combinator, rules: [child] }) : child))
	}));
};

/** Dissolves a group into its parent, in place. */
export const unwrapFilterGroup = (query, groupId) => {
	if(query.id === groupId) {
		return query;
	}

	const found = findFilterNode(query, groupId);

	if(!found || !found.parent || !isFilterGroup(found.node)) {
		return query;
	}

	return rewriteGroup(query, (group) => group.id === found.parent.id, (group) => {
		const rules = group.rules.slice();

		rules.splice(found.index, 1, ...found.node.rules);

		return Object.assign({}, group, { rules });
	});
};

/** Empties the query, keeping the root's identity fields. */
export const clearFilterQuery = (query) => (query.rules.length === 0 ? query : Object.assign({}, query, { rules: [] }));

/** Drops empty groups and collapses a group whose only child is a group. Call on persist. */
export const pruneFilterQuery = (query) => {
	const prune = (node) => {
		if(isFilterRule(node)) {
			return node;
		}

		const rules = node.rules.map(prune).filter(Boolean);

		if(rules.length === 0) {
			return null;
		}

		if(rules.length === 1 && isFilterGroup(rules[0])) {
			return rules[0];
		}

		return Object.assign({}, node, { rules });
	};

	return Object.assign({}, query, { rules: query.rules.map(prune).filter(Boolean) });
};

/* -------------------------------------------------------------------------- */
/*                                Schema index                                */
/* -------------------------------------------------------------------------- */

/** The FIELD PICKER's panel class, shared by the Add filter popover and the advanced row. */
export const FILTER_FIELD_PICKER_CLASS = "w-auto min-w-56 p-0";

/** One menu size for the chip's kebab and the builder's menus. */
export const FILTER_MENU_CLASS = "w-max min-w-32 max-w-[min(24rem,calc(100vw-2rem))] [&_[data-slot=dropdown-menu-item]]:min-w-0";

/** What a menu row's label span wears. */
export const FILTER_MENU_LABEL_CLASS = "min-w-0 truncate";

/** Root key for `childrenOf`; a control char cannot collide with a field id. */
export const FILTER_ROOT_KEY = "\u0000root";

const PATH_SEPARATOR = "\u0000";

export const joinFilterPath = (path) => path.join(PATH_SEPARATOR);

export const splitFilterPath = (key) => (key === "" ? [] : key.split(PATH_SEPARATOR));

/**
 * A content hash of the schema, so a rebuild with an equal schema reuses the
 * index. Render-ish props (`icon`, `renderValue`, an editor function) count by
 * presence only.
 */
export const computeFilterSchemaSignature = (fields) => {
	const walk = (fieldList, depth) => fieldList.flatMap((field) => {
		const editor = typeof field.editor === "string" ? field.editor : (field.editor ? "fn" : "");
		const options = field.options ? field.options.map((option) => option.value + "~" + option.label + (option.exclusive ? "~x" : "")).join(",") : "";
		const operators = Array.isArray(field.operators) ? field.operators.map((operator) => operator.value).join(",") : (field.operators ? "fn" : "");
		const flags = [field.selectable, field.disabled, field.icon, field.renderValue, field.loadOptions, field.resolveValues].map((flag) => (flag ? "1" : "0")).join("");
		const line = [
			depth + ":" + field.id,
			field.label || "",
			field.type || "",
			field.defaultOperator || "",
			field.column || "",
			flags,
			editor,
			field.keywords ? field.keywords.join(",") : "",
			field.count === undefined ? "" : field.count,
			options,
			operators
		].join("|");

		return [line].concat(field.fields && field.fields.length ? walk(field.fields, depth + 1) : []);
	});

	return walk(fields, 0).join("\n");
};

/**
 * Normalizes a field schema into flat maps: `{ byPath, childrenOf, parentOf,
 * all, roots, signature }`. Duplicate sibling ids are ignored after the first.
 * When `previous` has the same signature it is returned as is.
 */
export const buildFilterIndex = (fields, previous, precomputedSignature) => {
	const signature = precomputedSignature === undefined ? computeFilterSchemaSignature(fields) : precomputedSignature;

	if(previous && previous.signature === signature) {
		return previous;
	}

	const byPath = new Map();
	const childrenOf = new Map();
	const parentOf = new Map();
	const all = [];
	const roots = [];

	const walk = (fieldList, parentPath, parentKey) => {
		const seen = new Set();
		const accepted = fieldList.filter((field) => {
			if(seen.has(field.id)) {
				return false;
			}

			seen.add(field.id);

			const path = parentPath.concat([field.id]);
			const key = joinFilterPath(path);

			if(byPath.has(key)) {
				return false;
			}

			byPath.set(key, field);
			parentOf.set(key, parentKey === FILTER_ROOT_KEY ? "" : parentKey);
			all.push({ field, path });

			if(field.fields && field.fields.length) {
				walk(field.fields, path, key);
			}

			return true;
		});

		childrenOf.set(parentKey, accepted);

		if(parentKey === FILTER_ROOT_KEY) {
			roots.push(...accepted);
		}
	};

	walk(fields, [], FILTER_ROOT_KEY);

	return { byPath, childrenOf, parentOf, all, roots, signature };
};

export const getFilterField = (index, path) => index.byPath.get(joinFilterPath(path));

/** The ancestor chain for a path, root first and the field itself last. */
export const getFilterFieldChain = (index, path) => {
	const chain = [];

	path.every((_segment, at) => {
		const field = index.byPath.get(joinFilterPath(path.slice(0, at + 1)));

		if(field) {
			chain.push(field);
		}

		return Boolean(field);
	});

	return chain;
};

/** Child fields of a path. An empty path is the root level. */
export const getFilterChildren = (index, path) => index.childrenOf.get(path.length === 0 ? FILTER_ROOT_KEY : joinFilterPath(path)) || [];

export const isFilterBranch = (field) => Boolean(field.fields && field.fields.length);

/** Whether a field declares itself filterable: leaves always, a branch only with `selectable`. */
export const isFilterFieldSelectable = (field) => {
	if(field.disabled) {
		return false;
	}

	return isFilterBranch(field) ? Boolean(field.selectable) : true;
};

/** Whether the shipped pickers may commit a field: leaves only. */
export const isFilterFieldPickable = (field) => !field.disabled && !isFilterBranch(field);

/** Trailing count for a branch row. */
export const getFilterFieldCount = (field) => {
	if(field.count !== undefined) {
		return field.count;
	}

	return field.fields ? field.fields.length : 0;
};

/** Renders a path as "Name > First" with the caller's separator. */
export const formatFilterPath = (index, path, separator) => {
	const chain = getFilterFieldChain(index, path);

	return chain.length === 0 ? path.join(separator) : chain.map((field) => field.label).join(separator);
};

/**
 * Shortens an ancestor chain to at most `maxSegments` names: `"none"` (the
 * default), `"start"` (keep the tail) or `"middle"` (keep the root and tail).
 *
 * @returns {object[]} `{ type: "field", field }` | `{ type: "ellipsis", hidden }`
 */
export const collapseFilterPath = (chain, options = {}) => {
	const maxSegments = options.maxSegments === undefined ? 3 : options.maxSegments;
	const collapse = options.collapse || "none";
	const asFields = (fields) => fields.map((field) => ({ type: "field", field }));

	if(collapse === "none" || maxSegments <= 0 || chain.length <= maxSegments) {
		return asFields(chain);
	}

	if(collapse === "start") {
		return [{ type: "ellipsis", hidden: chain.slice(0, chain.length - maxSegments) }].concat(asFields(chain.slice(chain.length - maxSegments)));
	}

	const tailCount = maxSegments - 1;
	const hidden = chain.slice(1, chain.length - tailCount);

	if(hidden.length === 0) {
		return asFields(chain);
	}

	return asFields(chain.slice(0, 1)).concat([{ type: "ellipsis", hidden }], asFields(chain.slice(chain.length - tailCount)));
};

/** Which form the combinator slot before rule `index` takes. */
export const filterCombinatorSlot = (index) => {
	if(index === 0) {
		return "where";
	}

	return index === 1 ? "toggle" : "echo";
};

/** `toLocaleLowerCase`, so Turkish dotted and dotless i fold as a reader expects. */
export const foldFilterText = (text) => text.toLocaleLowerCase();

export const normalizeFilterQuery = (query) => foldFilterText(query.trim());

const matchesText = (item, normalizedQuery) => normalizedQuery === "" ||
	foldFilterText(item.label).includes(normalizedQuery) ||
	Boolean(item.keywords && item.keywords.some((keyword) => foldFilterText(keyword).includes(normalizedQuery)));

/** Whether a field matches a normalized query, by label or keywords. */
export const matchesFilterQuery = (field, normalizedQuery) => matchesText(field, normalizedQuery);

/** Filters one level, preserving input order. */
export const filterFilterLevel = (fields, normalizedQuery) => (normalizedQuery === "" ? fields : fields.filter((field) => matchesText(field, normalizedQuery)));

/** Searches every selectable field at any depth. */
export const searchFilterDeep = (index, normalizedQuery, limit = 200) => {
	if(normalizedQuery === "") {
		return [];
	}

	return index.all.filter((entry) => isFilterFieldSelectable(entry.field) && matchesText(entry.field, normalizedQuery)).slice(0, limit);
};

/** Filters an option list by a normalized query, by label or keywords. */
export const filterFilterOptions = (options, normalizedQuery) => (normalizedQuery === "" ? options : options.filter((option) => matchesText(option, normalizedQuery)));

/**
 * The None rule over two selections: pick the `exclusive` option and it is
 * the only pick, pick anything else and it goes.
 */
export const applyFilterExclusiveSelection = (next, previous, isExclusive) => {
	const held = new Set(previous);
	const added = next.filter((value) => !held.has(value));

	if(added.length === 0) {
		return next;
	}

	const arrived = added.filter(isExclusive).pop();

	if(arrived !== undefined) {
		return [arrived];
	}

	const kept = next.filter((value) => !isExclusive(value));

	return kept.length === next.length ? next : kept;
};

/** A deterministic id generator: `seed1`, `seed2`, … */
export const createFilterIdFactory = (seed) => {
	let counter = 0;

	return () => {
		counter += 1;

		return `${seed}${counter}`;
	};
};

const warned = new Set();

/** Warns once per key. Never throws. */
export const warnFilterOnce = (key, message) => {
	if(warned.has(key)) {
		return;
	}

	warned.add(key);
	console.warn(`[filters] ${message}`);
};

/** Clears the warn-once memory. For tests. */
export const resetFilterWarnings = () => warned.clear();

/** Reported, never thrown: `{ duplicatePaths, emptyIds, emptyBranches, unknownDefaultOperators }`. */
export const findFilterSchemaIssues = (fields, resolveOperators) => {
	const issues = { duplicatePaths: [], emptyIds: [], emptyBranches: [], unknownDefaultOperators: [] };

	const walk = (fieldList, parentPath) => {
		const seen = new Set();

		fieldList.forEach((field) => {
			const label = parentPath.concat([field.id]).join(".");

			if(!field.id) {
				issues.emptyIds.push(label);
			} else if(seen.has(field.id)) {
				issues.duplicatePaths.push(label);
			}

			seen.add(field.id);

			if(field.selectable && field.fields && field.fields.length === 0) {
				issues.emptyBranches.push(label);
			}

			if(field.defaultOperator && !resolveOperators(field).some((operator) => operator.value === field.defaultOperator)) {
				issues.unknownDefaultOperators.push(`${label} -> ${field.defaultOperator}`);
			}

			if(field.fields && field.fields.length) {
				walk(field.fields, parentPath.concat([field.id]));
			}
		});
	};

	walk(fields, []);

	return issues;
};

/* -------------------------------------------------------------------------- */
/*                                  Operators                                 */
/* -------------------------------------------------------------------------- */

export const DEFAULT_FILTER_OPERATOR_LABELS = {
	contains: "contains",
	not_contains: "does not contain",
	starts_with: "starts with",
	ends_with: "ends with",
	is: "is",
	is_not: "is not",
	is_any_of: "is any of",
	is_none_of: "is none of",
	has_any_of: "has any of",
	has_all_of: "has all of",
	has_none_of: "has none of",
	eq: "equals",
	neq: "does not equal",
	gt: "is greater than",
	gte: "is greater than or equal to",
	lt: "is less than",
	lte: "is less than or equal to",
	between: "is between",
	not_between: "is not between",
	is_before: "is before",
	is_after: "is after",
	is_on_or_before: "is on or before",
	is_on_or_after: "is on or after",
	empty: "is empty",
	not_empty: "is not empty"
};

const EMPTY_PAIR = [
	{ value: "empty", arity: "none", inverse: "not_empty" },
	{ value: "not_empty", arity: "none", inverse: "empty" }
];

const CATALOG = {
	text: [
		{ value: "contains", inverse: "not_contains" },
		{ value: "not_contains", inverse: "contains" },
		{ value: "starts_with" },
		{ value: "ends_with" },
		{ value: "is", inverse: "is_not" },
		{ value: "is_not", inverse: "is" }
	].concat(EMPTY_PAIR),
	number: [
		{ value: "eq", inverse: "neq" },
		{ value: "neq", inverse: "eq" },
		{ value: "gt", inverse: "lte" },
		{ value: "gte", inverse: "lt" },
		{ value: "lt", inverse: "gte" },
		{ value: "lte", inverse: "gt" },
		{ value: "between", arity: "range", inverse: "not_between" },
		{ value: "not_between", arity: "range", inverse: "between" }
	].concat(EMPTY_PAIR),
	range: [
		{ value: "between", arity: "range", inverse: "not_between" },
		{ value: "not_between", arity: "range", inverse: "between" }
	].concat(EMPTY_PAIR),
	select: [
		{ value: "is", inverse: "is_not" },
		{ value: "is_not", inverse: "is" },
		{ value: "is_any_of", arity: "many", inverse: "is_none_of" },
		{ value: "is_none_of", arity: "many", inverse: "is_any_of" }
	].concat(EMPTY_PAIR),
	multiselect: [
		{ value: "has_any_of", arity: "many", inverse: "has_none_of" },
		{ value: "has_all_of", arity: "many" },
		{ value: "has_none_of", arity: "many", inverse: "has_any_of" }
	].concat(EMPTY_PAIR),
	boolean: [
		{ value: "is", inverse: "is_not" },
		{ value: "is_not", inverse: "is" }
	].concat(EMPTY_PAIR)
};

export const DEFAULT_FILTER_VALUE_TYPE = "text";

/** Builds the operator catalog per value type for one set of labels. */
export const createFilterOperators = (labels) => Object.keys(CATALOG).reduce((built, type) => Object.assign(built, {
	[type]: CATALOG[type].map((entry) => ({
		value: entry.value,
		label: labels[entry.value] === undefined ? entry.value : labels[entry.value],
		arity: entry.arity || "one",
		inverse: entry.inverse
	}))
}), {});

export const DEFAULT_FILTER_OPERATORS = createFilterOperators(DEFAULT_FILTER_OPERATOR_LABELS);

/** A field's operators: its own `operators` (array or function), else the catalog for its `type`. */
export const resolveFilterOperators = (field, catalog = DEFAULT_FILTER_OPERATORS) => {
	if(typeof field.operators === "function") {
		return field.operators(field);
	}

	if(field.operators) {
		return field.operators;
	}

	return catalog[field.type || DEFAULT_FILTER_VALUE_TYPE] || catalog.text;
};

export const visibleFilterOperators = (operators) => operators.filter((operator) => !operator.hidden);

export const getFilterOperator = (operators, value) => (value ? operators.find((operator) => operator.value === value) : undefined);

export const getFilterArity = (operator) => (operator && operator.arity) || "one";

export const operatorTakesValue = (operator) => getFilterArity(operator) !== "none";

/** `defaultOperator` when the field offers it, else the first visible operator. */
export const getDefaultFilterOperator = (field, operators) => {
	if(field.defaultOperator) {
		const named = getFilterOperator(operators, field.defaultOperator);

		if(named) {
			return named.value;
		}
	}

	const visible = visibleFilterOperators(operators);

	if(visible[0]) {
		return visible[0].value;
	}

	return operators[0] ? operators[0].value : null;
};

/** Negate: swap to the declared inverse, else toggle `negated`. */
export const negateFilterOperator = (operator, operators, negated) => {
	if(operator && operator.inverse) {
		const inverse = getFilterOperator(operators, operator.inverse);

		if(inverse) {
			return { operator: inverse.value, negated: Boolean(negated) };
		}
	}

	return { operator: operator ? operator.value : null, negated: !negated };
};

/** Reshapes a value when the arity changes. */
export const coerceFilterValue = (value, from, to) => {
	const nextArity = getFilterArity(to);

	if(nextArity === "none") {
		return undefined;
	}

	if(value === undefined || value === null) {
		return value;
	}

	if(getFilterArity(from) === nextArity) {
		return value;
	}

	const asArray = Array.isArray(value) ? value : [value];

	if(nextArity === "many") {
		return asArray;
	}

	if(nextArity === "one") {
		return asArray[0];
	}

	return [asArray[0], asArray[1]];
};

/* -------------------------------------------------------------------------- */
/*                                   Labels                                   */
/* -------------------------------------------------------------------------- */

export const DEFAULT_FILTER_LABELS = {
	addFilter: "Add filter",
	advancedFilter: "Advanced filter",
	showRecords: "In this view, show records",
	builderEmpty: "No filters yet",
	builderEmptyHint: "Add a filter to narrow down what you see.",
	addCondition: "Add filter",
	addConditionGroup: "Add group",
	addToGroup: "Add filter to this group",
	removeGroup: "Remove group",
	wrapInGroup: "Wrap in group",
	ungroup: "Ungroup",
	moveToTopLevel: "Move to top",
	moveToGroup: (position) => `Move to group ${position}`,
	reorder: "Reorder",
	reorderHint: "Press Alt with Arrow Up or Arrow Down to reorder",
	groupAll: "All of the following are true...",
	groupAny: "Any of the following are true...",
	groupPlaceholder: "Drag filters here",
	rowLabel: (condition, depth) => `${condition}, level ${depth}`,
	groupLabel: (description, depth) => `${description} level ${depth}`,
	groupAnnouncement: (added) => (added ? "Group added" : "Group removed"),
	reorderAnnouncement: (label, position, total) => `${label} moved to position ${position} of ${total}`,
	moveAnnouncement: (label, destination, position, total) => `${label} moved into ${destination}, position ${position} of ${total}`,
	clearAll: "Clear all",
	groupMenu: "Group options",
	searchFields: "Search attributes...",
	searchOperators: "Search operators...",
	searchOptions: "Search...",
	back: "Back",
	clear: "Clear",
	apply: "Apply",
	discard: "Discard changes",
	empty: "No results",
	loading: "Loading...",
	loadingMore: "Loading more...",
	loadMore: "Load more",
	error: "Could not load",
	retry: "Retry",
	where: "Where",
	and: "And",
	or: "Or",
	combinator: "Change combinator",
	combinatorLabel: (word) => `${word}, change combinator`,
	duplicate: "Duplicate",
	negate: "Negate",
	convertToAdvanced: "Advanced editor",
	remove: "Remove",
	chipMenu: (fieldLabel) => `${fieldLabel} filter options`,
	filtersLabel: "Filters",
	filterLabel: (condition) => condition,
	readOnly: "Read only. These filters cannot be changed.",
	pathSeparator: " > ",
	valuePlaceholder: "enter text...",
	selectPlaceholder: "Select...",
	noValue: "no value",
	selectCondition: "Select condition",
	incomplete: "incomplete filter",
	branchAffordance: "opens a list",
	exclusiveHint: "cannot be combined with the other options",
	exclusiveAnnouncement: (label, cleared) => (cleared === 1
		? `${label} selected. 1 other selection cleared.`
		: `${label} selected. ${cleared} other selections cleared.`),
	itemCount: (count) => `${count} items`,
	fieldsLabel: "Attributes",
	resultsAnnouncement: (count) => (count === 1 ? "1 result" : `${count} results`),
	actionsLabel: "Actions",
	stepAnnouncement: (step, label) => {
		if(step === "field") {
			return `Choose an attribute. ${label}`;
		}

		if(step === "operator") {
			return `Choose a condition for ${label}`;
		}

		return `Enter a value for ${label}`;
	},
	countAnnouncement: (count) => (count === 1 ? "1 filter applied" : `${count} filters applied`),
	valueCount: (count) => `${count} selected`,
	valueDetail: (summary, values) => `${summary}: ${values.join(", ")}`,
	valueRange: (from, to) => `${from} to ${to}`,
	rangeFrom: (fieldLabel) => `${fieldLabel} from`,
	rangeTo: (fieldLabel) => `${fieldLabel} to`,
	rangeSeparator: "to",
	negated: (operatorLabel) => `not ${operatorLabel}`,
	issueOperator: "Choose a condition",
	issueValue: "Enter a value",
	issueRange: "Enter both ends of the range",
	issueRangeOrder: "The end of the range comes before its start",
	issueEmptyGroup: "This group has no conditions yet",
	issueSummary: (count) => (count === 1 ? "1 row needs attention" : `${count} rows need attention`)
};

/** Shallow merge over the defaults. */
export const resolveFilterLabels = (labels) => (labels ? Object.assign({}, DEFAULT_FILTER_LABELS, labels) : DEFAULT_FILTER_LABELS);

/** The sentence for one issue (or bare reason). */
export const filterIssueLabel = (issue, labels) => {
	const reason = typeof issue === "string" ? issue : issue.reason;

	if(typeof issue !== "string" && issue.message) {
		return issue.message;
	}

	const map = {
		"missing-operator": labels.issueOperator,
		"incomplete-range": labels.issueRange,
		"reversed-range": labels.issueRangeOrder,
		"empty-group": labels.issueEmptyGroup
	};

	return map[reason] || labels.issueValue;
};

/* -------------------------------------------------------------------------- */
/*                                    Draft                                   */
/* -------------------------------------------------------------------------- */

export const createFilterDraft = (cascaderPath = []) => ({
	step: "field",
	status: "editing",
	ruleId: null,
	path: [],
	cascaderPath,
	operator: null,
	value: undefined,
	query: ""
});

const previousStep = (step) => {
	if(step === "value") {
		return "operator";
	}

	return step === "operator" ? "field" : null;
};

/**
 * The create/amend step machine. `null` is the closed state.
 *
 * @param {object|null} draft
 * @param {object} action `{ type, ... }`
 * @returns {object|null}
 */
export const filterDraftReducer = (draft, action) => {
	const handlers = {
		openCreate: () => createFilterDraft(action.cascaderPath || []),
		openAmend: () => ({
			step: action.step,
			status: "editing",
			ruleId: action.ruleId,
			path: action.path,
			cascaderPath: action.cascaderPath || action.path.slice(0, -1),
			operator: action.operator,
			value: action.value,
			query: ""
		}),
		close: () => null,
		setCascaderPath: () => (!draft || draft.cascaderPath === action.path ? draft : Object.assign({}, draft, { cascaderPath: action.path })),
		setQuery: () => (!draft || draft.query === action.query ? draft : Object.assign({}, draft, { query: action.query })),
		selectField: () => (draft ? Object.assign({}, draft, {
			path: action.path,
			operator: action.defaultOperator,
			status: "ready",
			value: undefined,
			step: "operator",
			query: ""
		}) : draft),
		selectOperator: () => {
			if(!draft) {
				return draft;
			}

			if(action.arity === "none") {
				return Object.assign({}, draft, { operator: action.operator, value: undefined, status: "ready", query: "" });
			}

			return Object.assign({}, draft, { operator: action.operator, value: action.value, step: "value", status: "editing", query: "" });
		},
		setValue: () => (draft ? Object.assign({}, draft, { value: action.value }) : draft),
		commit: () => (draft ? Object.assign({}, draft, { value: action.value === undefined ? draft.value : action.value, status: "ready" }) : draft),
		back: () => {
			if(!draft) {
				return draft;
			}

			const step = previousStep(draft.step);

			return step ? Object.assign({}, draft, { step, status: "editing", query: "" }) : null;
		},
		goto: () => (!draft || draft.step === action.step ? draft : Object.assign({}, draft, { step: action.step, status: "editing", query: "" }))
	};

	return handlers[action.type] ? handlers[action.type]() : draft;
};

/** A path is enough to commit a draft. */
export const isFilterDraftCommittable = (draft) => Boolean(draft && draft.path.length > 0);

/* -------------------------------------------------------------------------- */
/*                               The lock and sizes                           */
/* -------------------------------------------------------------------------- */

/** `disabled` or `readOnly`: no mutation. */
export const isFilterLocked = (flags) => Boolean(flags.disabled || flags.readOnly);

/** What a mutating control wears while the bar is read only (null otherwise). */
export const filterReadOnlyProps = (flags) => {
	if(flags.disabled || !flags.readOnly) {
		return null;
	}

	return { "aria-disabled": "true", "data-readonly": "" };
};

const FILTER_CONTROL_SIZES = {
	sm: { button: "sm", icon: "icon-sm" },
	default: { button: "default", icon: "icon" }
};

/** The two button sizes one filters size resolves to: `{ button, icon }`. */
export const filterControlSizes = (flags) => FILTER_CONTROL_SIZES[flags.size] || FILTER_CONTROL_SIZES.default;
