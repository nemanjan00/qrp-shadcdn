// Extracts every look's class strings from the shadcn/ui and ReUI registries
// into styles/data/*.js, plus each look's theme CSS and entry module.
// Usage: node tools/styles/bin/extract.js [--refresh] [look...]
import sources from "../src/sources/index.js";
import parse from "../src/parse/index.js";
import emit from "../src/emit/index.js";

const LOOKS = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];
// qrp-shadcdn's own default look for components/ (reui/ is ported from radix-vega).
const BASE_UI_STYLE = "new-york-v4";
const BASE_REUI_STYLE = "radix-vega";

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const only = args.filter((arg) => !arg.startsWith("--"));
const looks = only.length ? only : LOOKS;
const options = { refresh };

const conflicts = [];

// Merges one item's tables into a namespace's; the first definition of a slot
// or cva wins, a different later one is reported.
const mergeInto = (table, item, parsed) => {
	Object.entries(parsed.slots).forEach(([slot, value]) => {
		const previous = table.slots[slot];
		if (!previous || (!previous.base && !previous.cva)) {
			table.slots[slot] = value;
		} else if ((value.base || value.cva) && (previous.base !== value.base || previous.cva !== value.cva)) {
			conflicts.push(`${item}: slot ${slot}`);
		}
	});
	Object.entries(parsed.cva).forEach(([name, value]) => {
		if (!table.cva[name]) {
			table.cva[name] = value;
		} else if (JSON.stringify(table.cva[name]) !== JSON.stringify(value)) {
			conflicts.push(`${item}: cva ${name}`);
		}
	});
	return table;
};

// Every .tsx file of every item, parsed and merged into one namespace table.
const tableOf = (names, getItem) => {
	return names.reduce((previous, name) => previous.then((table) => getItem(name).then((item) => {
		if (!item || !item.files) {
			return table;
		}
		return item.files.filter((file) => /\.tsx?$/.test(file.path) && file.content)
			.reduce((acc, file) => {
				try {
					parse.slotNames(file.content).forEach((slot) => acc.names.add(slot));
					return mergeInto(acc, name, parse.parseItem(file.content));
				} catch (error) {
					console.warn(`[styles] ${name}/${file.path}: ${error.message}`);
					return acc;
				}
			}, table);
	})), Promise.resolve({ slots: {}, cva: {}, names: new Set() }));
};

// "@<Component>" keys (unslotted roots) are kept for stock components only:
// qrp-shadcdn's ReUI ports write their classes themselves.
const withoutComponentKeys = (table) => ({
	...table,
	slots: Object.fromEntries(Object.entries(table.slots).filter(([slot]) => !slot.startsWith("@")))
});

const tablesFor = (uiStyle, reuiStyle, names) => {
	return tableOf(names.ui, (name) => sources.shadcnItem(uiStyle, name, options))
		.then((ui) => tableOf(names.reui, (name) => sources.reuiItem(reuiStyle, name, options))
			.then((reui) => ({ ui, reui: withoutComponentKeys(reui) })));
};

const cvaValues = (cvas) => Object.values(cvas).flatMap((cva) => [cva.base]
	.concat(Object.values(cva.variants).flatMap((options) => Object.values(options)))
	.concat(cva.compoundVariants.map((compound) => compound.class)))
	.map((text) => new Set(text.split(/\s+/).filter(Boolean)));

// A ReUI item's class strings that a look changes, per file, as [vega, look]
// pairs (plus the slot whose className holds the string, when it sits in
// one), and the slots the file writes: qrp-shadcdn's ReUI ports copy vega's strings
// verbatim, however they compose them, so the runtime swaps them in place.
const literalSwaps = (look, names) => {
	if (look === BASE_REUI_STYLE.replace("radix-", "")) {
		return Promise.resolve({});
	}
	return names.reduce((previous, name) => previous.then((acc) => Promise.all([
		sources.reuiItem(BASE_REUI_STYLE, name, options),
		sources.reuiItem(`radix-${look}`, name, options)
	]).then(([vegaItem, lookItem]) => {
		if (!vegaItem || !lookItem) {
			return acc;
		}
		const itemSlots = [...new Set(vegaItem.files.flatMap((file) => (file.content ? parse.slotNames(file.content) : [])))];
		// One entry per file, scoped to the slots that file writes: a string
		// outside any className (a constant) applies to those, not to every
		// slot of a multi-file item (cascader's "text-sm" is an item row's).
		const entries = vegaItem.files.map((file, index) => {
			const other = lookItem.files[index];
			if (!other || !file.content || file.content === other.content || !/\.tsx?$/.test(file.path)) {
				return null;
			}
			const from = parse.literals(file.content);
			const to = parse.literals(other.content);
			const where = parse.literalSlots(file.content);
			if (from.length !== to.length) {
				console.warn(`[styles] ${look} ${name}/${file.path}: strings do not line up, skipped`);
				return null;
			}
			// The item's cva strings are left out (a string whose classes all sit
			// in one of its cva values, even split over several literals): the
			// look's cva table restyles those by variant, where a bare "px-2.5"
			// would hit every option.
			const values = cvaValues(parse.parseItem(file.content).cva);
			// A pair names the slot whose className holds it ("" for an
			// unslotted element); without one it is the file's, any slot.
			const pairs = from.map((text, at) => (where[at] === undefined ? [text, to[at]] : [text, to[at], where[at]]))
				.filter(([a, b]) => a !== b && !values.some((value) => a.split(/\s+/).filter(Boolean).every((name) => value.has(name))));
			const fileSlots = parse.slotNames(file.content);
			const key = vegaItem.files.length > 1 ? `${name}/${file.path.split("/").pop()}` : name;
			return pairs.length ? [key, { slots: fileSlots.length ? fileSlots : itemSlots, pairs }] : null;
		}).filter(Boolean);
		return { ...acc, ...Object.fromEntries(entries) };
	})), Promise.resolve({}));
};

const fontsFor = (look, theme) => {
	const names = (theme.registryDependencies || []).filter((name) => name.startsWith("font-"));
	return Promise.all(names.map((name) => sources.font(look, name, options))).then((fonts) => fonts.filter(Boolean));
};

// For a look: the slots and cvas it changes from the default.
const count = (data) => `${Object.keys(data.ui.slots).length} ui slots, ${Object.keys(data.ui.cva).length} cva; ` +
	`${Object.keys(data.reui.slots).length} reui slots, ${Object.keys(data.reui.cva).length} cva`;

Promise.all([sources.shadcnNames(options), sources.reuiNames(options)])
	.then(([ui, reui]) => ({ ui, reui }))
	.then((names) => tablesFor(BASE_UI_STYLE, BASE_REUI_STYLE, names)
		.then((tables) => emit.base(tables))
		.then((base) => {
			console.log(`[styles] base: ${count(base)}`);
			return base;
		})
		.then((base) => looks.reduce((previous, look) => previous.then(() => tablesFor(`radix-${look}`, `radix-${look}`, names)
			.then((tables) => literalSwaps(look, names.reui).then((swaps) => ({ ...tables, swaps })))
			.then((tables) => sources.theme(look, options).then((theme) => fontsFor(look, theme)
				.then((fonts) => emit.look(look, tables, theme, fonts, base))))
			.then((data) => console.log(`[styles] ${look}: ${count(data)}`))), Promise.resolve())))
	.then(() => {
		if (conflicts.length) {
			console.log(`[styles] ${conflicts.length} slots/cvas defined twice (first kept):\n  ${[...new Set(conflicts)].join("\n  ")}`);
		}
	})
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	});
