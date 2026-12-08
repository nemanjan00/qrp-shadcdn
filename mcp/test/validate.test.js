import { test } from "node:test";
import assert from "node:assert/strict";
import helpers from "./helpers/index.js";
import validate from "../src/validate/index.js";

const run = (code) => helpers.context().then((built) => validate.validate({ code }, built.data));
const codes = (answer) => answer.findings.map((finding) => finding.code);

test("clean qrp-shadcdn code passes", () => run(`import { el, state, list } from "@nemanjan00/qrp";
import { Button, Switch, Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui";
const s = state({ on: false, plan: "team", rows: [] });
el("div", {},
	Switch({ checked: [s, "on"], id: "on", "aria-label": "On" }),
	Select({ value: () => s.plan, onValueChange: (plan) => { s.plan = plan; } }, SelectTrigger(SelectValue()), SelectContent(SelectItem({ value: "team" }, "Team"))),
	Button({ variant: "outline", size: "sm", onclick: () => { s.on = !s.on; }, disabled: () => s.on }, "Toggle"),
	Badge({ variant: "success-light" }, "Paid"),
	el("ul", {}, list(() => s.rows, (row) => row.id, (row) => el("li", {}, row.name))));
`).then((answer) => {
	assert.equal(answer.ok, true, JSON.stringify(answer.findings));
	assert.deepEqual(answer.findings, []);
	assert.equal(answer.checked.componentCalls, 5);
}));

test("unknown exports, entries, default and deep imports", () => run(`import { Selectt } from "@nemanjan00/qrp-shadcdn";
import { DataGrid } from "@nemanjan00/qrp-shadcdn";
import x from "@nemanjan00/qrp-shadcdn";
import { Button } from "@nemanjan00/qrp-shadcdn/components/button.js";
import { thing } from "@nemanjan00/qrp-shadcdn/nope";
`).then((answer) => {
	const unknown = answer.findings.filter((finding) => finding.code === "unknown-export");
	assert.deepEqual(unknown[0].suggestions.slice(0, 1), ["Select"]);
	// DataGrid's own entry, not the aggregate /reui (which pulls in every optional peer).
	assert.ok(unknown[1].fix.includes("\"@nemanjan00/qrp-shadcdn/reui/data-grid\""));
	["default-import", "deep-import", "unknown-entry"].forEach((code) => assert.ok(codes(answer).includes(code), code));
	assert.equal(answer.ok, false);
}));

test("props: onChange, typos, bad variant values, asChild, children, snapshots", () => run(`import { Button, Switch, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
Switch({ checked: s.on, onChange: save });
Button({ variant: "primary", sise: "sm", className: "w-full", onClick: go });
DialogTrigger({ asChild: true }, Button("Open"));
Button({ asChild: true }, el("a", { href: "/x" }, "Docs"));
Button({ children: "x" });
`).then((answer) => {
	const byCode = Object.fromEntries(answer.findings.map((finding) => [finding.code, finding]));
	assert.equal(byCode["unknown-callback"].severity, "error");
	assert.ok(byCode["unknown-callback"].fix.startsWith("onCheckedChange"));
	assert.equal(byCode["snapshot-value"].line, 2);
	assert.ok(byCode["unknown-value"].message.includes("\"primary\""));
	assert.deepEqual(byCode["unknown-prop"].suggestions, ["size"]);
	assert.equal(byCode.classname.severity, "info");
	assert.equal(byCode["camelcase-listener"].severity, "info");
	// Trigger parts document asChild; Button does not.
	assert.equal(answer.findings.filter((finding) => finding.code === "as-child").length, 1);
	assert.equal(byCode["as-child"].fix, "Button({ as: \"a\", href: \"…\" }, …)");
	assert.equal(byCode["children-prop"].severity, "error");
}));

test("React habits, spread map, a second qrp core; comments and strings are ignored", () => run(`import { useState } from "react";
import { state } from "https://cdn.jsdelivr.net/npm/@nemanjan00/qrp/+esm";
/** @returns {Promise<Element>} useEffect( in a comment */
const label = "<Button> in a string";
const [open, setOpen] = useState(false);
const view = <Button onClick={go}>Hi</Button>;
el("ul", {}, ...s.rows.map(Row));
node.innerHTML = html;
`).then((answer) => {
	["react-import", "react-hook", "jsx", "jsx-attribute", "spread-map", "cdn-import", "inner-html"].forEach((code) => assert.ok(codes(answer).includes(code), code));
	assert.equal(answer.findings.filter((finding) => finding.code === "react-hook").length, 1);
	assert.equal(answer.findings.filter((finding) => finding.code === "jsx").length, 1);
}));

test("planned components: documented, DOM attribute, not documented", () => helpers.context().then((built) => validate.validate({ components: [
	{ name: "Switch", props: ["checked", "onChange", "aria-label"] },
	{ name: "DataGrid", props: ["table", "data"] },
	{ name: "Swtich", props: [] }
] }, built.data)).then((answer) => {
	const switchVerdicts = answer.planned.find((entry) => entry.component === "Switch").props;
	assert.deepEqual(switchVerdicts.map((entry) => entry.verdict), ["documented", "notDocumented", "dom-attribute"]);
	assert.deepEqual(switchVerdicts[1].suggestions, ["onCheckedChange"]);
	assert.equal(answer.planned.find((entry) => entry.component === "DataGrid").entry, "@nemanjan00/qrp-shadcdn/reui/data-grid");
	assert.ok(answer.findings.some((finding) => finding.component === "DataGrid" && finding.message.includes("`data`")));
	assert.ok(answer.findings.some((finding) => finding.component === "Swtich" && finding.suggestions.includes("Switch")));
}));

test("per-primitive ReUI entries: known, checked against the aggregate's signatures", () => run(`import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { Stepper } from "@nemanjan00/qrp-shadcdn/reui/stepper.js";
Rating({ value: 3, ratingg: 2 });
Badge({ variant: "success-light" }, "Active");
`).then((answer) => {
	assert.equal(codes(answer).includes("unknown-entry"), false);
	const deep = answer.findings.filter((finding) => finding.code === "deep-import");
	assert.equal(deep.length, 1);
	assert.ok(deep[0].fix.includes("\"@nemanjan00/qrp-shadcdn/reui/stepper\""));
	const unknown = answer.findings.filter((finding) => finding.code === "unknown-export");
	assert.equal(unknown.length, 1);
	assert.ok(unknown[0].fix.includes("\"@nemanjan00/qrp-shadcdn/reui/data-grid\""));
	assert.ok(answer.findings.some((finding) => finding.message && finding.message.includes("ratingg")));
}));
