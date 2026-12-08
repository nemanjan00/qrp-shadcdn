// String HTML for the static docs pages. `h()` children are HTML already;
// text goes through `esc()` first. Attribute values are always escaped.

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

/** Escapes text for HTML content and attribute values. */
export const esc = (value) => String(value === undefined || value === null ? "" : value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

const attrs = (props) => Object.entries(props || {})
	.filter(([, value]) => value !== undefined && value !== null && value !== false)
	.map(([key, value]) => (value === true ? ` ${key}` : ` ${key}="${esc(value)}"`))
	.join("");

const flat = (children) => children.flat(Infinity).filter((child) => child !== undefined && child !== null && child !== false).join("");

/**
 * One element as a string.
 * @param {string} tag
 * @param {object|null} [props] attributes; `true` writes a bare attribute, false/null skip it
 * @param {...(string|string[])} children HTML strings
 */
export const h = (tag, props, ...children) => {
	if(VOID.has(tag)) {
		return `<${tag}${attrs(props)}>`;
	}

	return `<${tag}${attrs(props)}>${flat(children)}</${tag}>`;
};

/** Joins HTML fragments, skipping empty ones. */
export const join = (...parts) => flat(parts);

export default { esc, h, join };
