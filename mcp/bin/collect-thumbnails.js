#!/usr/bin/env node
// Copies the checkout's screenshots into thumbnails/<name>.png, the folder
// get_thumbnail reads first: the reui-port harness captures of every c-*
// example, the shadcn-blocks captures of every block, and the templates'
// screenshots. The captures exist after a `npm run compare` in
// tools/reui-port and tools/shadcn-blocks. Development only: not shipped
// (the folder is gitignored and left out of the npm package).
//
//   node bin/collect-thumbnails.js [--out <dir>]
import { existsSync } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import data from "../src/data/index.js";
import catalogModule from "../src/catalog/index.js";
import thumbnails from "../src/thumbnails/index.js";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const OUT = outIndex === -1 ? join(data.PACKAGE_ROOT, "thumbnails") : resolve(args[outIndex + 1]);

data.load()
	.then((snapshot) => {
		const catalog = catalogModule.create(snapshot);
		const records = catalog.records.filter((record) => ["example", "block", "template"].includes(record.kind));
		return mkdir(OUT, { recursive: true }).then(() => Promise.all(records.map((record) => {
			const found = thumbnails.checkoutPaths(data.REPO_ROOT, record).find((path) => existsSync(path));
			return found ? copyFile(found, join(OUT, `${record.name}.png`)).then(() => true) : Promise.resolve(false);
		}))).then((copied) => {
			const count = copied.filter(Boolean).length;
			console.log(`thumbnails: ${count} of ${records.length} items → ${OUT}`);
			const missing = records.filter((record, index) => !copied[index]).map((record) => record.name);
			if(missing.length) {
				console.log(`  no capture for ${missing.length}: ${missing.slice(0, 12).join(", ")}${missing.length > 12 ? ", …" : ""}`);
			}
		});
	})
	.catch((error) => {
		console.error(error.stack || error.message);
		process.exitCode = 1;
	});
