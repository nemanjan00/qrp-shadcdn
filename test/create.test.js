// `npx @nemanjan00/qrp-shadcdn create <template> [dir]` (cli/create, cli/unzip):
// unpacks a template download into a new app folder.
import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import zip from "../tools/registry/src/zip/index.js";
import unzip from "../cli/unzip/index.js";
import create from "../cli/create/index.js";

const PKG = JSON.stringify({ name: "qrp-template-demo", private: true, scripts: { dev: "vite" } });
const ENTRIES = [
	{ name: "demo/package.json", data: PKG },
	{ name: "demo/index.html", data: "<div id=\"app\"></div>" },
	{ name: "demo/template.json", data: "{}" },
	{ name: "demo/screenshot.png", data: Buffer.from([137, 80, 78, 71]) },
	{ name: "demo/src/main.js", data: "console.log(\"hi\");\n" },
	{ name: "demo/src/blocks/lib/lucide.js", data: "export const x = 1;\n" }
];

const withTemp = (run) => mkdtemp(join(tmpdir(), "qrp-create-")).then((dir) => Promise.resolve()
	.then(() => run(dir))
	.finally(() => rm(dir, { recursive: true, force: true })));

const writeZip = (dir, entries) => writeFile(join(dir, "demo.zip"), zip.create(entries)).then(() => join(dir, "{name}.zip"));

test("unzip reads back what the registry's zip writer packs", () => {
	const files = unzip.read(zip.create(ENTRIES));
	assert.deepEqual(files.map((file) => file.name), ENTRIES.map((entry) => entry.name));
	assert.equal(files[4].data.toString("utf8"), "console.log(\"hi\");\n");
	assert.deepEqual(Array.from(files[3].data), [137, 80, 78, 71]);
});

test("unzip reads stored entries and rejects non-zips", () => {
	const name = Buffer.from("a.txt");
	const data = Buffer.from("stored");
	const crc = zlib.crc32(data);
	const local = Buffer.alloc(30);
	local.writeUInt32LE(0x04034b50, 0);
	local.writeUInt32LE(crc, 14);
	local.writeUInt32LE(data.length, 18);
	local.writeUInt32LE(data.length, 22);
	local.writeUInt16LE(name.length, 26);
	const central = Buffer.alloc(46);
	central.writeUInt32LE(0x02014b50, 0);
	central.writeUInt32LE(crc, 16);
	central.writeUInt32LE(data.length, 20);
	central.writeUInt32LE(data.length, 24);
	central.writeUInt16LE(name.length, 28);
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0);
	end.writeUInt16LE(1, 8);
	end.writeUInt16LE(1, 10);
	end.writeUInt32LE(46 + name.length, 12);
	end.writeUInt32LE(30 + name.length + data.length, 16);
	const files = unzip.read(Buffer.concat([local, name, data, central, name, end]));
	assert.equal(files[0].data.toString("utf8"), "stored");
	assert.throws(() => unzip.read(Buffer.from("not a zip at all, just some text here")), /not a zip/);
});

test("create unpacks into a new folder, names the package after it, drops catalog files", () => withTemp((dir) => writeZip(dir, ENTRIES)
	.then((templates) => create.create("template-demo", { cwd: dir, dir: "My App", templates }))
	.then((result) => {
		assert.equal(result.name, "demo");
		assert.equal(result.dir, "My App");
		assert.ok(!existsSync(join(dir, "My App/template.json")));
		assert.ok(!existsSync(join(dir, "My App/screenshot.png")));
		assert.ok(existsSync(join(dir, "My App/src/blocks/lib/lucide.js")));
		assert.ok(result.files.includes(".gitignore"));
		return readFile(join(dir, "My App/package.json"), "utf8");
	})
	.then((body) => {
		const pkg = JSON.parse(body);
		assert.equal(pkg.name, "my-app");
		assert.equal(Object.keys(pkg)[0], "name");
		assert.equal(pkg.scripts.dev, "vite");
	})));

test("create into the current folder needs it empty (a .git is fine) unless --overwrite", () => withTemp((dir) => {
	const app = join(dir, "app");
	return mkdir(join(app, ".git"), { recursive: true })
		.then(() => writeZip(dir, ENTRIES))
		.then((templates) => create.create("demo", { cwd: app, templates })
			.then((result) => assert.equal(result.dir, "."))
			.then(() => assert.rejects(create.create("demo", { cwd: app, templates }), /not empty/))
			.then(() => create.create("demo", { cwd: app, templates, overwrite: true })))
		.then(() => readdir(join(app, "src")))
		.then((names) => assert.deepEqual(names.sort(), ["blocks", "main.js"]));
}));

test("create refuses zip entries that would land outside the folder", () => withTemp((dir) => writeZip(dir, [{ name: "demo/../../evil.js", data: "x" }])
	.then((templates) => assert.rejects(create.create("demo", { cwd: dir, dir: "app", templates }), /outside the target/))
	.then(() => assert.ok(!existsSync(join(dir, "../evil.js"))))));

test("template zips are found beside a docs-site registry URL", () => {
	assert.equal(create.sourceOf({ registry: "http://localhost:8080/r/{style}/{name}.json" }), "http://localhost:8080/templates/{name}.zip");
	assert.equal(create.sourceOf({ registry: "https://example.com/custom/{name}.json" }), create.DEFAULT_TEMPLATES);
	assert.equal(create.nameOf("@qrp/template-ai-chat"), "ai-chat");
});
