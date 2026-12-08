/**
 * utils/aria.js — ARIA attribute helpers shared by the form controls.
 */

/**
 * Spell boolean `aria-*` props out as "true"/"false", as React does: qrp's el()
 * writes `true` as an empty attribute, and ARIA reads `aria-invalid=""` as false.
 * TODO(qrp): el() should stringify booleans for aria-* attributes.
 *
 * @param {object} props el() props
 * @returns {object} the props with boolean aria-* values as strings
 */
export const ariaProps = (props) => Object.fromEntries(Object.entries(props).map(([key, value]) => {
	if(!key.startsWith("aria-")) {
		return [key, value];
	}

	if(typeof value === "boolean") {
		return [key, String(value)];
	}

	if(typeof value === "function") {
		return [key, () => {
			const next = value();

			return typeof next === "boolean" ? String(next) : next;
		}];
	}

	return [key, value];
}));
