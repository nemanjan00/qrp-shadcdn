// Builds the data the MCP server answers from, out of a qrp-shadcdn checkout:
// the registry (one style, file contents included), every component's API
// read from the .d.ts files, the export lists validate_usage checks imports
// against, which components each example and block uses, the block taxonomy
// and the Agent Skill. bin/build-snapshot.js writes it to data/ for the npm
// package; the server builds it live when it runs from a checkout with no
// data/ folder.
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, posix } from "node:path";
import dts from "../dts/index.js";
import taxonomy from "../taxonomy/index.js";

const FORMAT = 1;
const PACKAGE = "@nemanjan00/qrp-shadcdn";
const QRP = "@nemanjan00/qrp";
const MAIN_ENTRY = PACKAGE;
const REUI_ENTRY = `${PACKAGE}/reui`;
// A ReUI primitive's own entry in package.json `exports` (`./reui/rating`).
const PER_PRIMITIVE = /^\.\/reui\/([a-z0-9-]+)$/;
const SKILL_DIR = "skills/qrp-shadcdn";
const DEMO_DIR = "demo/demos";
// Registry styles the build serves (docs/registry.md).
const LOOK_NAMES = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];
const STYLES = ["new-york", "new-york-v4"].concat(LOOK_NAMES.flatMap((look) => [`radix-${look}`, `base-${look}`]));

const readText = (path) => readFile(path, "utf8");
const readJson = (path) => readText(path).then((body) => JSON.parse(body));
const sha = (text) => createHash("sha256").update(text).digest("hex");

/** All files under `dir`, as paths relative to it. */
const walk = (dir, base) => readdir(dir, { withFileTypes: true }).then((entries) => Promise.all(entries.map((entry) => {
	const path = join(dir, entry.name);
	const shown = base ? `${base}/${entry.name}` : entry.name;
	return entry.isDirectory() ? walk(path, shown) : [shown];
}))).then((lists) => lists.flat().sort());

/**
 * The .d.ts program: qrp-shadcdn's index.d.ts, reui/*.d.ts, styles/*.d.ts and
 * qrp's own declarations (for the names index.d.ts re-exports).
 */
const loadProgram = (root) => {
	const qrpRoot = join(root, "node_modules", QRP);
	return Promise.all([
		readJson(join(qrpRoot, "package.json")).catch(() => ({ exports: {} })),
		readdir(join(root, "reui")),
		readdir(join(root, "styles")),
		readdir(join(root, "components"))
	]).then(([qrpPkg, reuiFiles, styleFiles, componentFiles]) => {
		// qrp subpath → its declaration file, e.g. "@nemanjan00/qrp/forms" → "qrp:forms/index.d.ts"
		const qrpEntries = Object.entries(qrpPkg.exports || {})
			.filter(([key, value]) => !key.includes("*") && value && typeof value === "object" && value.types)
			.map(([key, value]) => ({ specifier: key === "." ? QRP : `${QRP}/${key.slice(2)}`, file: `qrp:${value.types.replace(/^\.\//, "")}` }));
		const qrpFileOf = (specifier) => (qrpEntries.find((entry) => entry.specifier === specifier) || {}).file || null;
		const resolverFor = (file) => (from) => {
			if(from.startsWith(QRP)) {
				return qrpFileOf(from);
			}
			if(!from.startsWith(".")) {
				return null;
			}
			if(file.startsWith("qrp:")) {
				const joined = posix.normalize(posix.join(posix.dirname(file.slice(4)), from));
				return `qrp:${joined.replace(/\.js$/, ".d.ts")}`;
			}
			const joined = posix.normalize(posix.join(posix.dirname(file), from)).replace(/\.js$/, ".d.ts");
			return joined;
		};
		const own = ["index.d.ts"]
			.concat(reuiFiles.filter((name) => name.endsWith(".d.ts")).map((name) => `reui/${name}`))
			.concat(styleFiles.filter((name) => name.endsWith(".d.ts")).map((name) => `styles/${name}`))
			.concat(componentFiles.filter((name) => name.endsWith(".d.ts")).map((name) => `components/${name}`));
		const qrpFiles = Array.from(new Set(qrpEntries.map((entry) => entry.file)));
		return Promise.all(own.map((file) => readText(join(root, file)).then((text) => ({ file, text })))
			.concat(qrpFiles.map((file) => readText(join(qrpRoot, file.slice(4))).then((text) => ({ file, text }), () => null))))
			.then((files) => ({
				program: dts.createProgram(files.filter(Boolean).map((entry) => Object.assign(entry, { resolveImport: resolverFor(entry.file) }))),
				qrpEntries,
				qrpVersion: qrpPkg.version || null
			}));
	});
};

/** Names a JS module exports, following relative `export … from`. */
const moduleExports = (root, file, seen) => {
	const visited = seen || new Set();
	if(visited.has(file)) {
		return Promise.resolve([]);
	}
	visited.add(file);
	return readText(join(root, file)).then((text) => {
		const direct = Array.from(text.matchAll(/^export\s+(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)/gm)).map((match) => match[1]);
		const lists = Array.from(text.matchAll(/^export\s*\{([^}]*)\}(?:\s*from\s*["']([^"']+)["'])?/gm))
			.flatMap((match) => match[1].split(",").map((spec) => spec.trim()).filter(Boolean).map((spec) => spec.split(/\s+as\s+/).pop().trim()));
		const stars = Array.from(text.matchAll(/^export\s+\*\s+from\s+["'](\.[^"']+)["']/gm)).map((match) => posix.normalize(posix.join(posix.dirname(file), match[1])));
		return Promise.all(stars.map((target) => moduleExports(root, target, visited)))
			.then((nested) => Array.from(new Set(direct.concat(lists, nested.flat()))));
	}, () => []);
};

/** Imported names per specifier in a JS source. */
const importsOf = (source) => {
	const found = {};
	Array.from(source.matchAll(/import\s+(?:([A-Za-z_$][\w$]*)\s*,?\s*)?(?:\{([^}]*)\})?\s*(?:\*\s+as\s+([A-Za-z_$][\w$]*))?\s*from\s*["']([^"']+)["']/g)).forEach((match) => {
		const names = (match[2] || "").split(",").map((spec) => spec.trim()).filter(Boolean).map((spec) => spec.split(/\s+as\s+/)[0].trim());
		const list = found[match[4]] || [];
		found[match[4]] = Array.from(new Set(list.concat(names)));
	});
	Array.from(source.matchAll(/^\s*import\s+["']([^"']+)["']/gm)).forEach((match) => {
		found[match[1]] = found[match[1]] || [];
	});
	return found;
};

/** Registry index + per-item file contents for one style folder. */
const loadRegistry = (dir) => readJson(join(dir, "registry.json")).then((index) => Promise.all(index.items.map((item) => readJson(join(dir, `${item.name}.json`))
	.then((full) => [item.name, (full.files || []).map((file) => file.content || "")], () => [item.name, null])))
	.then((pairs) => ({ index, contents: Object.fromEntries(pairs.filter((pair) => pair[1])) })));

/** The per-primitive ReUI entries package.json exports: name → specifier. */
const primitiveEntries = (pkg) => Object.fromEntries(Object.keys(pkg.exports || {})
	.filter((key) => PER_PRIMITIVE.test(key))
	.map((key) => [key.match(PER_PRIMITIVE)[1], `${PACKAGE}${key.slice(1)}`]));

/**
 * Source module of an eject item: components/ui/x.js → components/x.js,
 * components/reui/x.js → reui/x.js, imported from the primitive's own entry
 * (`/reui/x`) when the package has one, else from the aggregate `/reui`.
 */
const sourceOf = (item, primitives) => {
	const target = ((item.files || [])[0] || {}).target || "";
	if(target.startsWith("components/ui/")) {
		return { entry: MAIN_ENTRY, module: `components/${target.slice("components/ui/".length)}`, dts: "index.d.ts" };
	}
	if(target.startsWith("components/reui/")) {
		const file = target.slice("components/reui/".length);
		return { entry: primitives[file.replace(/\.js$/, "")] || REUI_ENTRY, module: `reui/${file}`, dts: "reui/index.d.ts" };
	}
	return null;
};

const slug = (name) => name.toLowerCase().replace(/\s+/g, "-");

const demoNames = (text) => Array.from(text.matchAll(/\bdemo\("([^"]+)"/g)).map((match) => match[1]);

const loadDemos = (root) => readdir(join(root, DEMO_DIR)).catch(() => [])
	.then((files) => Promise.all(files.filter((file) => file.endsWith(".js")).map((file) => readText(join(root, DEMO_DIR, file)).then(demoNames))))
	.then((lists) => lists.flat());

/** The Agent Skill's files and a content version. */
const loadSkill = (root) => {
	const dir = join(root, SKILL_DIR);
	if(!existsSync(dir)) {
		return Promise.resolve({ version: null, files: {} });
	}
	return walk(dir).then((paths) => Promise.all(paths.map((path) => readText(join(dir, path)).then((text) => [path, text]))))
		.then((pairs) => {
			const stamped = pairs.map(([path, text]) => [path, text]);
			const version = sha(stamped.filter(([path]) => path !== "SKILL.md").map(([path, text]) => `${path}\n${text}`).join("\n")
				+ (stamped.find(([path]) => path === "SKILL.md") || ["", ""])[1].replace(/`[0-9a-f]{10}`/, "")).slice(0, 10);
			return { version, files: Object.fromEntries(stamped) };
		});
};

/**
 * Component records: one per eject item (stock or ReUI), with each export's
 * declaration and documented props.
 */
const buildComponents = (root, registryIndex, program, homepage, primitives) => {
	const ejects = registryIndex.items.filter((item) => item.type === "registry:ui");
	return Promise.all(ejects.map((item) => {
		const source = sourceOf(item, primitives);
		if(!source) {
			return null;
		}
		return moduleExports(root, source.module).then((names) => {
			const described = names.map((name) => program.describe(source.dts, name)).filter(Boolean);
			const typeNames = described.map((entry) => entry.name);
			const supporting = described.flatMap((entry) => program.referencedTypes(entry.file, entry.declaration, typeNames.concat(["BaseProps", "QsComponent", "QsRoot", "Renderable", "MaybeThunk", "ClassValue", "Controllable", "OpenProps", "PlacementProps"])))
				.filter((decl, index, list) => list.findIndex((other) => other.name === decl.name) === index && !/^(Html|SVG|Document)/.test(decl.name));
			return {
				name: item.name,
				title: item.title,
				description: item.description,
				entry: source.entry,
				module: source.module,
				library: source.entry === MAIN_ENTRY ? "shadcn" : "reui",
				upstream: (item.meta || {}).upstream || null,
				// The docs site has a page per registry:ui item (tools/docs).
				docsUrl: `${homepage}docs/components/${item.name}/`,
				exports: described.map((entry) => ({
					name: entry.name,
					kind: entry.kind,
					doc: entry.doc,
					declaration: entry.declaration,
					props: entry.props,
					open: entry.open,
					checkable: (entry.kind === "component" || entry.kind === "root" || entry.kind === "function") && !entry.unknownTypes.length
				})),
				types: supporting.map((decl) => (decl.doc ? `/** ${decl.doc.replace(/\n/g, "\n * ")} */\n` : "") + decl.text)
			};
		});
	})).then((list) => list.filter(Boolean));
};

/** Which components each example, block and template imports. */
const buildUsage = (contents, components) => {
	const byEntry = {};
	// A ReUI component is found from its own entry and from the aggregate `/reui`.
	components.forEach((component) => Array.from(new Set([component.entry].concat(component.library === "reui" ? [REUI_ENTRY] : []))).forEach((specifier) => component.exports.forEach((entry) => {
		byEntry[specifier] = byEntry[specifier] || {};
		byEntry[specifier][entry.name] = byEntry[specifier][entry.name] || component.name;
	})));
	return Object.fromEntries(Object.entries(contents).map(([name, files]) => {
		const imports = files.map(importsOf).reduce((acc, found) => {
			Object.entries(found).forEach(([specifier, names]) => {
				acc[specifier] = Array.from(new Set((acc[specifier] || []).concat(names)));
			});
			return acc;
		}, {});
		const used = Object.entries(imports).flatMap(([specifier, names]) => names.map((imported) => (byEntry[specifier] || {})[imported]).filter(Boolean));
		const qrpShadcdn = Object.fromEntries(Object.entries(imports).filter(([specifier]) => specifier.startsWith(PACKAGE)));
		return [name, { components: Array.from(new Set(used)).sort(), imports: qrpShadcdn }];
	}));
};

/**
 * Everything the server needs, from a checkout.
 * @param {object} options
 * @param {string} options.root the qrp-shadcdn checkout
 * @param {string} options.registryDir a built r/<style> folder (registry.json + <name>.json)
 * @param {string} [options.style] the style that folder holds
 * @returns {Promise<object>}
 */
const build = (options) => Promise.all([
	readJson(join(options.root, "package.json")),
	loadProgram(options.root),
	loadRegistry(options.registryDir),
	loadDemos(options.root),
	loadSkill(options.root)
]).then(([pkg, loaded, registry, demos, skill]) => {
	const homepage = (pkg.homepage || "https://qrp-shadcdn.onrender.com/").replace(/\/?$/, "/");
	const primitives = primitiveEntries(pkg);
	return buildComponents(options.root, registry.index, loaded.program, homepage, primitives).then((components) => {
		const exportsByEntry = {};
		exportsByEntry[MAIN_ENTRY] = Array.from(new Set(loaded.program.exportsOf("index.d.ts")));
		exportsByEntry[REUI_ENTRY] = loaded.program.exportsOf("reui/index.d.ts");
		exportsByEntry[`${PACKAGE}/styles`] = loaded.program.exportsOf("styles/index.d.ts");
		// Each primitive's own entry; its signatures are the aggregate's (validate reads them there).
		Object.entries(primitives).forEach(([name, specifier]) => {
			exportsByEntry[specifier] = loaded.program.exportsOf(`reui/${name}.d.ts`);
		});
		// A ReUI helper with no entry of its own (code-block-highlight) is
		// imported from the primitive whose entry re-exports it.
		components.filter((component) => component.entry === REUI_ENTRY).forEach((component) => {
			const names = component.exports.map((entry) => entry.name);
			const host = Object.values(primitives).find((specifier) => names.some((name) => exportsByEntry[specifier].includes(name)));
			Object.assign(component, host ? { entry: host } : {});
		});
		loaded.qrpEntries.forEach((entry) => {
			exportsByEntry[entry.specifier] = loaded.program.exportsOf(entry.file);
		});
		const describeAll = (file) => exportsByEntry[file === "index.d.ts" ? MAIN_ENTRY : REUI_ENTRY]
			.map((name) => loaded.program.describe(file, name)).filter(Boolean)
			.filter((entry) => entry.kind === "component" || entry.kind === "root" || entry.kind === "function")
			.map((entry) => [entry.name, {
				kind: entry.kind,
				props: entry.props.map((prop) => prop.name),
				values: Object.fromEntries(entry.props.filter((prop) => prop.values).map((prop) => [prop.name, prop.values])),
				open: entry.open,
				checkable: !entry.unknownTypes.length
			}]);
		return {
			format: FORMAT,
			builtAt: new Date().toISOString(),
			package: { name: pkg.name, version: pkg.version },
			// range: the qrp versions this release supports (its peer range), what installs ask for.
			qrp: { version: loaded.qrpVersion, range: (pkg.peerDependencies || {})[QRP] || null },
			homepage,
			style: options.style || "new-york",
			styles: STYLES,
			looks: LOOK_NAMES,
			specifiers: Object.keys(pkg.exports || {}).map((key) => (key === "." ? PACKAGE : `${PACKAGE}/${key.slice(2)}`)),
			peers: Object.keys(pkg.peerDependencies || {}),
			optionalPeers: Object.keys(pkg.peerDependenciesMeta || {}),
			exports: exportsByEntry,
			signatures: {
				[MAIN_ENTRY]: Object.fromEntries(describeAll("index.d.ts")),
				[REUI_ENTRY]: Object.fromEntries(describeAll("reui/index.d.ts"))
			},
			components,
			items: registry.index.items,
			contents: registry.contents,
			usage: buildUsage(registry.contents, components),
			blockGroups: taxonomy.GROUPS,
			demos: demos.map((name) => ({ name, anchor: slug(name) })),
			skill
		};
	});
});

export default {
	FORMAT,
	STYLES,
	build,
	importsOf,
	moduleExports
};
