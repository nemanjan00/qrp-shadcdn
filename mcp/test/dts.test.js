import { test } from "node:test";
import assert from "node:assert/strict";
import dts from "../src/dts/index.js";

const INDEX = `
// --- shared ---
export interface Props { bind?: any; [key: string]: any; }
export interface BaseProps extends Props { class?: string; className?: string; as?: string; }
export interface QsComponent<P = {}, E extends Element = HTMLElement> {
	(props: P & BaseProps, ...children: any[]): E;
	(...children: any[]): E;
}
export interface OpenProps { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; }
export type QsRoot<P = {}> = (props: P & OpenProps) => DocumentFragment;
export type MaybeThunk<T> = T | (() => T);

// --- basic ---
export type ButtonVariant = "default" | "outline";
/** Button props. */
export interface ButtonProps {
	/** The look. */
	variant?: MaybeThunk<ButtonVariant>;
	size?: "sm" | "lg";
}
/** Defaults type=button. */
export const Button: QsComponent<ButtonProps, HTMLButtonElement>;
export const Dialog: QsComponent<{ modal?: boolean } & OpenProps>;
export interface Parts<P extends string> {
	Item: QsComponent<{ inset?: boolean; value: Record<string, number> }>;
}
export const MenuItem: Parts<"menu">["Item"];
export function confirm(options?: { title?: string }): Promise<boolean>;
/* a plain block comment */
export const Plain: QsComponent<Omit<ButtonProps, "size">>;
export * from "./reui.js";
`;

const REUI = `
import type { QsComponent, BaseProps } from "./index.js";
type Tone = "info" | "success";
export interface PartFn<P = {}> { (props: P, ...children: any[]): any; }
export type BadgeVariant = "outline" | \`\${Tone}-light\`;
export const Badge: PartFn<BaseProps & { variant?: BadgeVariant }>;
export function Grid(props: { table: unknown; rows?: number }, ...children: any[]): any;
`;

const program = () => dts.createProgram([
	{ file: "index.d.ts", text: INDEX, resolveImport: (from) => (from === "./reui.js" ? "reui.d.ts" : null) },
	{ file: "reui.d.ts", text: REUI, resolveImport: (from) => (from === "./index.js" ? "index.d.ts" : null) }
]);

test("parse: statements with JSDoc and sections, plain comments skipped", () => {
	const decls = dts.parse(INDEX);
	const button = decls.find((decl) => decl.name === "Button");
	assert.equal(button.kind, "const");
	assert.equal(button.doc, "Defaults type=button.");
	assert.equal(button.section, "basic");
	assert.equal(decls.find((decl) => decl.name === "Plain").kind, "const");
	assert.ok(decls.every((decl) => decl.kind !== "other"));
	const iface = decls.find((decl) => decl.name === "QsComponent");
	assert.equal(iface.members.filter((member) => member.kind === "call").length, 2);
});

test("parseMembers: generics with commas stay one member", () => {
	const members = dts.parseMembers("value: Record<string, T[]>;\n/** Doc. */\nonMove?: (a: number, b: number) => void;\n[key: string]: any");
	assert.deepEqual(members.map((member) => member.name || member.kind), ["value", "onMove", "index"]);
	assert.equal(members[1].doc, "Doc.");
});

test("exportsOf follows export * into other files", () => {
	const names = program().exportsOf("index.d.ts");
	["Button", "Dialog", "MenuItem", "confirm", "Badge", "Grid", "ButtonProps"].forEach((name) => assert.ok(names.includes(name), name));
});

test("describe: component props through interfaces, intersections and indexed generics", () => {
	const p = program();
	const button = p.describe("index.d.ts", "Button");
	assert.equal(button.kind, "component");
	assert.deepEqual(button.props.map((prop) => prop.name), ["variant", "size"]);
	assert.equal(button.props[0].doc, "The look.");
	assert.deepEqual(button.props[0].values, ["default", "outline"]);
	assert.deepEqual(button.props[1].values, ["sm", "lg"]);
	assert.equal(button.open, true);
	assert.deepEqual(p.describe("index.d.ts", "Dialog").props.map((prop) => prop.name).sort(), ["defaultOpen", "modal", "onOpenChange", "open"]);
	assert.deepEqual(p.describe("index.d.ts", "MenuItem").props.map((prop) => prop.name), ["inset", "value"]);
	assert.deepEqual(p.describe("index.d.ts", "Plain").props.map((prop) => prop.name), ["variant"]);
	assert.equal(p.describe("index.d.ts", "confirm").kind, "function");
});

test("describe: imports, generic call interfaces, template literal values, closed props", () => {
	const p = program();
	const badge = p.describe("reui.d.ts", "Badge");
	assert.equal(badge.kind, "component");
	assert.deepEqual(badge.props.map((prop) => prop.name), ["variant"]);
	assert.deepEqual(badge.props[0].values, ["outline", "info-light", "success-light"]);
	const grid = p.describe("reui.d.ts", "Grid");
	assert.equal(grid.open, false);
	assert.deepEqual(grid.props.map((prop) => prop.name), ["table", "rows"]);
	assert.deepEqual(grid.unknownTypes, []);
});
