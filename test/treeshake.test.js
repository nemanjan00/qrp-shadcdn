import test from "node:test";
import assert from "node:assert/strict";
import esbuild from "esbuild";
import path from "node:path";
import fs from "node:fs";

// The package entry is the unbundled source with `sideEffects` limited to CSS,
// so a bundler must drop every component an app doesn't import.
const bundle = (code) => esbuild.build({
	stdin: { contents: code, resolveDir: path.resolve("test"), loader: "js" },
	bundle: true,
	write: false,
	format: "esm",
	minify: true,
	logLevel: "silent"
}).then((result) => result.outputFiles[0].text);

test("importing Button alone leaves every other component out", () => bundle(
	"import { Button } from \"../index.js\"; document.body.append(Button(\"Hi\"));"
).then((code) => {
	assert.ok(code.includes("data-variant") || code.includes("button"), "Button is in");
	["dialog-content", "popover-content", "tooltip-content", "card-header", "sheet-content"].forEach((slot) => {
		assert.equal(code.includes(slot), false, `${slot} should be tree-shaken`);
	});
}));

test("importing Dialog leaves popups out", () => bundle(
	"import { Dialog, DialogContent } from \"../index.js\"; document.body.append(Dialog(DialogContent(\"x\")));"
).then((code) => {
	assert.ok(code.includes("dialog-content"));
	["popover-content", "tooltip-content", "hover-card-content"].forEach((slot) => {
		assert.equal(code.includes(slot), false, `${slot} should be tree-shaken`);
	});
}));

// Per-primitive ReUI entries (`@nemanjan00/qrp-shadcdn/reui/<name>`): a bundler
// links every module an entry re-exports before it tree-shakes, so the
// aggregate `/reui` entry puts every optional peer into the graph. Each
// primitive's own entry must reach only the peers it uses (dynamic imports
// included: Code Block loads shiki on demand). Not listed: none.
const PRIMITIVE_PEERS = {
	"cascader": ["@tanstack/virtual-core"],
	"code-block": ["shiki"],
	"data-grid": ["@tanstack/table-core", "@tanstack/virtual-core"],
	"data-grid-cell-selection": ["@tanstack/table-core", "@tanstack/virtual-core"],
	"date-selector": ["date-fns"],
	"event-calendar": ["@date-fns/tz", "date-fns"],
	"filters": ["date-fns"],
	"gantt": ["@date-fns/tz", "date-fns"],
	"phone-input": ["libphonenumber-js"]
};
const PACKAGE = JSON.parse(fs.readFileSync(path.resolve("package.json"), "utf8"));
const OPTIONAL_PEERS = Object.keys(PACKAGE.peerDependenciesMeta).filter((name) => PACKAGE.peerDependenciesMeta[name].optional);
const PRIMITIVES = Object.keys(PACKAGE.exports).filter((key) => /^\.\/reui\/[a-z0-9-]+$/.test(key)).map((key) => key.slice("./reui/".length));

/** Optional peers in the module graph of `code` (bundled with code splitting, so dynamic imports count). */
const peersReached = (code) => esbuild.build({
	stdin: { contents: code, resolveDir: path.resolve("test"), loader: "js" },
	bundle: true,
	write: false,
	metafile: true,
	splitting: true,
	outdir: "out",
	format: "esm",
	logLevel: "silent"
}).then((result) => {
	const inputs = Object.keys(result.metafile.inputs);
	return OPTIONAL_PEERS.filter((name) => inputs.some((input) => input.includes(`node_modules/${name}/`)));
});

test("importing Rating from its entry keeps every optional peer out of the graph", () => Promise.all([
	peersReached("import { Rating } from \"@nemanjan00/qrp-shadcdn/reui/rating\"; document.body.append(Rating({ value: 3 }));"),
	peersReached("import { Rating } from \"@nemanjan00/qrp-shadcdn/reui\"; document.body.append(Rating({ value: 3 }));")
]).then(([own, aggregate]) => {
	assert.deepEqual(own, []);
	// The aggregate entry still reaches them all: the reason the per-primitive entries exist.
	assert.deepEqual(aggregate.slice().sort(), OPTIONAL_PEERS.slice().sort());
}));

test("each per-primitive ReUI entry reaches only the optional peers it uses", () => {
	assert.ok(PRIMITIVES.includes("rating") && PRIMITIVES.length > 20, "package.json exports the per-primitive entries");
	Object.keys(PRIMITIVE_PEERS).forEach((name) => assert.ok(PRIMITIVES.includes(name), `${name} is an exported entry`));
	return PRIMITIVES.reduce((previous, name) => previous.then(() => peersReached(`export * from "@nemanjan00/qrp-shadcdn/reui/${name}";`)
		.then((reached) => {
			assert.deepEqual(reached.slice().sort(), (PRIMITIVE_PEERS[name] || []).slice().sort(), name);
		})), Promise.resolve());
});
