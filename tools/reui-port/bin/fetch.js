// Installs every free ReUI example (and the primitives they pull in) into the
// React reference app through the shadcn CLI, the same path a ReUI user takes.
// Usage: node bin/fetch.js [--refresh] [name...]
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import registry from "../src/registry/index.js";

const BATCH_SIZE = 25;
// reui.io throttles bursts: pause between CLI calls and back off on failure.
const PAUSE_MS = 2000;
const RETRIES = 3;
const BACKOFF_MS = 20000;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
// REUI_REFERENCE installs into another reference app (e.g. a different ReUI style).
const REFERENCE = process.env.REUI_REFERENCE || join(ROOT, "reference");
const FAILURES = join(ROOT, "snapshots/fetch-failures.json");

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const only = args.filter((arg) => !arg.startsWith("--"));

const failures = [];

const run = (command, commandArgs, options = {}) => {
	return new Promise((resolve, reject) => {
		const child = spawn(command, commandArgs, { cwd: REFERENCE, stdio: options.quiet ? "ignore" : "inherit" });
		child.on("exit", (code) => {
			if (code === 0) {
				resolve();
			} else {
				reject(new Error(`${command} ${commandArgs.slice(0, 3).join(" ")}… exited ${code}`));
			}
		});
	});
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Retries a promise-returning function with linear backoff.
const withRetry = (fn, retries, delay) => {
	return (...fnArgs) => {
		const attempt = (left, wait) => {
			return fn(...fnArgs).catch((error) => {
				if (left === 0) {
					throw error;
				}
				return sleep(wait).then(() => attempt(left - 1, wait + delay));
			});
		};
		return attempt(retries, delay);
	};
};

const chunk = (list, size) => {
	return Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
};

const add = withRetry((names, options) => {
	return sleep(PAUSE_MS)
		.then(() => run("npx", ["-y", "shadcn@latest", "add", "-y", "-o", ...names.map((name) => `@reui/${name}`)], options));
}, RETRIES, BACKOFF_MS);

// One bad item fails the whole CLI call, so a batch that keeps failing is retried item by item.
const addOneByOne = (names) => {
	return names.reduce((previous, name) => {
		return previous.then(() => add([name], { quiet: true }).catch(() => {
			console.log(`[fetch] failed: ${name}`);
			failures.push(name);
		}));
	}, Promise.resolve());
};

const addBatch = (names, index, total) => {
	console.log(`\n[fetch] batch ${index + 1}/${total} (${names.length} items)`);
	return add(names).catch(() => {
		console.log(`[fetch] batch ${index + 1} failed, retrying one by one`);
		return addOneByOne(names);
	});
};

registry.getExamples({ refresh })
	.then((examples) => {
		const names = only.length
			? only
			: examples.map((item) => item.name);
		const batches = chunk(names, BATCH_SIZE);
		return batches.reduce((previous, batch, index) => {
			return previous.then(() => addBatch(batch, index, batches.length));
		}, Promise.resolve());
	})
	.then(() => writeFile(FAILURES, JSON.stringify(failures, null, "\t") + "\n"))
	.then(() => {
		console.log(`\n[fetch] done, ${failures.length} failed (${FAILURES})`);
	})
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});
