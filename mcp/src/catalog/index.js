// The snapshot's registry items as records the tools speak in: components
// (stock shadcn and ReUI, with their API), examples (ReUI's c-* patterns,
// grouped by family), blocks (grouped like ReUI's: group → category),
// templates, and the helper items. Built once per server.
import taxonomy from "../taxonomy/index.js";

const REUI_ENTRY = "@nemanjan00/qrp-shadcdn/reui";

const kindOf = (item) => {
	const meta = item.meta || {};
	const categories = item.categories || [];
	if(meta.kind === "setup") {
		return "setup";
	}
	if(meta.kind === "template" || categories.includes("template")) {
		return "template";
	}
	if(item.type === "registry:ui") {
		return "component";
	}
	if(item.type === "registry:lib") {
		return "lib";
	}
	if(categories[0] === "example" || /^c-.+-\d+$/.test(item.name)) {
		return "example";
	}
	return "block";
};

/** The file that default-exports the item (what compose_page imports). */
const entryFileOf = (item) => {
	const targets = (item.files || []).map((file) => file.target);
	return targets.find((target) => /(^|\/)index\.js$/.test(target) && target.split("/").length === 3)
		|| targets.find((target) => target === `blocks/${item.name}.js` || target === `components/examples/${item.name}.js` || target.endsWith("/main.js"))
		|| targets[targets.length - 1] || null;
};

/** Upper-cased identifier for an item name: "pricing-01" → "Pricing01". */
const identifierOf = (name) => name.split(/[^A-Za-z0-9]+/).filter(Boolean).map((part) => part[0].toUpperCase() + part.slice(1)).join("").replace(/^(\d)/, "_$1");

const recordOf = (item, data, components) => {
	const meta = item.meta || {};
	const categories = item.categories || [];
	const kind = kindOf(item);
	const usage = (data.usage || {})[item.name] || { components: [], imports: {} };
	const base = {
		name: item.name,
		kind,
		title: item.title || item.name,
		description: item.description || "",
		categories,
		dependencies: item.dependencies || [],
		registryDependencies: item.registryDependencies || [],
		files: (item.files || []).map((file) => file.target),
		source: meta.source || null,
		license: meta.license || null,
		upstream: meta.upstream || null
	};
	if(kind === "example") {
		return Object.assign(base, { family: categories[1] || item.name.replace(/^c-|-\d+$/g, ""), label: meta.label || null, order: meta.order || 0, components: usage.components, entryFile: entryFileOf(item) });
	}
	if(kind === "block") {
		const category = categories[0] || "other";
		return Object.assign(base, { category, group: taxonomy.groupOf(category, data.blockGroups), preview: meta.preview || null, components: usage.components, entryFile: entryFileOf(item) });
	}
	if(kind === "template") {
		return Object.assign(base, { preview: meta.path || null, screenshot: meta.screenshot || null, download: meta.download || null, components: usage.components, entryFile: entryFileOf(item) });
	}
	if(kind === "component") {
		const component = components.get(item.name);
		return Object.assign(base, {
			library: component ? component.library : null,
			entry: component ? component.entry : null,
			exports: component ? component.exports.map((entry) => entry.name) : [],
			docsUrl: component ? component.docsUrl : null
		});
	}
	return base;
};

/**
 * @param {object} data the snapshot
 */
const create = (data) => {
	const components = new Map(data.components.map((component) => [component.name, component]));
	const records = data.items.map((item) => recordOf(item, data, components));
	const byName = new Map(records.map((record) => [record.name, record]));
	// export name → component, per entry: Button → button, Badge (reui) → reui-badge.
	const exportOwner = {};
	// A ReUI component is owned from its own entry (`/reui/rating`) and from the aggregate `/reui`.
	data.components.forEach((component) => Array.from(new Set([component.entry].concat(component.library === "reui" ? [REUI_ENTRY] : []))).forEach((specifier) => component.exports.forEach((entry) => {
		exportOwner[specifier] = exportOwner[specifier] || {};
		exportOwner[specifier][entry.name] = exportOwner[specifier][entry.name] || component.name;
	})));

	const ofKind = (kind) => records.filter((record) => record.kind === kind);

	/** A component by registry name, bare ReUI name ("badge" also finds "reui-badge"), title or export name. */
	const findComponent = (query) => {
		const text = String(query || "").trim();
		const lower = text.toLowerCase().replace(/^@qrp\//, "");
		const direct = components.get(lower) || components.get(lower.replace(/\s+/g, "-"));
		if(direct) {
			return direct;
		}
		const byTitle = data.components.find((component) => component.title.toLowerCase() === lower);
		if(byTitle) {
			return byTitle;
		}
		const owner = Object.values(exportOwner).map((owners) => owners[text]).find(Boolean);
		return owner ? components.get(owner) : null;
	};

	const examplesOf = (componentName) => {
		const component = components.get(componentName);
		const family = component ? componentName.replace(/^reui-/, "") : componentName;
		const own = ofKind("example").filter((record) => record.family === family).sort((a, b) => a.order - b.order);
		const using = ofKind("example").filter((record) => record.family !== family && record.components.includes(componentName));
		return { own, using };
	};

	const families = () => {
		const counts = new Map();
		ofKind("example").forEach((record) => {
			counts.set(record.family, (counts.get(record.family) || 0) + 1);
		});
		return Array.from(counts.entries()).map(([family, count]) => {
			const component = components.get(family) || components.get(`reui-${family}`);
			return { family, count, component: component ? component.name : null, library: component ? component.library : null };
		}).sort((a, b) => a.family.localeCompare(b.family));
	};

	const blockGroups = () => {
		const blocks = ofKind("block");
		return Object.keys(data.blockGroups).concat(["other"]).map((group) => {
			const inGroup = blocks.filter((record) => record.group === group);
			return {
				group,
				description: taxonomy.GROUP_DESCRIPTIONS[group] || "Blocks in no ReUI group.",
				categories: Array.from(new Set(inGroup.map((record) => record.category))).sort(),
				blocks: inGroup.length
			};
		}).filter((entry) => entry.blocks);
	};

	const blockCategories = (group) => {
		const blocks = ofKind("block").filter((record) => !group || record.group === group);
		const counts = new Map();
		blocks.forEach((record) => {
			const entry = counts.get(record.category) || { category: record.category, group: record.group, blocks: [] };
			entry.blocks.push(record.name);
			counts.set(record.category, entry);
		});
		return Array.from(counts.values()).sort((a, b) => a.category.localeCompare(b.category));
	};

	return {
		records,
		components,
		exportOwner,
		get: (name) => byName.get(String(name || "").replace(/^@qrp\//, "")) || null,
		ofKind,
		findComponent,
		examplesOf,
		families,
		blockGroups,
		blockCategories,
		identifierOf
	};
};

export default {
	kindOf,
	entryFileOf,
	identifierOf,
	create
};
