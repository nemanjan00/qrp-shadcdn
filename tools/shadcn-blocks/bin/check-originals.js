// Renders every original block (repo-root blocks/*.js) in the qrp host at a
// phone and a desktop width, light and dark, and fails on any console error,
// page error, or horizontal page overflow. Screenshots land in
// snapshots/originals/<name>/<width>-<theme>.png.
// Usage: node bin/check-originals.js [--json] [name...]
import { readdir, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createRequire } from "node:module";
import { wrapper } from "queue-promised";
import servers from "../src/servers/index.js";
import store from "../src/store/index.js";

const require = createRequire(join(store.paths.ROOT, "../reui-port/package.json"));
const { chromium } = require("playwright");

const BLOCKS = join(store.paths.ROOT, "../../blocks");
const OUT = join(store.paths.SNAPSHOTS, "originals");
const VIEWPORTS = [
	{ label: "mobile", width: 390, height: 844 },
	{ label: "desktop", width: 1280, height: 900 }
];
const THEMES = ["light", "dark"];
const CONCURRENCY = 4;
const READY_TIMEOUT = 15000;
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");
// How far the page scrolls sideways, and the deepest element sticking out
// past the viewport (tag.class), to say what to fix.
const OVERFLOW_PROBE = () => {
	const overflow = document.documentElement.scrollWidth - window.innerWidth;
	const outside = Array.from(document.body.querySelectorAll("*"))
		.filter((node) => node.getBoundingClientRect().right > window.innerWidth + 1 && !node.closest("[data-slot=sidebar-container]"))
		.filter((node, _, all) => !all.some((other) => other !== node && node.contains(other)));
	const culprit = outside[0] ? `${outside[0].tagName.toLowerCase()}.${String(outside[0].getAttribute("class") || "").split(" ").slice(0, 4).join(".")}` : "none";
	return { overflow, culprit };
};

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const only = args.filter((arg) => !arg.startsWith("--"));

const listBlocks = () => readdir(BLOCKS).then((files) => files
	.filter((file) => file.endsWith(".js"))
	.map((file) => file.replace(/\.js$/, ""))
	.sort());

const checkOne = (browser, baseUrl, name, viewport, theme) => {
	const errors = [];
	return browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, colorScheme: theme, reducedMotion: "reduce" })
		.then((page) => {
			page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
			page.on("console", (message) => {
				if (message.type() === "error") {
					errors.push(`console: ${message.text()}`);
				}
			});
			return page.clock.setFixedTime(FIXED_TIME)
				.then(() => page.goto(`${baseUrl}/?block=${encodeURIComponent(name)}&theme=${theme}`))
				.then(() => page.waitForSelector("body[data-ready]", { timeout: READY_TIMEOUT }))
				.then(() => page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => null))
				.then(() => page.evaluate(OVERFLOW_PROBE))
				.then(({ overflow, culprit }) => {
					if (overflow > 1) {
						errors.push(`layout: page scrolls sideways by ${overflow}px (widest: ${culprit})`);
					}
					return mkdir(join(OUT, name), { recursive: true });
				})
				.then(() => page.screenshot({ path: join(OUT, name, `${viewport.label}-${theme}.png`), fullPage: true }))
				.catch((error) => {
					errors.push(`harness: ${error.message.split("\n")[0]}`);
				})
				.then(() => page.close())
				.then(() => ({ name, viewport: viewport.label, theme, errors }));
		});
};

Promise.all([servers.start("qrp"), chromium.launch(), only.length ? Promise.resolve(only) : listBlocks()])
	.then(([baseUrl, browser, names]) => {
		const limited = wrapper((name, viewport, theme) => checkOne(browser, baseUrl, name, viewport, theme), CONCURRENCY);
		const runs = names.flatMap((name) => VIEWPORTS.flatMap((viewport) => THEMES.map((theme) => limited(name, viewport, theme))));
		return Promise.all(runs).then((results) => browser.close().then(() => results));
	})
	.then((results) => {
		const failed = results.filter((result) => result.errors.length);
		const summary = { total: results.length, failed: failed.length, results: failed };
		return writeFile(join(store.paths.SNAPSHOTS, "originals-report.json"), JSON.stringify(summary, null, "\t"))
			.then(() => {
				if (asJson) {
					console.log(JSON.stringify(summary, null, "\t"));
				} else {
					failed.forEach((result) => {
						console.log(`FAIL ${result.name} ${result.viewport} ${result.theme}`);
						result.errors.forEach((error) => console.log(`  ${error}`));
					});
					console.log(`${results.length - failed.length}/${results.length} renders clean`);
				}
				process.exitCode = failed.length ? 1 : 0;
			});
	})
	.catch((error) => {
		console.error(error);
		process.exitCode = 2;
	})
	.then(() => servers.stopAll())
	.then(() => process.exit());
