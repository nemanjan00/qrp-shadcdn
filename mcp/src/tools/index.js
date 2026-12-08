// The tool handlers, as plain functions of their input: the MCP server
// (src/server) registers them, the tests call them directly. Each returns a
// JSON-able object, except get_thumbnail, which also returns images.
import search from "../search/index.js";
import commands from "../commands/index.js";
import compose from "../compose/index.js";
import project from "../project/index.js";
import validate from "../validate/index.js";
import skill from "../skill/index.js";
import audit from "../audit/index.js";
import text from "../utils/text/index.js";

const MAX_NAMES = 20;
const MAX_THUMBNAILS = 4;
// get_component keeps an API under this many characters, dropping helper exports first.
const API_BUDGET = 24000;
const DESCRIPTION_CHARS = 280;

const short = (value, length) => {
	const plain = String(value || "").replace(/\s+/g, " ").trim();
	return plain.length > length ? `${plain.slice(0, length - 1)}…` : plain;
};

const asList = (value) => (Array.isArray(value) ? value : [value]).filter((entry) => entry !== undefined && entry !== null && entry !== "").map(String);

/**
 * @param {object} context
 * @param {object} context.data the snapshot
 * @param {object} context.catalog
 * @param {object} context.registry
 * @param {object} context.thumbnails
 * @param {string} [context.style] the default style for sources and install commands
 * @param {string} [context.cwd] the default project folder
 */
const create = (context) => {
	const data = context.data;
	const catalog = context.catalog;
	const defaultStyle = context.style || data.style;
	const styleOf = (style) => {
		if(!style) {
			return defaultStyle;
		}
		if(!data.styles.includes(style)) {
			throw new Error(`unknown style "${style}". Styles: ${data.styles.join(", ")}`);
		}
		return style;
	};

	const notFound = (name, kinds) => {
		const pool = catalog.records.filter((record) => !kinds || kinds.includes(record.kind)).map((record) => record.name);
		return { found: false, name, suggestions: text.didYouMean(name, pool, 5), hint: "search finds items by what they do." };
	};

	/** One-line API contract of a component, for search results. */
	const digestOf = (name) => {
		const component = data.components.find((entry) => entry.name === name);
		if(!component) {
			return null;
		}
		const mainName = catalog.identifierOf(component.name.replace(/^reui-/, "")).toLowerCase();
		const main = component.exports.find((entry) => entry.name.toLowerCase() === mainName)
			|| component.exports.find((entry) => entry.kind === "component" || entry.kind === "root") || component.exports[0];
		if(!main) {
			return `${component.title} from "${component.entry}"`;
		}
		const props = main.props.map((prop) => prop.name).slice(0, 10);
		return `${main.name}(${props.length ? `{ ${props.join(", ")}${main.props.length > 10 ? ", …" : ""} }` : "props?"}, ...children) from "${component.entry}"${component.exports.length > 1 ? `; parts: ${component.exports.filter((entry) => entry.name !== main.name && /^[A-Z]/.test(entry.name)).slice(0, 8).map((entry) => entry.name).join(", ")}` : ""}`;
	};

	const rowOf = (record, style) => {
		const row = {
			name: record.name,
			kind: record.kind,
			title: record.title,
			description: short(record.description, DESCRIPTION_CHARS),
			install: commands.forItems([record.name], { style }).shadcn
		};
		if(record.kind === "example") {
			Object.assign(row, { family: record.family, label: record.label, components: record.components });
		}
		if(record.kind === "block") {
			Object.assign(row, { group: record.group, category: record.category, components: record.components, preview: record.preview, source: record.source });
		}
		if(record.kind === "template") {
			Object.assign(row, { components: record.components, download: record.download });
		}
		if(record.kind === "component") {
			Object.assign(row, { library: record.library, entry: record.entry, docsUrl: record.docsUrl, install: `import from "${record.entry}" (eject: ${row.install})` });
		}
		return row;
	};

	const filesOf = (item) => (item.files || []).map((file) => ({ path: file.target || file.path, type: file.type, content: file.content }));

	const tools = {
		search: (input) => {
			const style = styleOf(input.style);
			const found = search.run(catalog, input);
			const results = found.results.map((result) => Object.assign(rowOf(result.record, style), {
				score: result.score,
				termCoverage: result.termCoverage,
				whyMatch: result.whyMatch
			}, result.missedTerms.length ? { missedTerms: result.missedTerms } : {}));
			const used = Array.from(new Set(found.results.flatMap((result) => (result.record.kind === "component" ? [result.record.name] : result.record.components || []))));
			const answer = {
				query: input.query,
				total: found.total,
				results,
				componentDigests: Object.fromEntries(used.slice(0, 12).map((name) => [name, digestOf(name)]).filter((entry) => entry[1]))
			};
			if(found.weakMatch) {
				Object.assign(answer, {
					weakMatch: true,
					unmatchedTerms: found.unmatchedTerms,
					weakMatchNote: results.length ? "The top results miss much of the query. Re-search with the registry's words (list_block_categories, list_example_categories) or compose from components." : "Nothing matched. Try fewer or different words, drop a filter, or compose from components."
				});
			}
			return answer;
		},

		list_components: (input) => {
			const library = (input || {}).library;
			const components = data.components.filter((component) => !library || component.library === library).map((component) => ({
				name: component.name,
				title: component.title,
				library: component.library,
				entry: component.entry,
				exports: component.exports.length,
				main: component.exports.filter((entry) => entry.kind === "component" || entry.kind === "root").slice(0, 6).map((entry) => entry.name),
				examples: catalog.examplesOf(component.name).own.length,
				docsUrl: component.docsUrl
			}));
			return {
				count: components.length,
				components,
				icons: (data.exports["@nemanjan00/qrp-shadcdn"] || []).filter((name) => /Icon$/.test(name) && name !== "Icon"),
				note: "Stock components come from \"@nemanjan00/qrp-shadcdn\", each ReUI primitive from its own entry, \"@nemanjan00/qrp-shadcdn/reui/<name>\" (the `entry` field; Badge and Alert exist in both: reui-badge and reui-alert are ReUI's). Import ReUI from the per-primitive entry: the aggregate \"/reui\" puts every optional peer into the bundler's graph. get_component returns the API."
			};
		},

		list_example_categories: () => {
			const families = catalog.families();
			return { count: families.length, examples: catalog.ofKind("example").length, categories: families };
		},

		get_component: (input) => {
			const names = asList(input.names || input.name).slice(0, MAX_NAMES);
			return {
				components: names.map((name) => {
					const component = catalog.findComponent(name);
					if(!component) {
						const pool = data.components.map((entry) => entry.name).concat(Object.values(data.exports).flat());
						return { found: false, name, suggestions: text.didYouMean(name, Array.from(new Set(pool)), 5) };
					}
					const examples = catalog.examplesOf(component.name);
					const mainName = catalog.identifierOf(component.name.replace(/^reui-/, ""));
					const ranked = component.exports.slice().sort((a, b) => {
						const weight = (entry) => (entry.name.toLowerCase() === mainName.toLowerCase() ? -1 : entry.kind === "component" || entry.kind === "root" ? 0 : entry.kind === "function" && /^[A-Z]|^use|^create/.test(entry.name) ? 1 : 2);
						return weight(a) - weight(b);
					});
					const kept = ranked.reduce((acc, entry) => {
						const size = entry.declaration.length + JSON.stringify(entry.props).length;
						if(acc.used + size > API_BUDGET && acc.list.length) {
							return { list: acc.list, used: acc.used, omitted: acc.omitted.concat([entry.name]) };
						}
						return { list: acc.list.concat([entry]), used: acc.used + size, omitted: acc.omitted };
					}, { list: [], used: 0, omitted: [] });
					return {
						found: true,
						name: component.name,
						title: component.title,
						library: component.library,
						entry: component.entry,
						description: component.description,
						docsUrl: component.docsUrl,
						upstream: component.upstream,
						npm: commands.forImport(component, data, { packageManager: input.packageManager }),
						eject: commands.forItems([component.name], { style: styleOf(input.style) }).shadcn,
						exports: kept.list.map((entry) => ({ name: entry.name, kind: entry.kind, declaration: entry.declaration, props: entry.props, open: entry.open })),
						omittedExports: kept.omitted.length ? kept.omitted : undefined,
						next: kept.omitted.length ? `The API was trimmed to fit. Ask again with exports: [${kept.omitted.slice(0, 3).map((name) => `"${name}"`).join(", ")}…] for the rest.` : undefined,
						types: component.types.slice(0, 30),
						examples: { own: examples.own.length, using: examples.using.length, first: examples.own.slice(0, 5).map((record) => record.name) },
						conventions: "Component(props?, ...children); class merges; `as` swaps the tag; value props take a plain value, [state, \"key\"] or a thunk + on*Change. `open: true` on an export means it also takes el() props (attributes, on* listeners)."
					};
				}).map((answer) => {
					if(!answer.found || !input.exports) {
						return answer;
					}
					const wanted = asList(input.exports);
					const component = catalog.findComponent(answer.name);
					return Object.assign(answer, {
						exports: component.exports.filter((entry) => wanted.includes(entry.name)).map((entry) => ({ name: entry.name, kind: entry.kind, declaration: entry.declaration, props: entry.props, open: entry.open })),
						omittedExports: undefined,
						next: undefined
					});
				})
			};
		},

		get_examples: (input) => {
			const component = catalog.findComponent(input.component);
			const family = component ? component.name.replace(/^reui-/, "") : String(input.component || "").replace(/^@qrp\//, "");
			const lists = catalog.examplesOf(component ? component.name : family);
			const limit = Math.min(Math.max(input.limit || 12, 1), 60);
			const style = styleOf(input.style);
			if(!lists.own.length && !lists.using.length) {
				return { found: false, component: input.component, suggestions: text.didYouMean(family, catalog.families().map((entry) => entry.family), 5) };
			}
			return {
				found: true,
				component: component ? component.name : family,
				total: lists.own.length + lists.using.length,
				examples: lists.own.concat(lists.using).slice(0, limit).map((record) => ({
					name: record.name,
					label: record.label,
					title: record.title,
					bestFor: short(record.description, 160),
					family: record.family,
					components: record.components,
					install: commands.forItems([record.name], { style }).shadcn
				}))
			};
		},

		get_example: (input) => {
			const record = catalog.get(input.name);
			if(!record || record.kind !== "example") {
				return Promise.resolve(notFound(input.name, ["example"]));
			}
			const style = styleOf(input.style);
			return context.registry.read(record.name, style).then((read) => ({
				found: true,
				name: record.name,
				title: record.title,
				label: record.label,
				family: record.family,
				description: record.description,
				components: record.components,
				dependencies: read.item.dependencies || [],
				registryDependencies: read.item.registryDependencies || [],
				install: commands.forItems([record.name], { style }).shadcn,
				license: record.license,
				upstream: record.upstream,
				style: read.style,
				note: read.note,
				files: filesOf(read.item)
			}));
		},

		get_block: (input) => {
			const record = catalog.get(input.name) || catalog.get(`template-${input.name}`);
			if(!record || (record.kind !== "block" && record.kind !== "template")) {
				return Promise.resolve(notFound(input.name, ["block", "template"]));
			}
			const style = styleOf(input.style);
			return context.registry.read(record.name, style).then((read) => ({
				found: true,
				name: record.name,
				kind: record.kind,
				title: record.title,
				description: record.description,
				group: record.group,
				category: record.category,
				categories: record.categories,
				components: record.components,
				dependencies: read.item.dependencies || [],
				registryDependencies: read.item.registryDependencies || [],
				install: commands.forItems([record.name], { style }).shadcn,
				entryFile: record.entryFile,
				preview: record.preview,
				download: record.download,
				license: record.license,
				source: record.source,
				siblings: record.kind === "block" ? catalog.ofKind("block").filter((other) => other.category === record.category && other.name !== record.name).map((other) => other.name) : undefined,
				style: read.style,
				note: read.note,
				files: input.includeSource === false ? filesOf(read.item).map((file) => ({ path: file.path, type: file.type })) : filesOf(read.item)
			}));
		},

		list_block_groups: () => ({ groups: catalog.blockGroups(), templates: catalog.ofKind("template").map((record) => ({ name: record.name, title: record.title })) }),

		list_block_categories: (input) => {
			const group = (input || {}).group;
			const categories = catalog.blockCategories(group).map((entry) => ({
				category: entry.category,
				group: entry.group,
				count: entry.blocks.length,
				blocks: entry.blocks.map((name) => ({ name, title: catalog.get(name).title }))
			}));
			if(group && !categories.length) {
				return { found: false, group, groups: catalog.blockGroups().map((entry) => entry.group) };
			}
			return { group: group || null, count: categories.length, categories };
		},

		get_thumbnail: (input) => {
			const names = asList(input.names || input.name).slice(0, MAX_THUMBNAILS);
			return Promise.all(names.map((name) => {
				const record = catalog.get(name);
				if(!record) {
					return Promise.resolve({ name, found: false, suggestions: text.didYouMean(name, catalog.records.map((entry) => entry.name), 3) });
				}
				return context.thumbnails.find(record).then((image) => (image ? { name, found: true, image } : { name, found: true, image: null, preview: record.preview || null }));
			})).then((entries) => ({
				images: entries.filter((entry) => entry.image).map((entry) => ({ name: entry.name, data: entry.image.data, mimeType: entry.image.mimeType, from: entry.image.from })),
				missing: entries.filter((entry) => !entry.image).map((entry) => ({ name: entry.name, found: entry.found, suggestions: entry.suggestions, preview: entry.preview })),
				sources: context.thumbnails.describe(),
				note: "Screenshots are not part of the registry. They come from --thumbnails, mcp/thumbnails (npm run thumbnails) or a qrp-shadcdn checkout's harness captures."
			}));
		},

		get_install_command: (input) => {
			const style = styleOf(input.style);
			const names = asList(input.items || input.item).map((name) => name.replace(/^@qrp\//, ""));
			const known = names.filter((name) => catalog.get(name));
			const unknown = names.filter((name) => !catalog.get(name)).map((name) => {
				const component = catalog.findComponent(name);
				return { name, found: false, suggestions: component ? [component.name] : text.didYouMean(name, catalog.records.map((record) => record.name), 5) };
			});
			const npmForms = known.map((name) => catalog.findComponent(name)).filter((component) => component && known.includes(component.name))
				.map((component) => Object.assign({ component: component.name }, commands.forImport(component, data, { packageManager: input.packageManager })));
			return {
				style,
				items: known,
				unknown,
				commands: known.length ? commands.forItems(known, { style, packageManager: input.packageManager, homepage: data.homepage }) : null,
				npm: npmForms.length ? npmForms : undefined,
				componentsJson: commands.componentsJson(style, data.homepage),
				jsconfig: commands.jsconfigJson()
			};
		},

		get_project_context: (input) => project.context({ cwd: (input || {}).cwd || context.cwd || process.cwd(), data }).then((answer) => Object.assign(answer, {
			serverStyle: defaultStyle,
			registry: context.registry.describe()
		})),

		validate_usage: (input) => {
			const own = input || {};
			if(!own.code && !(own.files && own.files.length) && !(own.components && own.components.length)) {
				return Promise.resolve({ ok: false, error: "Pass `code`, `files` or `components`." });
			}
			return validate.validate(Object.assign({}, own, { cwd: own.cwd || ((own.files && own.files.length) || own.checkProject ? (context.cwd || process.cwd()) : undefined) }), data);
		},

		get_audit_checklist: () => audit.get(),

		get_agent_skill: (input) => skill.get(data.skill, (input || {}).topic),

		compose_page: (input) => {
			const own = input || {};
			if(!own.intent && !(own.items && own.items.length)) {
				return { error: "Pass an `intent` (\"analytics dashboard\") or `items` to assemble." };
			}
			return compose.compose(catalog, Object.assign({}, own, { style: styleOf(own.style) }));
		}
	};
	return tools;
};

export default {
	create
};
