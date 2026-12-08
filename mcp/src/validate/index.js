// validate_usage: static checks of qrp-shadcdn code, from the .d.ts facts in
// the snapshot. It reads imports and `Component({ … })` calls with plain
// string scanning (no JS parser), so it checks what it can see and says what
// it skipped. Checks: unknown entry points and exports, props a component does
// not document (onChange where it takes onValueChange…), React habits, bare
// values where a thunk or [state, key] keeps a prop live, `...arr.map()`
// children, a second qrp copy, and (with a project folder) the stylesheet.
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import text from "../utils/text/index.js";
import project from "../project/index.js";

const PACKAGE = "@nemanjan00/qrp-shadcdn";
const QRP = "@nemanjan00/qrp";
// The aggregate ReUI entry; each primitive also has its own (`${REUI}/rating`).
const REUI = `${PACKAGE}/reui`;
const BASE_PROPS = ["class", "className", "as", "bind", "style", "id", "key"];
const LIVE_PROPS = ["value", "checked", "open", "disabled", "pressed", "selected", "active", "variant", "hidden"];
const REACT_HOOKS = ["useState", "useEffect", "useMemo", "useRef", "useCallback", "useContext", "useReducer", "useLayoutEffect"];
// on* change callbacks a React habit reaches for, and the qrp-shadcdn names.
const CHANGE_CALLBACKS = ["onValueChange", "onCheckedChange", "onOpenChange", "onPressedChange", "onSelect", "onQueryChange", "onEventsChange", "onSortingChange"];

const lineOf = (source, index) => source.slice(0, index).split("\n").length;

/** The source with comments and string contents blanked out (same length, same lines). */
const mask = (source) => {
	const blank = (chunk) => chunk.replace(/[^\n]/g, " ");
	return source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/g, (match) => {
		if(match.startsWith("/")) {
			return blank(match);
		}
		return match[0] + blank(match.slice(1, -1)) + match[match.length - 1];
	});
};

/** Every import statement: specifier, default, namespace and named imports. */
const parseImports = (source) => Array.from(source.matchAll(/import\s+(?:type\s+)?(?:([A-Za-z_$][\w$]*)\s*,?\s*)?(?:\{([^}]*)\})?\s*(?:\*\s*as\s+([A-Za-z_$][\w$]*))?\s*from\s*["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|import\s+["']([^"']+)["']/g))
	.map((match) => ({
		index: match.index,
		specifier: match[4] || match[5] || match[6],
		defaultName: match[1] || null,
		namespace: match[3] || null,
		named: (match[2] || "").split(",").map((spec) => spec.trim()).filter(Boolean).map((spec) => {
			const parts = spec.replace(/^type\s+/, "").split(/\s+as\s+/);
			return { imported: parts[0].trim(), local: (parts[1] || parts[0]).trim() };
		})
	}));

/**
 * A component's signature from the snapshot. A per-primitive ReUI entry
 * (`/reui/rating`) shares the aggregate entry's signatures.
 */
const signatureFor = (data, specifier, name) => {
	const signatures = data.signatures || {};
	const own = (signatures[specifier] || {})[name];
	if(own || !specifier.startsWith(`${REUI}/`)) {
		return own;
	}
	return (signatures[REUI] || {})[name];
};

/** The per-primitive ReUI entry that exports `name`, or null. */
const primitiveEntryOf = (data, name) => Object.keys(data.exports)
	.find((specifier) => specifier.startsWith(`${REUI}/`) && data.exports[specifier].includes(name)) || null;

/** The entry a deep import into the package should use instead. */
const entryForDeepImport = (specifier, data) => {
	if(!specifier.startsWith(PACKAGE)) {
		return QRP;
	}
	if(!specifier.includes("/reui")) {
		return PACKAGE;
	}
	const own = `${REUI}/${specifier.split("/").pop().replace(/\.(d\.ts|js)$/, "")}`;
	return data.exports[own] ? own : REUI;
};

/** Is `specifier` an entry point the package (or qrp) exports? */
const knownSpecifier = (specifier, data) => {
	if(data.exports[specifier]) {
		return true;
	}
	return data.specifiers.some((pattern) => {
		if(!pattern.includes("*")) {
			return pattern === specifier;
		}
		const [head, tail] = pattern.split("*");
		return specifier.startsWith(head) && specifier.endsWith(tail) && !specifier.slice(head.length, specifier.length - tail.length).includes("/");
	}) || /^@nemanjan00\/qrp\/(behaviors|utils)\/[\w-]+$/.test(specifier) || specifier === `${QRP}/qrp.css`;
};

/** The text of a balanced `{ … }` starting at `start`, or null. */
const objectAt = (source, start) => {
	if(source[start] !== "{") {
		return null;
	}
	let depth = 0;
	let quote = null;
	for(let index = start; index < source.length; index += 1) {
		const char = source[index];
		if(quote) {
			if(char === "\\") {
				index += 1;
			} else if(char === quote) {
				quote = null;
			}
		} else if(char === "\"" || char === "'" || char === "`") {
			quote = char;
		} else if(char === "{" || char === "(" || char === "[") {
			depth += 1;
		} else if(char === "}" || char === ")" || char === "]") {
			depth -= 1;
			if(depth === 0) {
				return source.slice(start + 1, index);
			}
		}
	}
	return null;
};

/** Top-level `key: value` pairs of an object literal's body. */
const objectEntries = (body) => {
	const entries = [];
	let depth = 0;
	let quote = null;
	let start = 0;
	const push = (end) => {
		const chunk = body.slice(start, end).trim();
		if(chunk) {
			entries.push(chunk);
		}
		start = end + 1;
	};
	Array.from(body).forEach((char, index) => {
		if(quote) {
			if(char === quote && body[index - 1] !== "\\") {
				quote = null;
			}
			return;
		}
		if(char === "\"" || char === "'" || char === "`") {
			quote = char;
		} else if("{([".includes(char)) {
			depth += 1;
		} else if("})]".includes(char)) {
			depth -= 1;
		} else if(char === "," && depth === 0) {
			push(index);
		}
	});
	push(body.length);
	return entries.filter((entry) => !entry.startsWith("...") && !entry.startsWith("//")).map((entry) => {
		const clean = entry.replace(/^\/\/.*$/gm, "").trim();
		const match = /^(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$-]*))\s*(:)?\s*([\s\S]*)$/.exec(clean);
		if(!match) {
			return null;
		}
		const key = match[1] || match[2] || match[3];
		return { key, value: match[4] ? match[5].trim() : key, shorthand: !match[4] && !/\(/.test(clean) };
	}).filter(Boolean);
};

// HTML attributes and DOM properties a component passes through to its root.
const DOM_NAMES = new Set(("id title role tabindex hidden lang dir draggable href target rel src srcset alt type name value placeholder disabled "
	+ "readonly required checked min max step pattern autocomplete autofocus for form action method accept multiple rows cols width height "
	+ "style slot inert popover download loading colspan rowspan span maxlength minlength size spellcheck contenteditable enterkeyhint "
	+ "inputmode translate nonce label list wrap scope headers datetime open selected accesskey part is itemprop referrerpolicy "
	+ "crossorigin decoding sizes media hreflang ping shape coords usemap novalidate formaction enctype accept-charset capture "
	+ "textContent innerText htmlFor tabIndex readOnly maxLength minLength contentEditable").split(" "));

const isDomProp = (key) => /^(aria|data)-/.test(key) || DOM_NAMES.has(key) || /^on[a-z]+$/.test(key);

/** Findings for one `Name({ … })` call. */
const checkProps = (name, signature, entries, report) => {
	const own = signature.props;
	const allowed = new Set(own.concat(BASE_PROPS));
	entries.forEach((entry) => {
		const key = entry.key;
		const literal = /^"([^"]*)"$|^'([^']*)'$/.exec(entry.value);
		const values = (signature.values || {})[key];
		if(literal && values && !values.includes(literal[1] !== undefined ? literal[1] : literal[2])) {
			const given = literal[1] !== undefined ? literal[1] : literal[2];
			const close = text.didYouMean(given, values, 3);
			report("error", "unknown-value", `${name}({ ${key}: "${given}" }): "${given}" is not a ${key} it takes (${values.slice(0, 12).map((value) => `"${value}"`).join(", ")}${values.length > 12 ? ", …" : ""}).`, close.length ? `Did you mean ${close.map((value) => `"${value}"`).join(", ")}?` : `One of: ${values.slice(0, 12).join(", ")}`, close);
			return;
		}
		if(allowed.has(key) && key !== "className") {
			if(LIVE_PROPS.includes(key) && /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)+$/.test(entry.value) && !/^(props|options|item|row|column|cell|entry|args)\./.test(entry.value)) {
				report("warning", "snapshot-value", `${name}({ ${key}: ${entry.value} }) reads the state once, at construction: the prop never updates.`, `${key}: () => ${entry.value}, or ${key}: [${entry.value.split(".").slice(0, -1).join(".")}, "${entry.value.split(".").pop()}"] for a two-way binding.`);
			}
			return;
		}
		if(key === "className") {
			report("info", "classname", `${name}: \`className\` works as an alias; qrp-shadcdn code uses \`class\`.`, "class: \"…\"");
			return;
		}
		if(key === "asChild" && !allowed.has("asChild")) {
			report("warning", "as-child", `${name} has no \`asChild\`. Trigger/close parts wrap a single element child by themselves; other parts swap their tag with \`as\`.`, /(Trigger|Close|Anchor)$/.test(name) ? `${name}(Button(…))` : `${name}({ as: "a", href: "…" }, …)`);
			return;
		}
		if(key === "children") {
			report("error", "children-prop", `${name}: children are arguments, not a prop.`, `${name}(props, child1, child2)`);
			return;
		}
		if(/^on[A-Z]/.test(key)) {
			const callbacks = own.filter((prop) => /^on[A-Z]/.test(prop));
			if(key === "onChange" || (CHANGE_CALLBACKS.includes(key) && !allowed.has(key))) {
				const better = callbacks.filter((prop) => /Change$|Select$/.test(prop));
				report("error", "unknown-callback", `${name} has no \`${key}\` prop${better.length ? `; it reports changes through ${better.map((prop) => `\`${prop}\``).join(", ")}` : ""}. An unknown on* prop becomes a DOM listener on the root element and never sees the component's value.`, better.length ? `${better[0]}: (value) => …` : "Read the API with get_component.");
				return;
			}
			if(/^on[A-Z][a-z]+$/.test(key) && !callbacks.includes(key)) {
				report("info", "camelcase-listener", `${name}: \`${key}\` is attached as the DOM "${key.slice(2).toLowerCase()}" listener (el() lowercases it). qrp code writes \`${key.toLowerCase()}\`.`, `${key.toLowerCase()}: (event) => …`);
				return;
			}
		}
		if(signature.open && isDomProp(key)) {
			return;
		}
		const suggestions = text.didYouMean(key, own, 3);
		if(signature.open && /^[a-z][a-z0-9-]*$/.test(key) && !suggestions.length) {
			report("info", "attribute", `${name}: \`${key}\` is not one of its props; it is set on the root element as an attribute.`, "Fine for a real HTML attribute; otherwise read the API with get_component.");
			return;
		}
		report(signature.open ? "warning" : "error", "unknown-prop", `${name} does not document \`${key}\`.${signature.open ? " It would be set on the root element as a DOM property or attribute." : ""}`, suggestions.length ? `Did you mean ${suggestions.map((prop) => `\`${prop}\``).join(", ")}?` : "Read the API with get_component.", suggestions);
	});
};

/** Checks one source text. */
const checkSource = (source, data, file) => {
	const findings = [];
	const at = (index) => ({ file: file || null, line: lineOf(source, index) });
	const imports = parseImports(source);
	const bound = new Map();
	let checkedCalls = 0;
	imports.forEach((entry) => {
		const specifier = entry.specifier;
		const report = (severity, code, message, fix, suggestions) => findings.push(Object.assign({ severity, code, message, fix, suggestions: suggestions || [] }, at(entry.index)));
		if(/^https?:\/\/.*@nemanjan00\/qrp/.test(specifier)) {
			report("error", "cdn-import", `"${specifier}" loads qrp from a CDN. With an npm install next to it that is a second copy of qrp's core; jsDelivr's +esm gives every qrp subpath its own core.`, `import from "${specifier.includes("qrp-shadcdn") ? PACKAGE : QRP}" and let the bundler resolve it.`);
			return;
		}
		if(!specifier || !(specifier === QRP || specifier.startsWith(`${QRP}/`) || specifier === PACKAGE || specifier.startsWith(`${PACKAGE}/`))) {
			return;
		}
		const deep = /\/(dist|components|reui|src)\//.test(specifier.replace(PACKAGE, "").replace(QRP, "")) || (specifier.includes("/dist/") && !specifier.endsWith(".css"));
		if(deep && !knownSpecifier(specifier, data)) {
			report("error", "deep-import", `"${specifier}" reaches into the package's files, which its "exports" map does not allow (and a dist/ path can be a second qrp core).`, `import from "${entryForDeepImport(specifier, data)}"`);
			return;
		}
		if(!knownSpecifier(specifier, data)) {
			const all = Object.keys(data.exports).concat(data.specifiers.filter((spec) => !spec.includes("*")));
			report("error", "unknown-entry", `"${specifier}" is not an entry point of ${specifier.startsWith(PACKAGE) ? PACKAGE : QRP}.`, `Entry points: ${data.specifiers.filter((spec) => spec.startsWith(PACKAGE)).join(", ")}`, text.didYouMean(specifier, all, 3));
			return;
		}
		const known = data.exports[specifier];
		if(entry.defaultName && known) {
			report("error", "default-import", `"${specifier}" has no default export.`, `import { ${entry.defaultName} } from "${specifier}";`);
		}
		(known ? entry.named : []).forEach((spec) => {
			if(known.includes(spec.imported)) {
				bound.set(spec.local, { name: spec.imported, specifier });
				return;
			}
			// The primitive's own entry first: the aggregate `/reui` pulls every optional peer into the graph.
			const elsewhere = Object.keys(data.exports).filter((other) => other !== specifier && data.exports[other].includes(spec.imported))
				.sort((x, y) => Number(x === REUI) - Number(y === REUI));
			const suggestions = text.didYouMean(spec.imported, known, 3);
			report("error", "unknown-export", `"${spec.imported}" is not exported by "${specifier}".${elsewhere.length ? ` It is exported by ${elsewhere.map((other) => `"${other}"`).join(", ")}.` : ""}`,
				elsewhere.length ? `import { ${spec.imported} } from "${elsewhere[0]}";` : (suggestions.length ? `Did you mean ${suggestions.join(", ")}?` : "search or list_components for the right name."), suggestions);
		});
	});
	const usesPackage = imports.some((entry) => entry.specifier && (entry.specifier === PACKAGE || entry.specifier.startsWith(`${PACKAGE}/`) || entry.specifier.startsWith(QRP)));

	bound.forEach((target, local) => {
		const signature = signatureFor(data, target.specifier, target.name);
		if(!signature) {
			return;
		}
		const pattern = new RegExp(`(?<![\\w$.])${local.replace(/\$/g, "\\$")}\\s*\\(\\s*\\{`, "g");
		Array.from(source.matchAll(pattern)).forEach((match) => {
			const braceAt = source.indexOf("{", match.index + local.length);
			const body = objectAt(source, braceAt);
			if(body === null) {
				return;
			}
			if(!signature.checkable) {
				return;
			}
			checkedCalls += 1;
			const report = (severity, code, message, fix, suggestions) => findings.push(Object.assign({ severity, code, message, fix, suggestions: suggestions || [] }, at(match.index)));
			checkProps(target.name, signature, objectEntries(body), report);
		});
	});

	const masked = mask(source);
	const scan = (pattern, severity, code, message, fix) => Array.from(masked.matchAll(pattern)).forEach((match) => findings.push(Object.assign({ severity, code, message: typeof message === "function" ? message(match) : message, fix, suggestions: [] }, at(match.index))));
	Array.from(source.matchAll(/from\s+["']react(-dom)?(\/[\w-]+)?["']/g)).forEach((match) => findings.push(Object.assign({ severity: "error", code: "react-import", message: "React is imported. qrp-shadcdn components are plain functions returning DOM nodes; there is no React runtime.", fix: "Use qrp: state(), el(), when(), list(), mount().", suggestions: [] }, at(match.index))));
	scan(new RegExp(`\\b(${REACT_HOOKS.join("|")})\\s*\\(`, "g"), "error", "react-hook", (match) => `${match[1]}() is a React hook. qrp has no hooks: state lives in state() objects and effects in effect().`, "const s = state({ … }); effect(() => …); onDispose(() => …) for cleanup.");
	scan(/<([A-Z][\w.]*)(\s[^<>]*?)?\/?>/g, "error", "jsx", (match) => `JSX <${match[1]}> found. qrp-shadcdn is called as functions: ${match[1]}(props, ...children).`, "Button({ variant: \"outline\" }, \"Save\")");
	scan(/\b(className|onClick|onChange|htmlFor)=\{/g, "error", "jsx-attribute", (match) => `JSX attribute ${match[1]}={…}.`, "Props are an object: { class: \"…\", onclick: (e) => … }");
	scan(/\.\.\.\s*[A-Za-z_$][\w$.]*\.(map|filter)\(/g, "warning", "spread-map", "`...array.map(…)` as children renders once: the spread runs before el() sees it, so later changes to the array never show.", "list(() => s.items, (item) => item.id, (item) => Row(item))");
	scan(/\.innerHTML\s*=\s*(?!["'`]\s*["'`]|["'`][^${}]*["'`]\s*;)/g, "warning", "inner-html", "innerHTML assigned from a value: data rendered as HTML is an injection risk.", "Render text with el()/a text child, or sanitise.");
	Array.from(source.matchAll(/\bel\(\s*["'](table|select)["']/g)).filter((match) => masked[match.index] === "e").forEach((match) => findings.push(Object.assign({ severity: "info", code: "raw-control", message: `el("${match[1]}") builds a native ${match[1]}.`, fix: "Table/DataTable or the ReUI DataGrid for tables; Select or NativeSelect for selects.", suggestions: [] }, at(match.index))));
	scan(/document\.createElement\(/g, "info", "create-element", "document.createElement: nothing owns this node's bindings or listeners.", "Build nodes with el() inside a component, and register teardown with onDispose().");
	if(usesPackage && /\bnew\s+Proxy\(|\bObject\.defineProperty\(/.test(masked)) {
		findings.push({ severity: "info", code: "custom-reactivity", message: "A Proxy or defineProperty next to qrp: qrp's state() already tracks reads and writes.", fix: "Use state()/derive().", suggestions: [], file: file || null, line: null });
	}
	return { findings, checkedCalls, imports: imports.length, specifiers: imports.filter((entry) => entry.specifier).map((entry) => ({ specifier: entry.specifier, line: lineOf(source, entry.index), file: file || null })), looks: imports.map((entry) => (new RegExp(`^${PACKAGE}/styles/(\\w+)\\.js$`).exec(entry.specifier || "") || [])[1]).filter(Boolean) };
};

/** Checks planned components and props, as ReUI's validate_usage takes them. */
const checkPlanned = (planned, data) => {
	const findings = [];
	planned.forEach((entry) => {
		const entries = entry.entry ? [entry.entry] : [PACKAGE, REUI];
		const foundIn = entries.find((spec) => signatureFor(data, spec, entry.name) || (data.exports[spec] || []).includes(entry.name));
		// A ReUI name is reported with its primitive's own entry, the one to import from.
		const found = foundIn === REUI ? (primitiveEntryOf(data, entry.name) || REUI) : foundIn;
		if(!found) {
			const all = entries.flatMap((spec) => data.exports[spec] || []);
			const suggestions = text.didYouMean(entry.name, all, 3);
			findings.push({ severity: "error", code: "unknown-export", component: entry.name, message: `${entry.name} is not exported by ${entries.join(" or ")}.`, fix: suggestions.length ? `Did you mean ${suggestions.join(", ")}?` : "search for it.", suggestions });
			return;
		}
		const signature = signatureFor(data, found, entry.name);
		const props = entry.props || [];
		const verdicts = props.map((prop) => {
			if(!signature || !signature.checkable) {
				return { prop, verdict: "unchecked" };
			}
			if(signature.props.includes(prop) || BASE_PROPS.includes(prop)) {
				return { prop, verdict: "documented" };
			}
			if(signature.open && isDomProp(prop) && !/^on[A-Z]/.test(prop)) {
				return { prop, verdict: "dom-attribute" };
			}
			const callbacks = /^on[A-Z]/.test(prop) ? signature.props.filter((own) => /^on[A-Z]\w*(Change|Select|Commit)$/.test(own)) : [];
			return { prop, verdict: "notDocumented", suggestions: Array.from(new Set(callbacks.concat(text.didYouMean(prop, signature.props, 3)))).slice(0, 4) };
		});
		verdicts.filter((verdict) => verdict.verdict === "notDocumented").forEach((verdict) => findings.push({
			severity: verdict.prop === "onChange" || !signature.open ? "error" : "warning",
			code: "unknown-prop",
			component: entry.name,
			message: `${entry.name} does not document \`${verdict.prop}\`.`,
			fix: verdict.suggestions.length ? `Did you mean ${verdict.suggestions.map((prop) => `\`${prop}\``).join(", ")}?` : "Read the API with get_component.",
			suggestions: verdict.suggestions
		}));
		findings.push({ severity: "pass", code: "checked", component: entry.name, entry: found, verdicts });
	});
	return findings;
};

/**
 * @param {object} input
 * @param {string} [input.code] one file's source
 * @param {string} [input.filename]
 * @param {string[]} [input.files] paths, relative to cwd
 * @param {Array<{name: string, props?: string[], entry?: string}>} [input.components] planned usage
 * @param {string} [input.cwd] the project; adds the stylesheet and installed-copies checks
 * @param {object} data the snapshot
 * @returns {Promise<object>}
 */
const validate = (input, data) => {
	const cwd = input.cwd ? resolve(input.cwd) : null;
	const sources = (input.code ? [Promise.resolve({ file: input.filename || null, source: input.code })] : [])
		.concat((input.files || []).map((file) => readFile(cwd ? join(cwd, file) : resolve(file), "utf8")
			.then((source) => ({ file, source }), (error) => ({ file, error: error.message }))));
	return Promise.all(sources).then((loaded) => {
		const results = loaded.map((entry) => (entry.error ? { file: entry.file, findings: [{ severity: "error", code: "unreadable", message: entry.error, file: entry.file }], checkedCalls: 0, imports: 0, looks: [] } : checkSource(entry.source, data, entry.file)));
		const planned = checkPlanned(input.components || [], data);
		const looks = Array.from(new Set(results.flatMap((result) => result.looks)));
		return (cwd ? project.context({ cwd, data }) : Promise.resolve(null)).then((context) => {
			const projectFindings = context ? context.issues.filter((issue) => ["missing-source", "source-not-found", "two-qrp-copies", "cdn-and-npm", "look-css-missing", "css-no-theme", "no-qrp", "old-release"].includes(issue.code))
				.map((issue) => ({ severity: issue.severity, code: issue.code, message: issue.message, fix: issue.fix, file: null, line: null })) : [];
			const lookFindings = context && context.css && context.css.exists ? looks.filter((look) => !context.css.lookCss.includes(look))
				.filter((look) => !projectFindings.some((finding) => finding.code === "look-css-missing" && finding.message.includes(`styles/${look}.js`)))
				.map((look) => ({ severity: "error", code: "look-css-missing", message: `The code imports styles/${look}.js but ${context.css.file} lacks styles/${look}.css.`, fix: `@import "${PACKAGE}/styles/${look}.css";`, file: null, line: null })) : [];
			const entries = context ? context.installedEntries : null;
			const installedFindings = entries ? results.flatMap((result) => result.specifiers || [])
				.filter((entry) => entry.specifier === PACKAGE || entry.specifier.startsWith(`${PACKAGE}/`))
				.filter((entry) => !knownSpecifier(entry.specifier, { exports: {}, specifiers: entries }))
				.map((entry) => ({ severity: "error", code: "not-in-installed", message: `"${entry.specifier}" is not exported by the installed ${PACKAGE} (${(context.versions[PACKAGE] || {}).installed || "?"}).`, fix: `Install a release that exports it; get_project_context shows the installed entries.`, file: entry.file, line: entry.line })) : [];
			const findings = results.flatMap((result) => result.findings).concat(planned.filter((finding) => finding.severity !== "pass"), projectFindings, lookFindings, installedFindings);
			const counts = ["error", "warning", "info"].reduce((acc, severity) => Object.assign(acc, { [severity]: findings.filter((finding) => finding.severity === severity).length }), {});
			return {
				ok: counts.error === 0,
				counts,
				findings,
				planned: planned.filter((finding) => finding.severity === "pass").map((finding) => ({ component: finding.component, entry: finding.entry, props: finding.verdicts })),
				checked: {
					files: results.length,
					imports: results.reduce((sum, result) => sum + result.imports, 0),
					componentCalls: results.reduce((sum, result) => sum + result.checkedCalls, 0),
					project: Boolean(context)
				},
				limits: "String scanning, not a parser: props are checked only on `Name({ … })` calls with an object literal, against the API of the qrp-shadcdn version this server describes."
			};
		});
	});
};

export default {
	parseImports,
	objectEntries,
	checkSource,
	validate
};
