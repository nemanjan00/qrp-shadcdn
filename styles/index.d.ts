/**
 * Looks: ReUI's / shadcn create's visual styles for every qrp-shadcdn
 * component and ReUI primitive. Import a look module once, before rendering:
 *
 *   import "@nemanjan00/qrp-shadcdn/styles/nova.js";
 */

/** The eight looks; new-york (no look) is qrp-shadcdn's default. */
export type LookName = "vega" | "nova" | "maia" | "lyra" | "mira" | "luma" | "sera" | "rhea";

/** A slot's classes in a look: its own classes and/or a cva it renders. */
export interface LookSlot {
	base?: string;
	cva?: string;
	/** Static variant values the slot passes to its cva. */
	props?: Record<string, string>;
	/** A popup content's placement defaults in this look (`align`, `side`, `sideOffset`, `alignOffset`). */
	placement?: { side?: string; align?: string; sideOffset?: number; alignOffset?: number };
}

/** A cva() definition as the registry source writes it. */
export interface LookCva {
	base: string;
	variants?: Record<string, Record<string, string>>;
	compoundVariants?: Array<Record<string, string | string[]> & { class: string }>;
	defaultVariants?: Record<string, string>;
}

export interface LookTable {
	slots: Record<string, LookSlot>;
	cva: Record<string, LookCva>;
	/**
	 * `reui` only: per ReUI item, the slots it writes and its class strings
	 * the look changes, as [vega, look] pairs; a third entry names the slot
	 * whose className holds the string ("" for an unslotted element).
	 */
	swaps?: Record<string, { slots: string[]; pairs: Array<[string, string] | [string, string, string]> }>;
	/** `reui` of the base data only: every slot ReUI writes. */
	names?: string[];
}

/**
 * Generated look data (styles/data/<look>.js): `ui` for shadcn's stock
 * components, `reui` for ReUI's primitives. A look lists only what it changes
 * from the default (styles/data/base.js, which lists everything).
 */
export interface LookData {
	look: LookName | "base";
	ui: LookTable;
	reui: LookTable;
}

/**
 * Switch the look for what renders next; null goes back to new-york. `stock`
 * is vega's data, which recognises the vega stock classes ReUI's ports copy in.
 */
export function setStyle(data: LookData | null, base?: LookData, stock?: LookData): void;

/** The active look's name, null for new-york. */
export function getStyle(): LookName | null;

/** Apply the active look to a subtree now instead of on the next observer pass. */
export function applyStyle(root: Element): void;

/**
 * A look's classes for a slot (`"reui:<slot>"` for ReUI's namespace when both
 * define the slot), with variant values. Null when the slot is unknown.
 */
export function lookClasses(data: LookData, base: LookData, slot: string, choice?: Record<string, string>): string | null;

export const LOOKS: LookName[];
