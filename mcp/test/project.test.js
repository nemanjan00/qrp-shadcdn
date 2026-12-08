import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import helpers from "./helpers/index.js";
import project from "../src/project/index.js";

const write = (root, files) => Promise.all(Object.entries(files).map(([path, body]) => mkdir(dirname(join(root, path)), { recursive: true })
	.then(() => writeFile(join(root, path), typeof body === "string" ? body : JSON.stringify(body)))));

const APP = {
	"package.json": { name: "app", dependencies: { "@nemanjan00/qrp": "^0.15.1", "@nemanjan00/qrp-shadcdn": "^0.5.0" }, devDependencies: { tailwindcss: "^4.3.3", "@tailwindcss/vite": "^4.3.3" } },
	"node_modules/@nemanjan00/qrp/package.json": { name: "@nemanjan00/qrp", version: "0.15.1" },
	"node_modules/@nemanjan00/qrp-shadcdn/package.json": { name: "@nemanjan00/qrp-shadcdn", version: "0.5.0" },
	"src/main.js": "import \"@nemanjan00/qrp-shadcdn/styles/nova.js\";\nimport { Button } from \"@nemanjan00/qrp-shadcdn\";\n"
};

test("a set-up app reports no issues", () => helpers.tempDir().then((temp) => write(temp.dir, Object.assign({}, APP, {
	"components.json": { style: "base-nova", tsx: false, tailwind: { css: "src/style.css" }, registries: { "@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json" } },
	"jsconfig.json": { compilerOptions: { paths: { "@/*": ["./src/*"] } } },
	"src/style.css": "@import \"tailwindcss\";\n@import \"tw-animate-css\";\n@import \"@nemanjan00/qrp-shadcdn/theme.css\";\n@import \"@nemanjan00/qrp-shadcdn/styles/nova.css\";\n@source \"../node_modules/@nemanjan00/qrp-shadcdn\";\n"
})).then(() => project.context({ cwd: temp.dir })).then((context) => {
	assert.deepEqual(context.issues, []);
	assert.equal(context.versions["@nemanjan00/qrp"].installed, "0.15.1");
	assert.equal(context.componentsJson.look, "nova");
	assert.deepEqual(context.looks.imported, ["nova"]);
	assert.equal(context.css.sources[0].resolves, true);
	assert.equal(context.suggestedComponentsJson, null);
}).finally(temp.cleanup)));

test("missing @source, look CSS, tw-animate, jsconfig and a second qrp copy are reported with fixes", () => helpers.tempDir().then((temp) => write(temp.dir, Object.assign({}, APP, {
	"node_modules/@nemanjan00/qrp-shadcdn/node_modules/@nemanjan00/qrp/package.json": { name: "@nemanjan00/qrp", version: "0.14.0" },
	"components.json": { style: "radix-lyra", tailwind: { css: "src/app.css" } },
	"src/app.css": "@import \"tailwindcss\";\n@import \"@nemanjan00/qrp-shadcdn/theme.css\";\n",
	"index.html": "<script type=\"module\" src=\"https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/dist/qrp-shadcdn.js/+esm\"></script>"
})).then(() => project.context({ cwd: temp.dir })).then((context) => {
	const byCode = Object.fromEntries(context.issues.map((issue) => [issue.code, issue]));
	["two-qrp-copies", "cdn-and-npm", "missing-source", "css-no-tw-animate", "look-css-missing", "several-looks", "no-qrp-registry", "tsx-not-false", "no-jsconfig-paths"].forEach((code) => assert.ok(byCode[code], code));
	assert.equal(byCode["missing-source"].fix, "@source \"../node_modules/@nemanjan00/qrp-shadcdn\";");
	assert.equal(context.qrpCopies.length, 2);
	assert.equal(context.componentsJson.look, "lyra");
}).finally(temp.cleanup)));

test("ejected components need no @source; registry items' per-file lines count as one", () => helpers.tempDir().then((temp) => write(temp.dir, Object.assign({}, APP, {
	"components.json": { style: "new-york", tsx: false, tailwind: { css: "src/style.css" }, registries: { "@qrp": "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json" } },
	"jsconfig.json": { compilerOptions: { paths: { "@/*": ["./src/*"] } } },
	"src/main.js": "import { Button } from \"./components/ui/button.js\";\n",
	"src/components/ui/button.js": "import { el } from \"@nemanjan00/qrp\";\n",
	"src/style.css": "@import \"tailwindcss\";\n@import \"tw-animate-css\";\n@import \"@nemanjan00/qrp-shadcdn/theme.css\";\n"
})).then(() => project.context({ cwd: temp.dir })).then((context) => {
	assert.deepEqual(context.issues, []);
	return write(temp.dir, {
		"node_modules/@nemanjan00/qrp-shadcdn/components/card.js": "",
		"src/components/examples/c-card-3.js": "import { Card } from \"@nemanjan00/qrp-shadcdn\";\n",
		"src/style.css": "@import \"tailwindcss\";\n@import \"tw-animate-css\";\n@import \"@nemanjan00/qrp-shadcdn/theme.css\";\n@source not \"../node_modules/@nemanjan00/qrp-shadcdn\";\n@source \"../node_modules/@nemanjan00/qrp-shadcdn/components/card.js\";\n"
	}).then(() => project.context({ cwd: temp.dir }));
}).then((context) => {
	assert.deepEqual(context.issues, []);
	assert.equal(context.css.sources.length, 1);
	return write(temp.dir, { "src/style.css": "@import \"tailwindcss\";\n@import \"tw-animate-css\";\n@import \"@nemanjan00/qrp-shadcdn/theme.css\";\n" }).then(() => project.context({ cwd: temp.dir }));
}).then((context) => {
	assert.ok(context.issues.some((issue) => issue.code === "missing-source"), "a package import without an @source is reported");
}).finally(temp.cleanup)));

test("no components.json: a suggested one comes back", () => helpers.tempDir().then((temp) => write(temp.dir, { "package.json": { name: "bare" } })
	.then(() => project.context({ cwd: temp.dir }))
	.then((context) => {
		assert.equal(context.componentsJson, null);
		assert.equal(context.suggestedComponentsJson.registries["@qrp"], "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json");
		assert.ok(context.issues.some((issue) => issue.code === "no-qrp-shadcdn"));
	}).finally(temp.cleanup)));
