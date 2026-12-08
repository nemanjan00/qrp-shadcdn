import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import helpers from "./helpers/index.js";
import registryModule from "../src/registry/index.js";

test("canonical styles: base-* reads radix-*, new-york-v4 reads new-york", () => {
	assert.equal(registryModule.canonicalStyle("base-nova"), "radix-nova");
	assert.equal(registryModule.canonicalStyle("new-york-v4"), "new-york");
});

test("the snapshot answers its own style without fetching", () => helpers.context().then((built) => {
	const registry = registryModule.create({ data: built.data, fetch: () => Promise.reject(new Error("no network in this test")) });
	return registry.read("c-badge-1", "new-york-v4").then((read) => {
		assert.equal(read.source, "snapshot");
		assert.ok(read.item.files[0].content.includes("Badge"));
	});
}));

test("--registry folder: other styles come from it; a failure falls back to the snapshot with a note", () => Promise.all([helpers.context(), helpers.tempDir()]).then(([built, temp]) => {
	const item = { name: "c-badge-1", files: [{ path: "x", target: "components/examples/c-badge-1.js", content: "// lyra copy" }] };
	return mkdir(join(temp.dir, "base-lyra"), { recursive: true })
		.then(() => writeFile(join(temp.dir, "base-lyra", "c-badge-1.json"), JSON.stringify(item)))
		.then(() => {
			const registry = registryModule.create({ data: built.data, registry: temp.dir });
			return Promise.all([registry.read("c-badge-1", "base-lyra"), registry.read("c-badge-1", "base-mira")]);
		})
		.then(([lyra, mira]) => {
			assert.equal(lyra.item.files[0].content, "// lyra copy");
			assert.equal(lyra.source, temp.dir);
			assert.equal(mira.source, "snapshot");
			assert.match(mira.note, /showing the new-york files/);
		})
		.finally(temp.cleanup);
}));

test("a registry URL is fetched as {base}/{style}/{name}.json; offline never fetches", () => helpers.context().then((built) => {
	const urls = [];
	const fake = (url) => {
		urls.push(url);
		return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ name: "c-badge-1", files: [{ target: "a.js", content: "// remote" }] }) });
	};
	const remote = registryModule.create({ data: built.data, registry: "http://127.0.0.1:9/r/", fetch: fake });
	const offline = registryModule.create({ data: built.data, offline: true, fetch: fake });
	return Promise.all([remote.read("c-badge-1", "radix-maia"), offline.read("c-badge-1", "radix-maia")]).then(([read, local]) => {
		assert.deepEqual(urls, ["http://127.0.0.1:9/r/radix-maia/c-badge-1.json"]);
		assert.equal(read.item.files[0].content, "// remote");
		assert.equal(local.source, "snapshot");
		assert.match(local.note, /offline/);
	});
}));
