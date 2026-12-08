#!/usr/bin/env node
// Builds data/snapshot.json.gz, the data the MCP server answers from, out of
// the qrp-shadcdn checkout this package lives in: the new-york registry
// (built fresh unless --registry-dir names a built r/new-york folder), the
// .d.ts APIs, and the Agent Skill (whose version it stamps into SKILL.md).
// Run by `npm run snapshot` and by prepack. Development only: not shipped.
//
//   node bin/build-snapshot.js
//   node bin/build-snapshot.js --registry-dir ../site/r/new-york
//   node bin/build-snapshot.js --out /tmp/snapshot.json.gz
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import data from "../src/data/index.js";
import snapshot from "../src/snapshot/index.js";

const ROOT = data.REPO_ROOT;
const SKILL_FILE = join(ROOT, "skills", "qrp-shadcdn", "SKILL.md");
const STAMP = /(skill version `)([0-9a-f]{10})(`)/;

const args = process.argv.slice(2);
const option = (name) => {
	const index = args.indexOf(`--${name}`);
	return index === -1 ? null : args[index + 1];
};

/** A registry folder: the one given, or new-york built into a temporary folder. */
const registryDir = () => {
	if(option("registry-dir")) {
		return Promise.resolve({ dir: resolve(option("registry-dir")), cleanup: () => Promise.resolve() });
	}
	return Promise.all([mkdtemp(join(tmpdir(), "qrp-shadcdn-snapshot-")), import("../../tools/registry/src/build/index.js")])
		.then(([out, build]) => build.default.run({ root: ROOT, out, looks: ["new-york"], log: (line) => console.log(line) })
			.then(() => ({ dir: join(out, "r", "new-york"), cleanup: () => rm(out, { recursive: true, force: true }) })));
};

/** Writes the skill's version into SKILL.md's stamp line when it changed. */
const stamp = (built) => readFile(SKILL_FILE, "utf8").then((body) => {
	const match = STAMP.exec(body);
	if(!match || !built.skill.version || match[2] === built.skill.version) {
		return built;
	}
	const next = body.replace(STAMP, `$1${built.skill.version}$3`);
	console.log(`stamped skill version ${built.skill.version} into ${SKILL_FILE}`);
	return writeFile(SKILL_FILE, next).then(() => Object.assign(built, { skill: Object.assign({}, built.skill, { files: Object.assign({}, built.skill.files, { "SKILL.md": next }) }) }));
}, () => built);

const started = Date.now();
registryDir()
	.then((registry) => snapshot.build({ root: ROOT, registryDir: registry.dir })
		.then(stamp)
		.then((built) => {
			const out = option("out") ? resolve(option("out")) : data.SNAPSHOT_FILE;
			return data.writeSnapshot(out, built).then(() => {
				const raw = Buffer.byteLength(JSON.stringify(built));
				const packed = gzipSync(Buffer.from(JSON.stringify(built)), { level: 9 }).length;
				console.log(`snapshot: ${out}`);
				console.log(`  qrp-shadcdn ${built.package.version}, qrp ${built.qrp.version}, ${built.items.length} items, ${built.components.length} components, skill ${built.skill.version}`);
				console.log(`  ${(raw / 1048576).toFixed(1)} MB JSON, ${(packed / 1048576).toFixed(2)} MB gzip, ${((Date.now() - started) / 1000).toFixed(1)} s`);
			});
		})
		.finally(registry.cleanup))
	.catch((error) => {
		console.error(error.stack || error.message);
		process.exitCode = 1;
	});
