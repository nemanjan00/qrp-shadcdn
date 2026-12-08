// A small reader for qrp-shadcdn's hand-written .d.ts files: enough to list
// each declaration with its JSDoc, and to answer "which props does this
// component take?" for validate_usage and get_component. It is not a
// TypeScript parser. It splits top-level statements, reads interface members
// and resolves prop types through &, |, object literals, interfaces (with
// extends), aliases, imports and the Omit/Pick/Partial helpers. Anything else
// comes back as `unknown`, and callers treat that as "cannot check".

// Props every component takes on top of its own (index.d.ts BaseProps).
const BASE_PROPS = ["class", "className", "as"];
// Types that accept any key: qrp's el() props.
const OPEN_TYPES = ["Props", "Record"];
const PASS_THROUGH = ["Partial", "Required", "Readonly", "MaybeThunk", "NonNullable"];
const IDENT = /^[A-Za-z_$][\w$]*/;

/** Walks `text`, calling `visit(char, index, depth)` outside strings and comments. */
const scan = (text, visit) => {
	const length = text.length;
	let depth = 0;
	let index = 0;
	while(index < length) {
		const char = text[index];
		const next = text[index + 1];
		if(char === "/" && next === "/") {
			const end = text.indexOf("\n", index);
			index = end === -1 ? length : end;
		} else if(char === "/" && next === "*") {
			const end = text.indexOf("*/", index + 2);
			const stop = end === -1 ? length : end + 2;
			visit({ comment: text.slice(index, stop) }, index, depth);
			index = stop;
		} else if(char === "\"" || char === "'" || char === "`") {
			let end = index + 1;
			while(end < length && text[end] !== char) {
				end += text[end] === "\\" ? 2 : 1;
			}
			index = end + 1;
		} else {
			if(char === "(" || char === "{" || char === "[") {
				depth += 1;
			}
			if(char === ")" || char === "}" || char === "]") {
				depth -= 1;
			}
			const stop = visit(char, index, depth);
			if(stop === false) {
				return;
			}
			index += 1;
		}
	}
};

/** Splits `text` at `separators` that sit at depth 0 (angle brackets count, `=>` does not). */
const splitTop = (text, separators) => {
	const parts = [];
	let angle = 0;
	let start = 0;
	scan(text, (char, index, depth) => {
		if(typeof char !== "string") {
			return;
		}
		if(char === "<") {
			angle += 1;
		}
		if(char === ">" && text[index - 1] !== "=") {
			angle = Math.max(0, angle - 1);
		}
		if(depth === 0 && angle === 0 && separators.includes(char)) {
			parts.push(text.slice(start, index));
			start = index + 1;
		}
	});
	parts.push(text.slice(start));
	return parts.map((part) => part.trim()).filter(Boolean);
};

const docText = (comment) => (comment || "")
	.replace(/^\/\*\*?/, "")
	.replace(/\*\/$/, "")
	.split("\n")
	.map((line) => line.replace(/^\s*\* ?/, ""))
	.join("\n")
	.trim();

/** Strips one pair of parentheses that wraps the whole text. */
const unwrap = (text) => {
	const trimmed = text.trim();
	if(!trimmed.startsWith("(") || !trimmed.endsWith(")")) {
		return trimmed;
	}
	let closesAt = -1;
	scan(trimmed, (char, index, depth) => {
		if(char === ")" && depth === 0) {
			closesAt = index;
			return false;
		}
		return undefined;
	});
	return closesAt === trimmed.length - 1 ? unwrap(trimmed.slice(1, -1)) : trimmed;
};

/** The text between the first depth-0 `open` and its match. */
const bracketed = (text, open, close) => {
	const start = text.indexOf(open);
	if(start === -1) {
		return null;
	}
	let level = 0;
	let end = -1;
	scan(text.slice(start), (char, index) => {
		if(char === open) {
			level += 1;
		}
		if(char === close) {
			level -= 1;
			if(level === 0) {
				end = index;
				return false;
			}
		}
		return undefined;
	});
	return end === -1 ? null : text.slice(start + 1, start + end);
};

/** Generic arguments of `Name<A, B>` as text, or [] when there are none. */
const typeArgs = (text) => {
	const open = text.indexOf("<");
	if(open === -1) {
		return [];
	}
	let level = 0;
	let end = -1;
	Array.from(text).some((char, index) => {
		if(index < open) {
			return false;
		}
		if(char === "<") {
			level += 1;
		}
		if(char === ">" && text[index - 1] !== "=") {
			level -= 1;
			if(level === 0) {
				end = index;
				return true;
			}
		}
		return false;
	});
	return end === -1 ? [] : splitTop(text.slice(open + 1, end), [","]);
};

/** The text inside a leading `<…>` (type parameters), angle brackets matched, `=>` ignored. */
const typeParamsText = (text) => {
	let level = 0;
	let end = -1;
	Array.from(text).some((char, index) => {
		if(char === "<") {
			level += 1;
		}
		if(char === ">" && text[index - 1] !== "=") {
			level -= 1;
			if(level === 0) {
				end = index;
				return true;
			}
		}
		return false;
	});
	return end === -1 ? null : text.slice(1, end);
};

/** Interface or object-literal members. */
const parseMembers = (body) => {
	const chunks = [];
	let start = 0;
	let doc = "";
	let docs = [];
	let angle = 0;
	scan(body, (char, index, depth) => {
		if(typeof char !== "string") {
			if(depth === 0 && char.comment.startsWith("/**")) {
				doc = char.comment;
			}
			return;
		}
		if(char === "<") {
			angle += 1;
		}
		if(char === ">" && body[index - 1] !== "=") {
			angle = Math.max(0, angle - 1);
		}
		if(depth === 0 && angle === 0 && (char === ";" || char === "," || char === "\n")) {
			const chunk = body.slice(start, index);
			const clean = chunk.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").trim();
			// A newline only ends a member that is complete (type after the colon, no dangling operator).
			const complete = char !== "\n" || (/:/.test(clean) && !/[|&,:(<=]$/.test(clean) && !/^\|/.test(body.slice(index + 1).trim()));
			if(complete) {
				if(clean) {
					chunks.push(clean);
					docs.push(doc);
				}
				doc = "";
				start = index + 1;
			}
		}
	});
	const rest = body.slice(start).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").trim();
	if(rest) {
		chunks.push(rest);
		docs = docs.concat([doc]);
	}
	return chunks.map((chunk, index) => {
		const docLine = docText(docs[index]);
		if(chunk.startsWith("[")) {
			return { kind: "index", text: chunk };
		}
		if(chunk.startsWith("(") || chunk.startsWith("<")) {
			return { kind: "call", text: chunk, params: bracketed(chunk, "(", ")") || "" };
		}
		if(chunk.startsWith("new ") || chunk.startsWith("new(")) {
			return { kind: "construct", text: chunk };
		}
		const match = /^(?:readonly\s+)?(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$-]*))(\?)?\s*(\(|<|:)?/.exec(chunk);
		if(!match) {
			return { kind: "unknown", text: chunk };
		}
		const name = match[1] || match[2] || match[3];
		const optional = Boolean(match[4]);
		if(match[5] === "(" || match[5] === "<") {
			return { kind: "method", name, optional, type: chunk.slice(match[0].length - 1).trim(), doc: docLine };
		}
		return { kind: "property", name, optional, type: chunk.slice(match[0].length).trim(), doc: docLine };
	});
};

/** Top-level statements of a .d.ts file, each with the JSDoc before it. */
const statements = (text) => {
	const found = [];
	let start = 0;
	let doc = "";
	let section = "";
	let level = 0;
	scan(text, (char, index, depth) => {
		if(typeof char !== "string") {
			if(depth === 0 && !text.slice(start, index).trim()) {
				doc = char.comment.startsWith("/**") ? char.comment : doc;
				start = index + char.comment.length;
			}
			return;
		}
		level = depth;
		const head = text.slice(start, index + 1).trimStart();
		const blockHead = /^(export\s+)?(declare\s+)?(interface|namespace|module|enum|class)\b/.test(head);
		// A `{}` inside the head's type parameters (`<P = {}>`) does not close the body.
		const openAngles = blockHead ? (head.replace(/=>/g, "").match(/</g) || []).length - (head.replace(/=>/g, "").match(/>/g) || []).length : 0;
		const ends = (char === ";" && depth === 0) || (char === "}" && depth === 0 && blockHead && openAngles <= 0);
		if(ends) {
			const body = text.slice(start, index + 1).trim();
			found.push({ text: body, doc: docText(doc), section });
			doc = "";
			start = index + 1;
		}
		if(char === "\n" && depth === 0) {
			const line = text.slice(text.lastIndexOf("\n", index - 1) + 1, index);
			const header = /^\/\/ ---\s*(.+?)\s*-*\s*$/.exec(line.trim());
			if(header) {
				section = header[1];
				start = index + 1;
			} else if(!text.slice(start, index).trim() || /^\s*\/\//.test(text.slice(start, index))) {
				start = index + 1;
			}
		}
	});
	return level === 0 ? found : found;
};

/** One statement → a declaration record. */
const declarationOf = (statement) => {
	const text = statement.text.replace(/^export\s+/, "").replace(/^declare\s+/, "");
	const exported = /^export\s/.test(statement.text);
	const base = { exported, doc: statement.doc, section: statement.section, text: statement.text };
	const reexport = /^export\s+\*\s+from\s+["']([^"']+)["']/.exec(statement.text);
	if(reexport) {
		return Object.assign(base, { kind: "reexport-all", from: reexport[1] });
	}
	const named = /^export\s+(?:type\s+)?\{([^}]*)\}\s*(?:from\s+["']([^"']+)["'])?/.exec(statement.text);
	if(named) {
		return Object.assign(base, { kind: "reexport", from: named[2] || null, names: named[1].split(",").map((spec) => spec.trim()).filter(Boolean).map((spec) => {
			const parts = spec.replace(/^type\s+/, "").split(/\s+as\s+/);
			return { name: parts[0].trim(), as: (parts[1] || parts[0]).trim() };
		}) });
	}
	const imported = /^import\s+(?:type\s+)?\{([^}]*)\}\s*from\s+["']([^"']+)["']/.exec(statement.text);
	if(imported) {
		return Object.assign(base, { kind: "import", from: imported[2], names: imported[1].split(",").map((spec) => spec.trim()).filter(Boolean).map((spec) => {
			const parts = spec.replace(/^type\s+/, "").split(/\s+as\s+/);
			return { name: parts[0].trim(), as: (parts[1] || parts[0]).trim() };
		}) });
	}
	const head = /^(const|let|var|function|interface|type|class|enum|namespace)\s+([A-Za-z_$][\w$]*)/.exec(text);
	if(!head) {
		return Object.assign(base, { kind: "other" });
	}
	const kind = head[1] === "let" || head[1] === "var" ? "const" : head[1];
	const name = head[2];
	const after = text.slice(head[0].length);
	if(kind === "const") {
		const colon = after.indexOf(":");
		return Object.assign(base, { kind, name, type: colon === -1 ? "" : after.slice(colon + 1).replace(/;\s*$/, "").trim() });
	}
	if(kind === "function") {
		const params = bracketed(after, "(", ")") || "";
		const generic = after.trimStart().startsWith("<") ? bracketed(after, "<", ">") : null;
		return Object.assign(base, { kind, name, params, generic });
	}
	if(kind === "type") {
		const trimmed = after.trimStart();
		const params = trimmed.startsWith("<") ? typeParamsText(trimmed) : null;
		const rest = params === null ? trimmed : trimmed.slice(params.length + 2);
		return Object.assign(base, { kind, name, params, type: rest.slice(rest.indexOf("=") + 1).replace(/;\s*$/, "").trim() });
	}
	if(kind === "interface") {
		const trimmed = after.trimStart();
		const params = trimmed.startsWith("<") ? typeParamsText(trimmed) : null;
		const rest = params === null ? trimmed : trimmed.slice(params.length + 2);
		const braceAt = rest.indexOf("{");
		const extendsMatch = /\bextends\s+([\s\S]+)$/.exec(rest.slice(0, braceAt));
		const body = bracketed(rest.slice(braceAt), "{", "}") || "";
		return Object.assign(base, {
			kind,
			name,
			params,
			body,
			extends: extendsMatch ? splitTop(extendsMatch[1], [","]) : [],
			members: parseMembers(body)
		});
	}
	return Object.assign(base, { kind, name });
};

/** Parses one file's text into declarations. */
const parse = (text) => statements(text).map(declarationOf);

/** The first parameter's type of a function's parameter list text. */
const firstParamType = (params) => {
	const first = splitTop(params || "", [","])[0];
	if(!first || first.startsWith("...")) {
		return null;
	}
	const colon = first.indexOf(":");
	return colon === -1 ? null : first.slice(colon + 1).trim();
};

/** Type parameter names of a `<P extends X, Q = Y>` list. */
const paramNames = (params) => splitTop(params || "", [","]).map((param) => (IDENT.exec(param) || [""])[0]).filter(Boolean);

/** Replaces type parameters with the given arguments in a type text. */
const substitute = (text, params, args) => paramNames(params).reduce((result, name, index) => {
	if(args[index] === undefined) {
		return result;
	}
	return result.replace(new RegExp(`(?<![\\w$.])${name.replace(/\$/g, "\\$")}(?![\\w$])`, "g"), `(${args[index]})`);
}, text);

const emptyProps = () => ({ props: new Map(), open: false, base: false, unknown: [] });

const mergeInto = (target, source) => {
	source.props.forEach((value, key) => {
		if(!target.props.has(key)) {
			target.props.set(key, value);
		}
	});
	return {
		props: target.props,
		open: target.open || source.open,
		base: target.base || source.base,
		unknown: target.unknown.concat(source.unknown)
	};
};

const stringLiterals = (text) => (text.match(/["']([^"']+)["']/g) || []).map((literal) => literal.slice(1, -1));

/**
 * A set of parsed .d.ts files that can resolve names across their imports.
 * @param {Array<{file: string, text: string, resolveImport?: (from: string) => string|null}>} files
 */
const createProgram = (files) => {
	const parsed = new Map(files.map((entry) => [entry.file, { decls: parse(entry.text), resolveImport: entry.resolveImport || (() => null) }]));

	const localOf = (file, name) => {
		const entry = parsed.get(file);
		if(!entry) {
			return [];
		}
		return entry.decls.filter((decl) => decl.name === name);
	};

	/** Declarations a name means inside `file`: its own, then imports, then re-exports. */
	const lookup = (file, name, seen) => {
		const visited = seen || new Set();
		const key = `${file}#${name}`;
		if(visited.has(key)) {
			return [];
		}
		visited.add(key);
		const own = localOf(file, name);
		if(own.length) {
			return own.map((decl) => ({ file, decl }));
		}
		const entry = parsed.get(file);
		if(!entry) {
			return [];
		}
		const viaImport = entry.decls.filter((decl) => decl.kind === "import" || decl.kind === "reexport")
			.flatMap((decl) => decl.names.filter((spec) => spec.as === name).map((spec) => ({ from: decl.from, name: spec.name })))
			.filter((ref) => ref.from)
			.flatMap((ref) => {
				const target = entry.resolveImport(ref.from);
				return target ? lookup(target, ref.name, visited) : [];
			});
		if(viaImport.length) {
			return viaImport;
		}
		return entry.decls.filter((decl) => decl.kind === "reexport-all")
			.flatMap((decl) => {
				const target = entry.resolveImport(decl.from);
				return target ? lookup(target, name, visited) : [];
			});
	};

	const membersToProps = (members, file) => {
		const result = emptyProps();
		members.forEach((member) => {
			if(member.kind === "index") {
				result.open = true;
			}
			if(member.kind === "property" || member.kind === "method") {
				result.props.set(member.name, { name: member.name, type: member.type, optional: member.optional, doc: member.doc || "", file });
			}
		});
		return result;
	};

	/**
	 * The string literals a type allows ("default" | "outline", an alias of
	 * them, `${Tone}-light` over such an alias), or null when it allows more.
	 */
	const literalsOf = (typeText, file, depth) => {
		const depthLeft = depth === undefined ? 8 : depth;
		const text = unwrap(typeText || "");
		if(!text || depthLeft < 0) {
			return null;
		}
		const wrapper = /^(MaybeThunk|Controllable|NonNullable)\s*</.exec(text);
		if(wrapper) {
			return literalsOf(typeArgs(text)[0], file, depthLeft - 1);
		}
		const parts = splitTop(text, ["|"]);
		const lists = parts.map((part) => {
			const piece = unwrap(part);
			if(/^(null|undefined)$/.test(piece)) {
				return [];
			}
			const quoted = /^"([^"]*)"$|^'([^']*)'$/.exec(piece);
			if(quoted) {
				return [quoted[1] !== undefined ? quoted[1] : quoted[2]];
			}
			const template = /^`([^`$]*)\$\{([A-Za-z_$][\w$]*)\}([^`$]*)`$/.exec(piece);
			if(template) {
				const inner = literalsOf(template[2], file, depthLeft - 1);
				return inner ? inner.map((value) => `${template[1]}${value}${template[3]}`) : null;
			}
			if(/^[A-Za-z_$][\w$]*$/.test(piece)) {
				const alias = lookup(file, piece).find((ref) => ref.decl.kind === "type" && !ref.decl.params);
				return alias ? literalsOf(alias.decl.type, alias.file, depthLeft - 1) : null;
			}
			return null;
		});
		return lists.some((list) => list === null) ? null : Array.from(new Set(lists.flat()));
	};

	/** Props of a type expression in `file`. */
	const propsOf = (typeText, file, depth) => {
		const depthLeft = depth === undefined ? 12 : depth;
		const text = unwrap(typeText || "");
		if(!text || depthLeft < 0) {
			return Object.assign(emptyProps(), { unknown: [text || "?"] });
		}
		const union = splitTop(text, ["|"]);
		if(union.length > 1) {
			return union.reduce((acc, part) => mergeInto(acc, propsOf(part, file, depthLeft - 1)), emptyProps());
		}
		const intersection = splitTop(text, ["&"]);
		if(intersection.length > 1) {
			return intersection.reduce((acc, part) => mergeInto(acc, propsOf(part, file, depthLeft - 1)), emptyProps());
		}
		if(text.startsWith("{")) {
			return membersToProps(parseMembers(bracketed(text, "{", "}") || ""), file);
		}
		const nameMatch = IDENT.exec(text);
		if(!nameMatch) {
			return Object.assign(emptyProps(), { unknown: [text] });
		}
		const name = nameMatch[0];
		const args = typeArgs(text);
		if(name === "BaseProps") {
			const base = emptyProps();
			BASE_PROPS.forEach((prop) => base.props.set(prop, { name: prop, type: "ClassValue | string", optional: true, doc: "", base: true }));
			return Object.assign(base, { base: true, open: true });
		}
		if(OPEN_TYPES.includes(name)) {
			return Object.assign(emptyProps(), { open: true });
		}
		if(PASS_THROUGH.includes(name) && args.length) {
			return propsOf(args[0], file, depthLeft - 1);
		}
		if((name === "Omit" || name === "Pick") && args.length === 2) {
			const inner = propsOf(args[0], file, depthLeft - 1);
			const keys = stringLiterals(args[1]);
			const kept = new Map(Array.from(inner.props.entries()).filter(([key]) => (name === "Omit" ? !keys.includes(key) : keys.includes(key))));
			return Object.assign(inner, { props: kept });
		}
		const found = lookup(file, name);
		if(!found.length) {
			return Object.assign(emptyProps(), { unknown: [name] });
		}
		return found.reduce((acc, ref) => {
			const decl = ref.decl;
			if(decl.kind === "interface") {
				const members = decl.params && args.length ? parseMembers(substitute(decl.body, decl.params, args)) : decl.members;
				const own = membersToProps(members, ref.file);
				return decl.extends.reduce((inner, parent) => mergeInto(inner, propsOf(substitute(parent, decl.params, args), ref.file, depthLeft - 1)), mergeInto(acc, own));
			}
			if(decl.kind === "type") {
				return mergeInto(acc, propsOf(substitute(decl.type, decl.params, args), ref.file, depthLeft - 1));
			}
			return mergeInto(acc, Object.assign(emptyProps(), { unknown: [name] }));
		}, emptyProps());
	};

	/**
	 * What calling an export looks like: a component (props + children), an
	 * overlay root, a plain function or a value.
	 * @returns {{kind: string, propsType: string|null, file: string|null}}
	 */
	const signatureOf = (typeText, file, depth) => {
		const depthLeft = depth === undefined ? 8 : depth;
		const text = unwrap(typeText || "");
		if(!text || depthLeft < 0) {
			return { kind: "value", propsType: null, file };
		}
		const name = (IDENT.exec(text) || [""])[0];
		const args = typeArgs(text);
		if(name === "QsComponent") {
			return { kind: "component", propsType: args.length ? `(${args[0]}) & BaseProps` : "BaseProps", file };
		}
		if(name === "QsRoot") {
			return { kind: "root", propsType: args.length ? `(${args[0]}) & OpenProps & BaseProps` : "OpenProps & BaseProps", file };
		}
		if(text.startsWith("(") && /=>/.test(text)) {
			const params = bracketed(text, "(", ")");
			const first = firstParamType(params);
			return { kind: "function", propsType: first, file };
		}
		const indexed = /^([A-Za-z_$][\w$]*)\s*(<[\s\S]*>)?\s*\[\s*["']([^"']+)["']\s*\]$/.exec(text);
		if(indexed) {
			const indexArgs = indexed[2] ? typeArgs(indexed[2]) : [];
			const member = lookup(file, indexed[1]).flatMap((ref) => (ref.decl.members || []).filter((entry) => entry.name === indexed[3])
				.map((entry) => ({ entry, file: ref.file, decl: ref.decl })))[0];
			return member ? signatureOf(substitute(member.entry.type, member.decl.params, indexArgs), member.file, depthLeft - 1) : { kind: "value", propsType: null, file };
		}
		if(!name) {
			return { kind: "value", propsType: null, file };
		}
		const refs = lookup(file, name);
		const alias = refs.find((ref) => ref.decl.kind === "type");
		if(alias) {
			return signatureOf(substitute(alias.decl.type, alias.decl.params, args), alias.file, depthLeft - 1);
		}
		const iface = refs.find((ref) => ref.decl.kind === "interface");
		if(iface) {
			const call = iface.decl.members.find((member) => member.kind === "call");
			if(call) {
				const first = firstParamType(substitute(call.params, iface.decl.params, args));
				return { kind: "component", propsType: first, file: iface.file };
			}
			return { kind: "object", propsType: null, file: iface.file, members: iface.decl.members.filter((member) => member.name).map((member) => member.name) };
		}
		return { kind: "value", propsType: null, file };
	};

	/**
	 * Describes one exported name of `file`: its declaration text and, for a
	 * component, the props it documents.
	 */
	const describe = (file, name) => {
		const refs = lookup(file, name).filter((ref) => ["const", "function", "interface", "type", "class", "enum"].includes(ref.decl.kind));
		if(!refs.length) {
			return null;
		}
		const primary = refs[0];
		const decl = primary.decl;
		const signature = decl.kind === "const" ? signatureOf(decl.type, primary.file)
			: decl.kind === "function" ? { kind: "function", propsType: firstParamType(decl.params), file: primary.file }
				: { kind: decl.kind, propsType: null, file: primary.file };
		const resolved = signature.propsType ? propsOf(signature.propsType, signature.file || primary.file) : null;
		return {
			name,
			kind: signature.kind,
			file: primary.file,
			section: decl.section || "",
			doc: refs.map((ref) => ref.decl.doc).filter(Boolean).join("\n\n"),
			declaration: refs.map((ref) => (ref.decl.doc ? `/** ${ref.decl.doc.replace(/\n/g, "\n * ")} */\n` : "") + ref.decl.text).join("\n"),
			propsType: signature.propsType || null,
			props: resolved ? Array.from(resolved.props.values()).filter((prop) => !prop.base).map((prop) => {
				const values = prop.file ? literalsOf(prop.type, prop.file) : null;
				return Object.assign({ name: prop.name, type: prop.type, optional: prop.optional, doc: prop.doc }, values && values.length ? { values } : {});
			}) : [],
			open: resolved ? resolved.open : true,
			unknownTypes: resolved ? Array.from(new Set(resolved.unknown)) : []
		};
	};

	/** Names a file exports, following `export *` and `export { } from`. */
	const exportsOf = (file, seen) => {
		const visited = seen || new Set();
		if(visited.has(file) || !parsed.has(file)) {
			return [];
		}
		visited.add(file);
		const entry = parsed.get(file);
		const own = entry.decls.filter((decl) => decl.exported && decl.name).map((decl) => decl.name);
		const named = entry.decls.filter((decl) => decl.kind === "reexport").flatMap((decl) => decl.names.map((spec) => spec.as));
		const star = entry.decls.filter((decl) => decl.kind === "reexport-all").flatMap((decl) => {
			const target = entry.resolveImport(decl.from);
			return target ? exportsOf(target, visited) : [];
		});
		return Array.from(new Set(own.concat(named, star)));
	};

	/** Interfaces and aliases a declaration text names that live in `file` (one level). */
	const referencedTypes = (file, text, exclude) => {
		const names = Array.from(new Set((text.match(/\b[A-Z][\w$]*\b/g) || []))).filter((name) => !exclude.includes(name));
		return names.flatMap((name) => localOf(file, name).filter((decl) => decl.kind === "interface" || decl.kind === "type"));
	};

	return { parsed, lookup, propsOf, literalsOf, signatureOf, describe, exportsOf, referencedTypes };
};

export default {
	BASE_PROPS,
	parse,
	parseMembers,
	splitTop,
	createProgram
};
