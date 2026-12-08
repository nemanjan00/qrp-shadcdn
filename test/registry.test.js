// The shadcn registry build (tools/registry, bin/build-registry.js) and the
// fallback installer (cli/registry, `npx @nemanjan00/qrp-shadcdn add`).
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { mkdtemp, readFile, writeFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import looks from "../tools/registry/src/looks/index.js";
import catalog from "../tools/registry/src/catalog/index.js";
import resolve from "../tools/registry/src/resolve/index.js";
import emit from "../tools/registry/src/emit/index.js";
import styles from "../tools/styles/index.js";
import registry from "../cli/registry/index.js";
import pins from "../tools/registry/src/pins/index.js";
import sources from "../tools/registry/src/sources/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFile(join(ROOT, path), "utf8");

test("style names: new-york (and new-york-v4) and both names of each look", () => {
	assert.deepEqual(emit.stylesOf("new-york"), ["new-york", "new-york-v4"]);
	assert.deepEqual(emit.stylesOf("nova"), ["radix-nova", "base-nova"]);
	assert.equal(looks.lookOf("base-nova"), "nova");
	assert.equal(looks.lookOf("radix-nova"), "nova");
	assert.equal(looks.lookOf("new-york-v4"), "new-york");
	assert.equal(looks.lookOf("radix-nope"), null);
});

test("an ejected part() written as [...].join(\" \") gets the look's classes", () => read("components/input.js").then((code) => {
	const out = looks.inline(code, { look: "nova", kind: "ui" });
	assert.ok(out.code.includes(JSON.stringify(styles.classesFor("nova", "input"))));
	assert.ok(out.swapped.includes("ui:input"));
}));

test("class strings in consts and menuParts keys are rewritten per slot", () => read("components/dropdown-menu.js").then((code) => {
	const out = looks.inline(code, { look: "nova", kind: "ui" });
	["dropdown-menu-item", "dropdown-menu-content", "dropdown-menu-sub-trigger"].forEach((slot) => {
		assert.ok(out.code.includes(JSON.stringify(styles.classesFor("nova", slot))), slot);
	});
}));

test("new-york is returned as is; a usage file imports the look's module", () => {
	const code = "import { el } from \"@nemanjan00/qrp\";\nexport default () => el(\"div\");\n";
	assert.equal(looks.inline(code, { look: "new-york", kind: "usage" }).code, code);
	assert.ok(looks.inline(code, { look: "sera", kind: "usage" }).code.startsWith("import \"@nemanjan00/qrp-shadcdn/styles/sera.js\";\n"));
});

test("items: examples import the npm package, list only the peers their reui entries use, depend on the setup", () => catalog.load(ROOT)
	.then((items) => {
		const names = new Set(items.map((item) => item.name));
		["qrp-setup", "qrp-utils", "button", "date-selector", "reui-badge", "c-badge-1", "pricing-01", "template-settings"].forEach((name) => assert.ok(names.has(name), name));
		const wanted = ["qrp-setup", "qrp-utils", "c-badge-1", "c-accordion-1", "date-selector", "button"];
		return resolve.items(ROOT, items.filter((item) => wanted.includes(item.name)));
	})
	.then((items) => {
		const byName = Object.fromEntries(items.map((item) => [item.name, item]));
		const badge = byName["c-badge-1"];
		assert.ok(!badge.files[0].content.includes("@generated"));
		assert.ok(badge.files[0].content.includes("from \"@nemanjan00/qrp-shadcdn/reui/badge\""));
		// Badge's own entry reaches no optional peer (the aggregate /reui would link them all).
		["@nemanjan00/qrp", "@nemanjan00/qrp-shadcdn"].forEach((name) => assert.ok(badge.dependencies.includes(name), name));
		["date-fns", "@date-fns/tz", "@tanstack/table-core", "@tanstack/virtual-core", "libphonenumber-js", "shiki"].forEach((name) => assert.ok(!badge.dependencies.includes(name), name));
		assert.ok(!byName["c-accordion-1"].dependencies.includes("date-fns"));
		assert.ok(badge.registryDependencies.includes("qrp-setup"));
		// An ejected ReUI primitive imports the ejected stock parts and helpers.
		const selector = byName["date-selector"];
		assert.ok(selector.registryDependencies.includes("button") && selector.registryDependencies.includes("qrp-utils"));
		assert.ok(selector.files[0].content.includes("from \"../ui/button.js\""));
		assert.ok(selector.dependencies.includes("date-fns"));
		const setup = emit.itemFor(byName["qrp-setup"], "sera", "radix-sera").json;
		assert.ok(setup.css["@import \"@nemanjan00/qrp-shadcdn/styles/sera.css\""]);
		assert.ok(setup.dependencies.includes("@fontsource-variable/playfair-display"));
		// The setup scans nothing of the package; an item that imports it scans what it uses.
		assert.ok(!Object.keys(setup.css).some((rule) => rule.startsWith("@source")));
		assert.equal(emit.itemFor(byName.button, "sera", "radix-sera").json.css, undefined);
		const badgeCss = Object.keys(emit.itemFor(badge, "sera", "radix-sera").json.css);
		assert.equal(badgeCss[0], "@source not \"../node_modules/@nemanjan00/qrp-shadcdn\"");
		["reui/badge.js", "utils/index.js", "styles/data/sera.js"].forEach((file) => assert.ok(badgeCss.includes(`@source "../node_modules/@nemanjan00/qrp-shadcdn/${file}"`), file));
		assert.ok(!badgeCss.some((rule) => rule.includes("components/")), "Badge (ReUI) reaches no stock component");
		assert.ok(!Object.keys(emit.itemFor(badge, "new-york", "new-york").json.css).some((rule) => rule.includes("styles/data/")), "new-york has no look data");
	}));

test("sources: an import of the package scans the modules it reaches, not the package", () => {
	const files = sources.filesOf(ROOT, "import { Button, el } from \"@nemanjan00/qrp-shadcdn\";\nimport { Rating } from \"@nemanjan00/qrp-shadcdn/reui/rating\";\nimport \"@nemanjan00/qrp-shadcdn/styles/nova.js\";\n");
	["components/button.js", "utils/index.js", "utils/merge.js", "reui/rating.js", "styles/data/nova.js"].forEach((file) => assert.ok(files.includes(file), file));
	assert.ok(!files.includes("components/card.js") && !files.includes("styles/data/base.js") && !files.includes("index.js"));
	assert.deepEqual(sources.filesOf(ROOT, "import { el } from \"@nemanjan00/qrp\";\n"), []);
	assert.equal(sources.cssOf([]), undefined);
	assert.deepEqual(Object.keys(sources.cssOf(["utils/index.js", "components/button.js"])), [sources.NOT_PACKAGE, sources.lineOf("components/button.js"), sources.lineOf("utils/index.js")]);
});

/** Serves `files` (path → JSON) on a free port. */
const serve = (files) => new Promise((done) => {
	const server = http.createServer((request, response) => {
		const body = files[request.url];
		response.writeHead(body ? 200 : 404, { "content-type": "application/json" });
		response.end(body ? JSON.stringify(body) : "{}");
	});
	server.listen(0, "127.0.0.1", () => done(server));
});

test("fallback installer: follows dependencies, writes targets under src/, adds stylesheet lines", () => {
	const files = {
		"/r/radix-nova/qrp-setup.json": { name: "qrp-setup", type: "registry:item", dependencies: ["@nemanjan00/qrp"], files: [], css: { "@import \"tw-animate-css\"": {} } },
		"/r/radix-nova/c-one.json": { name: "c-one", type: "registry:block", registryDependencies: ["@qrp/qrp-setup"], files: [], css: { "@source not \"pkg\"": {}, "@source \"pkg/a.js\"": {} } },
		"/r/radix-nova/c-two.json": { name: "c-two", type: "registry:block", registryDependencies: ["@qrp/qrp-setup"], files: [], css: { "@source not \"pkg\"": {}, "@source \"pkg/b.js\"": {} } },
		"/r/radix-nova/qrp-utils.json": { name: "qrp-utils", type: "registry:lib", files: [{ path: "lib/x.js", type: "registry:lib", target: "lib/qrp-shadcdn/utils/index.js", content: "export const x = 1;\n" }] },
		"/r/radix-nova/button.json": { name: "button", type: "registry:ui", dependencies: [], registryDependencies: ["@qrp/qrp-utils", "@qrp/qrp-setup"], files: [{ path: "b.js", type: "registry:ui", target: "components/ui/button.js", content: "export const Button = 1;\n" }] }
	};
	return Promise.all([serve(files), mkdtemp(join(tmpdir(), "qrp-registry-"))]).then(([server, cwd]) => {
		const url = `http://127.0.0.1:${server.address().port}/r/{style}/{name}.json`;
		return mkdir(join(cwd, "src"))
			.then(() => writeFile(join(cwd, "src/style.css"), "@import \"tailwindcss\";\n\nbody {}\n"))
			.then(() => writeFile(join(cwd, "package.json"), JSON.stringify({ dependencies: { "@nemanjan00/qrp": "^0.15.1" } })))
			.then(() => registry.configOf({ cwd, style: "radix-nova", registry: url, install: false }))
			.then((options) => registry.add(["@qrp/button"], options))
			.then((result) => {
				assert.deepEqual(result.items.slice().sort(), ["button", "qrp-setup", "qrp-utils"]);
				assert.deepEqual(result.packages, []);
				return Promise.all([read2(cwd, "src/components/ui/button.js"), read2(cwd, "src/lib/qrp-shadcdn/utils/index.js"), read2(cwd, "src/style.css")]);
			})
			.then(([button, utils, css]) => {
				assert.equal(button, "export const Button = 1;\n");
				assert.equal(utils, "export const x = 1;\n");
				assert.equal(css, "@import \"tailwindcss\";\n@import \"tw-animate-css\";\n\nbody {}\n");
				return registry.configOf({ cwd, style: "radix-nova", registry: url, install: false });
			})
			// An item's files go after the `@source not` an earlier add wrote, never before it.
			.then((options) => registry.add(["@qrp/c-one"], options).then(() => registry.add(["@qrp/c-two"], options)))
			.then(() => read2(cwd, "src/style.css"))
			.then((css) => {
				assert.equal(css, "@import \"tailwindcss\";\n@import \"tw-animate-css\";\n@source not \"pkg\";\n@source \"pkg/a.js\";\n@source \"pkg/b.js\";\n\nbody {}\n");
			})
			.finally(() => {
				server.close();
				return rm(cwd, { recursive: true, force: true });
			});
	});
});

const read2 = (cwd, path) => readFile(join(cwd, path), "utf8");

test("fallback installer: item names and URLs", () => {
	const options = { registry: "https://x.test/r/{style}/{name}.json", style: "base-lyra" };
	assert.equal(registry.urlOf("@qrp/c-badge-1", options), "https://x.test/r/base-lyra/c-badge-1.json");
	assert.equal(registry.urlOf("button", options), "https://x.test/r/base-lyra/button.json");
	assert.equal(registry.urlOf("https://y.test/a.json", options), "https://y.test/a.json");
});

test("pins: items and template package.json ask for this release and its qrp peer range", () => read("package.json").then((body) => {
	const pkg = JSON.parse(body);
	const ranges = pins.rangesOf(pkg);
	assert.equal(ranges["@nemanjan00/qrp-shadcdn"], `^${pkg.version}`);
	assert.equal(ranges["@nemanjan00/qrp"], pkg.peerDependencies["@nemanjan00/qrp"]);

	const item = pins.item({
		name: "qrp-setup",
		dependencies: ["@nemanjan00/qrp", "date-fns"],
		perLook: { nova: { css: {}, dependencies: ["@nemanjan00/qrp-shadcdn", "tw-animate-css"] } }
	}, { "@nemanjan00/qrp": "^9.1.0", "@nemanjan00/qrp-shadcdn": "^2.0.0" });
	assert.deepEqual(item.dependencies, ["@nemanjan00/qrp@^9.1.0", "date-fns"]);
	assert.deepEqual(item.perLook.nova.dependencies, ["@nemanjan00/qrp-shadcdn@^2.0.0", "tw-animate-css"]);

	const text = pins.packageJson(JSON.stringify({ name: "t", dependencies: { "@nemanjan00/qrp": "^0.1.0", "@nemanjan00/qrp-shadcdn": "^0.1.0", lucide: "^1.0.0" } }, null, "\t"), { "@nemanjan00/qrp": "^9.1.0", "@nemanjan00/qrp-shadcdn": "^2.0.0" });
	assert.ok(text.includes("\t\t\"@nemanjan00/qrp\": \"^9.1.0\""));
	assert.deepEqual(JSON.parse(text).dependencies, { "@nemanjan00/qrp": "^9.1.0", "@nemanjan00/qrp-shadcdn": "^2.0.0", lucide: "^1.0.0" });
}));
