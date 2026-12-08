// Ported from ReUI's c-filters-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage, Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridPagination, DataGridScrollArea, DataGridTable, DataGridTableFootRow, DataGridTableFootRowCell, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Filters, createFilterGroup, createFilterQuery, createFilterRule, isFilterRule } from "@nemanjan00/qrp-shadcdn/reui/filters";
import { Banknote, Building2, Signpost, User } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/* -------------------------------------------------------------------------- */
/*                                  Fixtures                                  */
/* -------------------------------------------------------------------------- */

function Dot({
	class: className
}) {
	return el("span", {
		class: cn("size-2 shrink-0 rounded-full", className)
	});
}

/**
 * A teammate's face, drawn the same way in the option row and in the cell -
 * the staff cell from the roster example, resized for a dense row.
 *
 * `size-5` rather than the roster's `size-8`, because this grid runs at the
 * dense rung: a row's content box is 28px, so a 32px avatar would set the row
 * height on its own and cost the five rows about 20px they do not have. 20px
 * still leaves the face legible and clears the text either side of it.
 *
 * `aria-hidden`, because every place this appears already prints the name
 * beside it. The roster passes the name as the image's `alt`, which announces
 * "Ada Lovelace Ada Lovelace" on a row that shows it once; and the fallback is
 * real text, so hiding the image alone would still leave a screen reader
 * reading out the initials. Hiding the whole avatar is what makes the accessible
 * name the name.
 */
function Person({
	avatar,
	name
}) {
	return Avatar({
		"aria-hidden": "true",
		class: "size-4.5 shrink-0"
	}, AvatarImage({
		src: avatar,
		alt: ""
	}), AvatarFallback({
		class: "text-[10px]"
	}, name.split(" ").map(part => part[0]).join("")));
}
const STAGES = [{
	value: "discovery",
	label: "Discovery",
	tone: "bg-zinc-400"
}, {
	value: "evaluation",
	label: "Evaluation",
	tone: "bg-sky-500"
}, {
	value: "negotiation",
	label: "Negotiation",
	tone: "bg-amber-500"
}, {
	value: "closed-won",
	label: "Closed won",
	tone: "bg-emerald-500"
}, {
	value: "closed-lost",
	label: "Closed lost",
	tone: "bg-destructive"
}];

// Faces as well as names, because the Owner column below draws the same staff
// cell the roster example does. The URLs carry their own crop and DPR, so the
// 20px avatar in a row asks the CDN for a 20px-worth image rather than for a
// full photograph it then throws away.
const OWNERS = [{
	value: "ada",
	label: "Ada Lovelace",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80"
}, {
	value: "grace",
	label: "Grace Hopper",
	avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80"
}, {
	value: "alan",
	label: "Alan Turing",
	avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80"
}, {
	value: "barbara",
	label: "Barbara Liskov",
	avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=96&h=96&dpr=2&q=80"
}];
const REGIONS = [{
	value: "emea",
	label: "EMEA"
}, {
	value: "amer",
	label: "AMER"
}, {
	value: "apac",
	label: "APAC"
}];

/**
 * The value cell draws what the TABLE draws, which is the whole point of the
 * colour language above.
 *
 * A picker that shows faces and swatches and then reports "2 selected" makes
 * the reader translate twice: once to pick, once to check what they picked.
 * Several picks collapse to overlapped marks plus a count, so a five-row query
 * still reads at a glance.
 */
function StackedTones({
	options,
	empty
}) {
	const tone = value => STAGES.find(entry => entry.value === value)?.tone ?? "bg-muted-foreground";
	if (options.length === 0) return [empty];
	if (options.length === 1) {
		return el("span", {
			class: "flex min-w-0 items-center gap-1.5"
		}, Dot({
			class: tone(options[0].value)
		}), el("span", {
			class: "truncate"
		}, options[0].label));
	}
	return el("span", {
		class: "flex items-center gap-1.5"
	}, el("span", {
		class: "flex items-center"
	}, options.slice(0, 4).map(option => el("span", {
		class: cn("ring-background -ml-1 size-2.5 rounded-full ring-2 first:ml-0", tone(option.value))
	}))), el("span", {
		class: "text-muted-foreground text-xs tabular-nums"
	}, options.length));
}
function StackedOwners({
	options
}) {
	if (options.length === 0) return ["anyone"];
	return el("span", {
		class: "flex min-w-0 items-center gap-1.5"
	}, AvatarGroup(options.slice(0, 3).map(option => Person({
		avatar: OWNERS_BY_VALUE.get(option.value)?.avatar ?? "",
		name: option.label
	}))), options.length === 1 ? el("span", {
		class: "truncate"
	}, options[0].label) : el("span", {
		class: "text-muted-foreground text-xs tabular-nums"
	}, options.length));
}
const OWNER_LABELS = new Map(OWNERS.map(entry => [entry.value, entry.label]));
// The whole record, not just the word, because the Owner cell needs the face
// too and a row stores the SLUG. One lookup for both.
const OWNERS_BY_VALUE = new Map(OWNERS.map(entry => [entry.value, entry]));
const REGION_LABELS = new Map(REGIONS.map(entry => [entry.value, entry.label]));
/**
 * Fourteen deals, ordered by amount so the fixture reads in the same order the
 * default sort prints it.
 *
 * Picked so that each of the seeded query's three top-level terms is the ONLY
 * thing keeping some row out. Coho Vineyard and Adatum clear the parenthesis and
 * the region but sit in a stage nobody asked for; Relecloud and Tailspin Toys
 * clear everything except the region; and Fabrikam clears the stage and the
 * region and fails BOTH sides of the parenthesis. So the group is not
 * decoration: delete it and Fabrikam appears, flip its `or` to `and` and six of
 * the seven survivors leave, with Litware the only row that clears both sides.
 *
 * Three of the survivors - Fourth Coffee, Northwind and Woodgrove - qualify on
 * seat count alone, with an amount well under the threshold. They are the rows a
 * flat AND of the same three conditions could not return, which is the whole
 * reason this example seeds a tree instead of a list.
 *
 * The account names are all short on purpose. Every column here is sized to the
 * widest line it holds, and the five sizes add up to what a 560px docs frame
 * leaves inside the card, so one long account name is not a wrapped cell - it
 * is a horizontal scrollbar under the whole table.
 */
const DEALS = [{
	id: "d-1",
	stage: "discovery",
	owner: "grace",
	amount: 72000,
	account: {
		name: "Coho Vineyard",
		region: "emea",
		seats: 640
	}
}, {
	id: "d-2",
	stage: "discovery",
	owner: "ada",
	amount: 64000,
	account: {
		name: "Adatum",
		region: "emea",
		seats: 780
	}
}, {
	id: "d-3",
	stage: "evaluation",
	owner: "barbara",
	amount: 58000,
	account: {
		name: "Relecloud",
		region: "apac",
		seats: 880
	}
}, {
	id: "d-4",
	stage: "negotiation",
	owner: "barbara",
	amount: 52000,
	account: {
		name: "Tailspin Toys",
		region: "amer",
		seats: 310
	}
}, {
	id: "d-5",
	stage: "negotiation",
	owner: "grace",
	amount: 48000,
	account: {
		name: "Contoso Group",
		region: "emea",
		seats: 140
	}
}, {
	id: "d-6",
	stage: "negotiation",
	owner: "ada",
	amount: 44000,
	account: {
		name: "Trey Research",
		region: "emea",
		seats: 350
	}
}, {
	id: "d-7",
	stage: "closed-lost",
	owner: "barbara",
	amount: 37000,
	account: {
		name: "Blue Yonder",
		region: "emea",
		seats: 410
	}
}, {
	id: "d-8",
	stage: "closed-won",
	owner: "alan",
	amount: 31000,
	account: {
		name: "Proseware",
		region: "apac",
		seats: 220
	}
}, {
	id: "d-9",
	stage: "evaluation",
	owner: "barbara",
	amount: 26500,
	account: {
		name: "Wingtip Toys",
		region: "emea",
		seats: 60
	}
}, {
	id: "d-10",
	stage: "negotiation",
	owner: "grace",
	amount: 25000,
	account: {
		name: "Litware",
		region: "emea",
		seats: 500
	}
}, {
	id: "d-11",
	stage: "negotiation",
	owner: "alan",
	amount: 21000,
	account: {
		name: "Fourth Coffee",
		region: "emea",
		seats: 940
	}
}, {
	id: "d-12",
	stage: "evaluation",
	owner: "ada",
	amount: 18000,
	account: {
		name: "Northwind",
		region: "emea",
		seats: 620
	}
}, {
	id: "d-13",
	stage: "evaluation",
	owner: "grace",
	amount: 15500,
	account: {
		name: "Woodgrove",
		region: "emea",
		seats: 1200
	}
}, {
	id: "d-14",
	stage: "evaluation",
	owner: "alan",
	amount: 9000,
	account: {
		name: "Fabrikam",
		region: "emea",
		seats: 90
	}
}];

// Pinned locales, because the same number has to format identically on the
// server and on the client or hydration reports a mismatch.
const money = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0
});
const count = new Intl.NumberFormat("en-US");

/* -------------------------------------------------------------------------- */
/*                                   Schema                                   */
/* -------------------------------------------------------------------------- */

/**
 * Shorter words for the four comparisons this report leans on.
 *
 * A builder row names its attribute already, so the operator only has to say
 * which way the test points: "Amount at least 25000" reads cleanly and stays
 * short enough for a row inside a group, which has less width to spend than a
 * top level one.
 *
 * Only these four keys change. Everything else in the catalog keeps its default
 * wording, which is the point of `operatorLabels` being a partial record rather
 * than a replacement catalog.
 */
const COMPACT_OPERATORS = {
	gt: "over",
	gte: "at least",
	lt: "under",
	lte: "at most"
};

/**
 * One field per printed value, and no field the table does not print.
 *
 * That is what makes the grid underneath a check on the query rather than an
 * illustration beside it: Stage, Owner, Amount and Seats each own a column,
 * Account name and Region share the first one, and nothing here filters on an
 * attribute the reader cannot see. A rule that narrowed the grid for no visible
 * reason would look like a broken table.
 *
 * Icon names are written out per library rather than built by a helper: the
 * shadcn CLI rewrites these attributes to a real import at install time and
 * only accepts string literals, so a shared `icon(...)` factory would break
 * `shadcn add` for everyone installing this example.
 */
const fields = [{
	id: "stage",
	label: "Stage",
	type: "select",
	defaultOperator: "is_any_of",
	// The same swatches the rows below carry, so the picker and the report
	// speak one colour language rather than two.
	options: STAGES.map(entry => ({
		value: entry.value,
		label: entry.label,
		icon: Dot({
			class: entry.tone
		})
	})),
	renderValue: ({
		options
	}) => StackedTones({
		options: options,
		empty: "any stage"
	}),
	icon: lucideIcon("signpost", Signpost, {})
}, {
	// A deal has ONE owner, so this is a select whose value happens to be a
	// list, not a multiselect: `is any of` asks a question about the row's
	// single owner, where `has any of` would ask about a set the row does not
	// have.
	id: "owner",
	label: "Owner",
	type: "select",
	defaultOperator: "is_any_of",
	// The option panel, widened by the field that needs it. The built-in menu
	// defaults to `w-48`, which holds a status or a tag; these rows carry a
	// 20px face and a full name, and at the default width a two-part name
	// truncates. `className` lands last in the panel's own `cn`, so this wins.
	className: "w-56",
	// The same faces the rows below carry, for the reason Stage carries the
	// same swatches: the picker and the report speak one language, so an owner
	// picked from a list of faces is recognised in the table by the face rather
	// than re-read by name.
	options: OWNERS.map(entry => ({
		value: entry.value,
		label: entry.label,
		icon: Person({
			avatar: entry.avatar,
			name: entry.label
		})
	})),
	pinSelected: true,
	sortSelected: "label",
	renderValue: ({
		options
	}) => StackedOwners({
		options: options
	}),
	icon: lucideIcon("user", User, {})
}, {
	id: "amount",
	label: "Amount",
	type: "number",
	defaultOperator: "gte",
	// The cell printed `25000` six pixels from a column printing `$25,000`:
	// one quantity in two notations, in a panel whose whole claim is that the
	// tree reached the data.
	//
	// A formatted token is also what turns this cell from a text box into a
	// popover, and that is the primitive's rule rather than a choice here -
	// `usesInlineTextEditor` excludes any field with a custom display, because
	// an input showing `25000` underneath a cell reading "$25,000" contradicts
	// the row it sits in. Seats below keeps no renderer for exactly that
	// reason: the panel needs one cell you can still type straight into.
	renderValue: context => el("span", {
		class: "flex min-w-0 items-center gap-1.5"
	}, el("span", {
		class: "truncate tabular-nums"
	}, formatMoney(context)), TermReach({
		hits: reach(["amount"], context)
	})),
	// The display changed the notation, so the accessible name has to follow
	// it. The built-in name is `String(value)`, which announces "25000" to
	// precisely the audience the formatted cell is hiding it from.
	valueText: formatMoney,
	icon: lucideIcon("banknote", Banknote, {})
}, {
	id: "account",
	label: "Account",
	icon: lucideIcon("building-2", Building2, {}),
	// Nested, so a row's attribute cell opens the same drill-down picker the
	// chip flow uses. One picker, two chromes.
	fields: [{
		id: "name",
		label: "Name",
		type: "text",
		renderValue: context => PatternValue({
			value: context.value,
			operator: context.operator.value,
			hits: reach(["account", "name"], context)
		})
	}, {
		id: "region",
		label: "Region",
		type: "select",
		options: REGIONS,
		// Three options, so the search box is more chrome than the rows under
		// it. The input is still there and still owns the keyboard, it is only
		// visually hidden, and typing narrows the list exactly as typing into a
		// native select does.
		searchable: false,
		renderValue: context => RegionValue({
			options: context.options,
			hits: reach(["account", "region"], context)
		})
	},
	// THE ONE CELL LEFT BARE, and deliberately. Seats has the same notation
	// gap Amount had - a rule at 1200 prints `1200` under a column printing
	// `1,200` - and closing it would cost the panel its last inline text box,
	// because a custom display is what makes a value cell a popover. A
	// builder where nothing can be typed straight into loses a real
	// interaction, so this field is the control the other three are measured
	// against.
	{
		id: "seats",
		label: "Seats",
		type: "number"
	}]
}];

/**
 * A pipeline that already needs a parenthesis.
 *
 * `stage is any of (evaluation, negotiation) AND (amount >= 25,000 OR
 * account.seats >= 500) AND account.region is EMEA`: a deal qualifies on size
 * OR on seat count, not on both, and no flat list of chips can say that. The
 * builder keeps the group, so the structure stays visible and editable, and the
 * grid under it is what shows the parenthesis survived the round trip - seven of
 * fourteen deals, three of them on the seat side alone.
 */
// Frozen, so qrp's state hands it back as-is rather than as a proxy: the
// Reset button compares the current query against this very object.
const SEED = Object.freeze(createFilterQuery([createFilterRule({
	id: "seed-1",
	path: ["stage"],
	operator: "is_any_of",
	value: ["evaluation", "negotiation"]
}), createFilterGroup({
	id: "seed-group",
	combinator: "or",
	rules: [createFilterRule({
		id: "seed-2",
		path: ["amount"],
		operator: "gte",
		value: 25000
	}), createFilterRule({
		id: "seed-3",
		path: ["account", "seats"],
		operator: "gte",
		value: 500
	})]
}), createFilterRule({
	id: "seed-4",
	path: ["account", "region"],
	operator: "is",
	value: "emea"
})], "and"));

/* -------------------------------------------------------------------------- */
/*                          The tree as a row predicate                       */
/* -------------------------------------------------------------------------- */

const list = value => Array.isArray(value) ? value.map(String) : [];
const text = value => String(value ?? "").toLowerCase();

/**
 * One test per operator the schema above can produce, and no more.
 *
 * The primitive ships no compilers on purpose: every backend wants a different
 * shape, and a half-right emitter is worse than none. What it guarantees is a
 * plain serialisable tree, so a compiler is this table plus the walk under it.
 * Anything absent here is an operator no field in this schema offers, which is
 * why the walk treats a miss as "matches" rather than inventing an answer.
 */
const TESTS = {
	is: (actual, value) => String(actual) === String(value),
	is_not: (actual, value) => String(actual) !== String(value),
	is_any_of: (actual, value) => list(value).includes(String(actual)),
	is_none_of: (actual, value) => !list(value).includes(String(actual)),
	contains: (actual, value) => text(actual).includes(text(value)),
	not_contains: (actual, value) => !text(actual).includes(text(value)),
	starts_with: (actual, value) => text(actual).startsWith(text(value)),
	ends_with: (actual, value) => text(actual).endsWith(text(value)),
	eq: (actual, value) => Number(actual) === Number(value),
	neq: (actual, value) => Number(actual) !== Number(value),
	gt: (actual, value) => Number(actual) > Number(value),
	gte: (actual, value) => Number(actual) >= Number(value),
	lt: (actual, value) => Number(actual) < Number(value),
	lte: (actual, value) => Number(actual) <= Number(value),
	between: (actual, value) => {
		const [from, to] = list(value);
		return Number(actual) >= Number(from) && Number(actual) <= Number(to);
	},
	not_between: (actual, value) => {
		const [from, to] = list(value);
		return !(Number(actual) >= Number(from) && Number(actual) <= Number(to));
	},
	empty: actual => actual === undefined || actual === null || actual === "",
	not_empty: actual => !(actual === undefined || actual === null || actual === "")
};

/**
 * A rule's `path` walked into the record, not read off it.
 *
 * `["account", "seats"]` is one key deeper than anything a flat table needs,
 * and the schema above is what makes such a path reachable, so the resolver
 * has to descend rather than index once.
 */
function read(deal, path) {
	return path.reduce((value, key) => typeof value === "object" && value !== null ? value[key] : undefined, deal);
}

/**
 * A rule with nothing to test yet, which matches everything so the grid does
 * not empty out while a value is still being chosen.
 *
 * `undefined` is the obvious case. The EMPTY LIST is the reachable one:
 * unchecking the last stage commits `[]`, not `undefined`, so `Stage is any of`
 * with no value would have sent `list([]).includes(...)` to false and emptied
 * the table under a rule the builder still draws as unfinished. An empty list is
 * the absence of a constraint, and the rows have to agree with the row above
 * them.
 *
 * A HALF-FILLED RANGE is the third, and it is why the check reads every entry
 * rather than counting them. `Amount is between` commits `[25000, undefined]`
 * the moment the first bound is typed, which has length two and is not
 * finished: counted alone it went to `between`, which read `Number(undefined)`,
 * compared against NaN and returned false for all fourteen rows. A missing
 * entry is a missing value whichever slot it sits in.
 *
 * `empty` and `not_empty` are excluded because they carry no value: for those
 * two, having none is the whole test.
 *
 * THE OPERATOR AND THE VALUE rather than the rule holding them, because the
 * value renderers below ask this same question of a
 * `FilterValueDisplayContext`, which carries those two and no rule at all. One
 * definition of "nothing to test yet" for the grid and for the cells that
 * report on it: two would drift, and the drift would show up as a cell claiming
 * a count for a rule the rows underneath it ignored.
 */
function isIncomplete(operator, value) {
	if (operator === "empty" || operator === "not_empty") return false;
	if (value === undefined) return true;
	if (!Array.isArray(value)) return false;
	return value.length === 0 || value.some(entry => entry === undefined || entry === null || entry === "");
}

/** Rules AND groups, so nesting is answered by recursion rather than ignored. */
function matches(deal, node) {
	if (!isFilterRule(node)) {
		if (node.rules.length === 0) return true;
		return node.combinator === "and" ? node.rules.every(child => matches(deal, child)) : node.rules.some(child => matches(deal, child));
	}
	const test = TESTS[node.operator];
	if (!test || isIncomplete(node.operator, node.value)) return true;
	const result = test(read(deal, node.path), node.value);
	return node.negated ? !result : result;
}

/* -------------------------------------------------------------------------- */
/*                               Value renderers                              */
/* -------------------------------------------------------------------------- */

/**
 * HOW MANY OF THE FOURTEEN this one term keeps, on its own.
 *
 * A readout only an example with data of its own can write, and this one
 * already carries both halves: the fixture, and a compiler for the tree over
 * it. So a rule here can be MEASURED rather than only read - and measured, the
 * seeded query stops being an assertion. Its amount term keeps ten of the
 * fourteen deals on its own and its region term eleven, against the seven the
 * card header prints, and the difference between those numbers is the group
 * that sits between them.
 *
 * It walks the SAME `TESTS` table through the same `read` the grid walks, which
 * is what makes this a second reading of one predicate rather than a second
 * predicate. A cell that counted with a comparison of its own would drift from
 * the rows underneath it eventually, and the drift would read as a fault in the
 * query rather than as a fault here.
 *
 * THE PATH IS PASSED IN rather than taken from the context, because there is no
 * path in the context to take: `FilterValueDisplayContext` carries the field,
 * and a field knows its own `id` and nothing about where it hangs. That is not
 * a gap to work around - a display callback is declared ON the field, so where
 * the field sits is the one thing it never has to be told.
 *
 * WHAT IT CANNOT SEE is `negated`. The context carries the value, the operator
 * and the resolved options, and nothing about the rule holding them, so an
 * inverted rule would be counted as written. That is sound HERE and only here:
 * the advanced builder offers no negate action, the chip menu is what offers
 * one, which is why this belongs to an advanced-only example rather than to a
 * display helper shared with a chip row.
 */
function reach(path, {
	operator,
	value
}) {
	const test = TESTS[operator.value];
	if (!test || isIncomplete(operator.value, value)) return null;
	return DEALS.filter(deal => test(read(deal, path), value)).length;
}

/**
 * The count, drawn as a fraction, and the one number here worth a colour.
 *
 * A FRACTION and not a bare integer, because two cells in this same panel
 * already print a bare integer for something else: the stage and owner stacks
 * collapse several picks to a count, so "2" beside a row of dots means two
 * picks while "2/14" beside a value means two deals. The denominator is the one
 * the card header prints in the same breath - "7 of 14 deals" - so the reader
 * has it anchored before the panel is ever opened.
 *
 * Not a percentage and not a bar. The denominator is the size of the fixture
 * rather than a scale, and drawing a number as a miniature gauge is a treatment
 * a sibling example already owns. Two integers and a slash cost about thirty of
 * the hundred pixels this cell has to spend.
 *
 * ZERO is the case worth a colour. A term that keeps nothing empties the grid,
 * and the grid answering with its empty message says the QUERY found nothing
 * without saying which of five rows did it, so `text-destructive` on the one
 * term responsible is the shortest way to point at the row to fix. A semantic
 * token, so it reads in both themes rather than in one.
 *
 * `@max-[7rem]/cell:hidden` is the primitive's own convention rather than a
 * number invented here: `CELL_BOX_CLASS` makes each cell a container named
 * `/cell` precisely so its contents can answer to their own track instead of to
 * the window, and `CELL_CLASS` sheds a cell's caret at this exact width. The
 * same panel holds a 300px value cell at the top level and a 90px one inside a
 * group. A derived footnote goes before a typed value does, which is also why
 * this is `shrink-0`: below the threshold it is gone rather than squeezing the
 * amount beside it into an ellipsis.
 */
function TermReach({
	hits
}) {
	if (hits === null) return null;
	return el("span", {
		class: cn("shrink-0 text-xs tabular-nums @max-[7rem]/cell:hidden", hits === 0 ? "text-destructive" : "text-muted-foreground")
	}, hits, "/", DEALS.length);
}

/**
 * A committed amount in the notation its own column uses.
 *
 * The module's own `money` is REUSED rather than re-declared, so the rule and
 * the column can never drift and the `en-US` pin that keeps the server and the
 * client agreeing is paid for once.
 *
 * `between` is the case a bare formatter drops. The editor commits
 * `[25000, 60000]`, and the two ends are joined through `labels.valueRange`
 * rather than by a word written here: the separator is chrome, a consumer
 * localises it, and the sibling example that runs in three locales is the one
 * that moves it.
 *
 * A HALF-FILLED RANGE prints the bound it has. `[25000, undefined]` is
 * reachable the moment the first bound is typed - `isIncomplete` above exists
 * for exactly that state - and "$25,000 to $NaN" would be this panel reporting
 * a fault the query does not have.
 *
 * Which is what `bound` is checking so carefully. `Number(null)` is 0 and
 * `Number("")` is 0, so a bare `Number(...)` answers a bound nobody typed with
 * "$0" - a real threshold, and the one number that changes nothing, so the
 * mistake would be invisible in the grid.
 */
function formatMoney({
	value,
	labels
}) {
	const bound = entry => {
		if (entry === null || entry === "") return "";
		const amount = Number(entry);
		return Number.isFinite(amount) ? money.format(amount) : "";
	};
	const [from, to] = Array.isArray(value) ? [bound(value[0]), bound(value[1])] : [bound(value), ""];
	if (from && to) return labels.valueRange(from, to);
	// Nothing typed yet is not an error: an unfinished rule constrains nothing,
	// which is what `isIncomplete` tells the grid, so the cell says the same
	// thing in words rather than borrowing the generic "enter text..." that the
	// primitive has to offer a field it knows nothing about.
	return from || to || "any amount";
}

/**
 * The region CODES, and how many accounts sit behind them.
 *
 * Three options at four letters each, so two picks fit the cell WHOLE while the
 * built-in display replaces them with "2 selected" - a summary wider than the
 * thing it summarises, and one a reader cannot recover either code from.
 *
 * The third pick is the only one that needs collapsing, and it collapses to a
 * "+1" rather than to the TOTAL the owner stack above prints. The difference is
 * what each of them managed to draw: a stack shows every face it kept and then
 * says how many faces there are, while this shows the codes that fit and has to
 * say how many did not. Printing "3" after "EMEA, AMER" would be a cell
 * disagreeing with itself about how much it just told you.
 *
 * `is not` and `is none of` draw the same codes `is` and `is any of` do. Which
 * way the test points is the operator's sentence, spelled out in the cell
 * immediately to the left, and a cell that tried to say it again would be the
 * row contradicting itself the moment the two disagreed.
 */
function RegionValue({
	options,
	hits
}) {
	if (options.length === 0) return ["any region"];
	const shown = options.slice(0, 2);
	const overflow = options.length - shown.length;
	return el("span", {
		class: "flex min-w-0 items-center gap-1.5"
	}, el("span", {
		class: "truncate"
	}, shown.map(option => option.label).join(", ")), overflow > 0 ? el("span", {
		class: "text-muted-foreground shrink-0 text-xs tabular-nums"
	}, "+", overflow) : null, TermReach({
		hits: hits
	}));
}

/** Chrome, so muted, and never the thing that truncates. */
function PatternEllipsis() {
	return el("span", {
		class: "text-muted-foreground shrink-0"
	}, "...");
}

/**
 * WHERE the typed text has to sit, drawn as the pattern it is.
 *
 * This example squeezes the operator column harder than any of its siblings -
 * `--filter-operator-width` is 6.5rem here against the primitive's 9rem, which
 * is what pays for the attribute and value cells beside it, and it holds "at
 * least" comfortably but not "does not contain". So the cell most likely to
 * truncate in this panel is the one naming the comparison, and the value beside
 * it can say the same thing in six pixels: a leading ellipsis, a trailing one,
 * or both.
 *
 * The ellipses are CHROME and the term is content, which is the split the row's
 * carets and its labels already make, so they are muted and it is not, and the
 * term is the only part that shrinks.
 *
 * NO GAP INSIDE THE PATTERN, because "... acme ..." is three tokens and
 * "...acme..." is one shape. The gap outside it still separates the shape from
 * the count.
 *
 * `contains` and `does not contain` draw the SAME shape, deliberately, for the
 * reason the region codes do not change with their operator: the shape says
 * where a match would have to sit, whether one is WANTED is the sentence in the
 * cell to the left.
 *
 * `is` and `is not` draw no ellipsis at all, which is the whole point of
 * reading `operator` here - those two are the pattern that is only the term.
 */
function PatternValue({
	value,
	operator,
	hits
}) {
	const term = typeof value === "string" ? value.trim() : "";
	if (!term) return ["any name"];
	const loose = operator === "contains" || operator === "not_contains";
	const lead = loose || operator === "ends_with";
	const trail = loose || operator === "starts_with";
	return el("span", {
		class: "flex min-w-0 items-center gap-1.5"
	}, el("span", {
		class: "flex min-w-0 items-center"
	}, lead ? PatternEllipsis() : null, el("span", {
		class: "truncate"
	}, term), trail ? PatternEllipsis() : null), TermReach({
		hits: hits
	}));
}

/* -------------------------------------------------------------------------- */
/*                                  The report                                */
/* -------------------------------------------------------------------------- */

/**
 * The table's OUTER GUTTER, and the reason the first and last columns carry a
 * padding override.
 *
 * The card zeroes its own content padding so the table can run its rules edge
 * to edge, which leaves the dense cell's `px-2` as the only thing between the
 * first account name and the card border: eight pixels, against the sixteen
 * the header title and the pager sit at. A leading `ps-4` and a trailing
 * `pe-4` put all three on one gutter.
 *
 * Logical rather than physical, because the rest of this report already is -
 * the right-aligned headers use `ms-auto`/`-me-2` and the cells
 * `rtl:text-left` - so the gutter flips with the writing mode instead of
 * stranding itself on the wrong edge in RTL. They are 16px against the cell's
 * own 8px, and tailwind's logical paddings are longhands, so they win over the
 * primitive's `px-2` without an `!` on either.
 *
 * Each lands on the `th`, the `td` AND the foot cell of its column, so the
 * header word, the value and the total all start from the same edge. A
 * sortable header needs no more than that: its ghost button hangs `-ms-2` (and
 * `-me-2` when right aligned) into whatever padding the cell has, so the title
 * tracks the gutter wherever it moves.
 */
const GUTTER_START = "ps-4";
const GUTTER_END = "pe-4";

/** Where a value sits in its ladder. The sort key for the stage column. */
function rankIn(ladder, value) {
	return ladder.findIndex(entry => entry.value === value);
}
export default function Pattern() {
	const s = state({
		query: SEED,
		pagination: {
			pageIndex: 0,
			pageSize: 5
		},
		sorting: [{
			id: "amount",
			desc: true
		}]
	});

	// A pipeline is read biggest first, so the money column is the reading order
	// rather than the account name.

	const rows = () => DEALS.filter(deal => matches(deal, s.query));

	/**
   * The two aggregates in the table's foot row, over the WHOLE result set.
   *
   * Not over the visible page, deliberately: the pager already says which five
   * of the seven are on screen, and a total that changed when you turned the
   * page would be answering a question nobody asked. Taken over `rows`, the
   * pair is a second reading of the same predicate - the record count says how
   * many deals the query left standing and this says what they are worth, so a
   * rule that quietly matched the wrong rows shows up as a number that does not
   * move.
   */
	const totals = () => rows().reduce((sum, deal) => ({
		seats: sum.seats + deal.account.seats,
		amount: sum.amount + deal.amount
	}), {
		seats: 0,
		amount: 0
	});

	/**
   * Every write to the query goes through here, and page one is the reason.
   *
   * A narrower query can leave the current page past the end of the result set,
   * and a grid drawing nothing under a pager that reports rows is worse than a
   * grid that moved. Both writers use it - the builder's own edits and Reset -
   * because a reset from page two has exactly the same problem.
   */
	const applyQuery = next => {
		s.query = next;
		s.pagination = (current => ({
			...current,
			pageIndex: 0
		}))(s.pagination);
	};

	// THE FIVE SIZES ADD UP TO 552, which is what a 560px docs frame leaves inside
	// the card, and they are measured rather than chosen. The table is
	// `table-fixed` and stretches to its box, so a `size` is a SHARE and not a
	// pixel count: a column that asks for less than its content needs does not
	// wrap, it pushes the row under the scroll area's horizontal scrollbar.
	//
	// Measured in sera, which is the binding style because it sets buttons
	// uppercase with wide tracking - so its column headers, not its data, are
	// what two of these five are sized for. What each column needs there:
	// Account 125 ("Contoso Group" plus the cell's 24px), Stage 110
	// ("Negotiation" as a badge), Seats 79 and Amount 104 - the last two both set
	// by "SEATS" and "AMOUNT" plus a sort caret, which ask for more than any
	// number under them does. Every other style needs less on every one of them.
	//
	// THOSE FOUR ARE FLOORS, and they leave 134 for Owner, which is the one
	// column here that cannot have what it wants. Two things were spent on it
	// since these shares were last cut: the 16px outer gutter above, and the
	// 18px face the cell now draws beside the name. What is left for the word
	// itself is 86px, and thirteen of the fourteen owner names fit in it. Barbara
	// Liskov needs 90 and ends in an ellipsis - at 552 ONLY, in every style,
	// because the shares are style-agnostic. It is the right thing to give up:
	// widening Owner means taking pixels off a column that would answer by
	// clipping a HEADER, and the cell that truncates has the owner's face beside
	// it saying who it is. At the 889px the catalog actually frames this example
	// at, the same shares give Owner 216px and nothing truncates anywhere.
	//
	// Which is also why the account names in the fixture are short: the widest one
	// is what the first column is sized for, and it is the only column with a text
	// value nobody bounded.
	const columns = [{
		// Sorted on the account name, which is the line the cell leads with.
		id: "account",
		accessorFn: row => row.account.name,
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Account",
			column: column
		}),
		// The region rides under the name rather than taking a sixth column.
		// It has to be printed somewhere - the seeded query's last term filters
		// on it - and at this width a column of four-letter codes would have
		// cost more than the two rows of every other cell do.
		//
		// `min-w-0` on the text block and `truncate` on both lines, because a
		// flex child's default `min-width: auto` refuses to shrink below its
		// content: without it the longest account here prints across Stage
		// instead of ending in an ellipsis.
		cell: ({
			row
		}) => el("div", {
			class: "min-w-0"
		}, el("div", {
			class: "text-foreground truncate font-medium"
		}, row.original.account.name), el("div", {
			class: "text-muted-foreground truncate text-xs"
		}, REGION_LABELS.get(row.original.account.region))),
		size: 125,
		enableSorting: true,
		meta: {
			headerClassName: GUTTER_START,
			cellClassName: GUTTER_START
		}
	}, {
		// Sorted by the ladder's own order, not by the word. An `accessorKey`
		// would sort a stage column Closed lost, Closed won, Discovery,
		// Evaluation, Negotiation, which is alphabetical and says nothing about
		// a pipeline.
		id: "stage",
		accessorFn: row => rankIn(STAGES, row.stage),
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Stage",
			column: column
		}),
		// A badge here and a bare swatch in the picker, deliberately: the option
		// row prints the word beside the swatch already, so a badge there would
		// say "Negotiation" twice, while a cell holding nothing but the word
		// needs the style's own label treatment to keep it from reading as
		// ordinary text.
		//
		// WHAT that treatment is belongs to the style and not to this cell.
		// Seven of the eight draw a bordered pill; sera drops the border, the
		// fill and the radius on every badge it has and answers with small
		// uppercase letter-spaced type instead. Both stop the cell from reading
		// like the Owner cell beside it, which is the whole job, and a `border`
		// utility forced on here would make this the one boxed badge in a sera
		// app.
		cell: ({
			row
		}) => {
			const stage = STAGES.find(entry => entry.value === row.original.stage);
			return Badge({
				variant: "outline",
				class: "gap-1.5"
			}, Dot({
				class: stage?.tone ?? "bg-muted-foreground"
			}), stage?.label);
		},
		size: 110,
		enableSorting: true
	}, {
		// The LABEL, not the slug, so the sort agrees with what the cell prints.
		// Sorting on `owner` would order by "ada", "alan", "barbara", "grace",
		// which happens to match here and would stop matching the day an owner
		// whose slug and name disagree is added.
		id: "owner",
		accessorFn: row => OWNER_LABELS.get(row.owner) ?? row.owner,
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Owner",
			column: column
		}),
		// The roster example's staff cell, one line shorter. There a person is
		// a face over a name over an email; a deal's owner has no second line
		// to carry, so the face sits beside the name instead of above it and
		// the cell keeps the row at the dense height.
		//
		// `truncate` and not the `whitespace-nowrap` this replaces, which is
		// the change the avatar forces rather than a preference. Nowrap text
		// does not shrink and does not clip: it prints straight over Seats the
		// moment the column is narrower than the name, and the avatar took 28px
		// out of the width this column has to spend. `min-w-0` with it, because
		// a flex child refuses to shrink below its content without it, and
		// `shrink-0` lives on the avatar so the ellipsis is always the name's.
		cell: ({
			row
		}) => {
			const owner = OWNERS_BY_VALUE.get(row.original.owner);
			return el("div", {
				class: "flex items-center gap-1.5"
			}, owner ? Person({
				avatar: owner.avatar,
				name: owner.label
			}) : null, el("span", {
				class: "min-w-0 truncate"
			}, owner?.label ?? row.original.owner));
		},
		size: 134,
		enableSorting: true
	},
	// The two numeric columns are RIGHT aligned, and the foot row follows
	// them. `tabular-nums` alone equalises digit WIDTHS; it does not line up
	// place values, so aligned left the 60 of one row and the 1,200 of
	// another put their units digit two characters apart, and the total ends
	// up the widest thing in a column it is supposed to sit under. Aligned
	// right, ones fall under ones and each total lands under the last digit
	// of what it sums - which is the whole claim this example makes.
	//
	// `headerClassName` and `cellClassName` are the grid's own per-column
	// hooks and land on the `th` and the `td`, which is all the cells need.
	// It is NOT all a SORTABLE header needs: that branch draws its title
	// inside a flex row, and a flex child does not move for `text-align`.
	// Hence `ms-auto` on the header button, and `-me-2` with it so the ghost
	// button's own `px-2` hangs outside the cell - the mirror of the `-ms-2`
	// the primitive already applies on the left, and without it the header
	// word sits eight pixels inboard of every digit under it.
	{
		id: "seats",
		accessorFn: row => row.account.seats,
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Seats",
			column: column,
			class: "ms-auto -me-2"
		}),
		cell: ({
			row
		}) => el("span", {
			class: "tabular-nums"
		}, count.format(row.original.account.seats)),
		size: 79,
		enableSorting: true,
		meta: {
			headerClassName: "text-right rtl:text-left",
			cellClassName: "text-right rtl:text-left"
		}
	}, {
		accessorKey: "amount",
		id: "amount",
		header: ({
			column
		}) => DataGridColumnHeader({
			title: "Amount",
			column: column,
			class: "ms-auto -me-2"
		}),
		cell: ({
			row
		}) => el("span", {
			class: "font-medium tabular-nums"
		}, money.format(row.original.amount)),
		size: 104,
		enableSorting: true,
		meta: {
			headerClassName: `text-right rtl:text-left ${GUTTER_END}`,
			cellClassName: `text-right rtl:text-left ${GUTTER_END}`
		}
	}];
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		// The FILTERED rows, not the full set, so sorting, paging, the record count
		// and the foot row are all taken over what the query left standing.
		data: rows,
		pageCount: () => Math.ceil(rows().length / s.pagination.pageSize),
		getRowId: row => row.id,
		state: {
			pagination: [s, "pagination"],
			sorting: [s, "sorting"]
		}
	});

	/**
   * The aggregate strip, and the reason this example took its grid from the
   * totals-footer demo rather than from the sortable-columns one the chip-row
   * sibling copied.
   *
   * A builder is the chrome you reach for when the question is complicated, and
   * a complicated question deserves an answer with a number in it. Sorting is
   * the same in both chromes and proves nothing about the query; a total that
   * moves the moment a group's combinator flips is the shortest honest proof
   * that the tree reached the data.
   *
   * The label spans the three text columns, so each number sits under the
   * column it sums, and the two totals carry the same right alignment their
   * columns do - a total that did not would be the one number on screen not
   * lining up with the figures it adds.
   *
   * A foot cell is not a body cell, so `cellClassName` does not reach it and
   * the two gutter columns have to be given theirs by hand. The spanning label
   * is the leading cell here even though it covers three columns, which is why
   * it takes the start gutter rather than the account column's own foot cell -
   * there isn't one.
   */
	const footer = () => DataGridTableFootRow(DataGridTableFootRowCell({
		colspan: 3,
		class: GUTTER_START
	}, el("span", {
		class: "text-muted-foreground"
	}, "Filtered total")), DataGridTableFootRowCell({
		class: "text-right font-medium tabular-nums rtl:text-left"
	}, () => count.format(totals().seats)), DataGridTableFootRowCell({
		class: `text-right font-medium tabular-nums rtl:text-left ${GUTTER_END}`
	}, () => money.format(totals().amount)));
	return DataGrid({
		table: table,
		recordCount: () => rows().length,
		emptyMessage: "No deals match these filters",
		tableLayout: {
			dense: true
		}
	}, () => Card({
		class: "w-full gap-0 p-0"
	}, CardHeader({
		class: "flex items-center justify-between gap-3 px-4 py-2"
	}, el("div", {
		class: "flex min-w-0 flex-col gap-0.5"
	}, CardTitle({
		class: "truncate text-sm font-medium"
	}, "Pipeline"), CardDescription({
		class: "truncate text-xs tabular-nums"
	}, () => rows().length, " of ", DEALS.length, " deals")), CardAction({
		class: "flex shrink-0 items-center gap-2"
	}, Filters({
		variant: "advanced",
		advancedMode: "popover",
		advancedAlign: "end",
		reorderable: true,
		fields: fields,
		operatorLabels: COMPACT_OPERATORS,
		pathCollapse: "start",
		maxPathSegments: 1,
		class: "[--filter-field-width:9rem] [--filter-operator-width:6.5rem] [--filter-value-width:10.5rem]",
		query: () => s.query,
		onQueryChange: applyQuery
	}), Button({
		variant: "ghost",
		disabled: () => s.query === SEED,
		onclick: () => applyQuery(SEED)
	}, "Reset"))), CardContent({
		class: "border-y px-0"
	}, DataGridScrollArea(DataGridTable({
		footerContent: footer
	}))), CardFooter({
		class: "border-t-0 px-4 py-2.5"
	}, DataGridPagination({
		sizes: [5, 10, 25],
		class: "flex-row py-0 *:py-0! **:order-none! *:last:flex-row!"
	}))));
}
