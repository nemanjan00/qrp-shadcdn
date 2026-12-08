// The full-page templates in templates/<name>/ (Vite + qrp projects built
// from blocks/).
//
//   node bin/templates.js check [name...]   vite build each, render the build at
//                                          phone and desktop widths, light and
//                                          dark; fail on console errors or a
//                                          page that scrolls sideways; write
//                                          templates/<name>/screenshot.png
//   node bin/templates.js pack [--out dir] [name...]
//                                          a standalone copy of each template
//                                          (its blocks vendored into
//                                          src/blocks/) zipped to
//                                          <dir>/<name>.zip (default
//                                          templates/.dist)
//
// Run `npm install` in templates/ first (one npm workspace for all of them).
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import store from "../src/store/index.js";
import templates from "../src/templates/index.js";
import pins from "../../registry/src/pins/index.js";

const { REPO, TEMPLATES, BLOCKS } = templates.paths;
const DEFAULT_OUT = join(TEMPLATES, ".dist");
const VIEWPORTS = [{ label: "mobile", width: 390, height: 844 }, { label: "desktop", width: 1280, height: 900 }];
const THEMES = ["light", "dark"];
const SCREENSHOT = { viewport: "desktop", theme: "light", file: "screenshot.png" };
const SETTLE_MS = 600;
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
// Copied into a packed template: everything but installs and builds.
const SKIP = new Set(["node_modules", "dist", ".dist"]);

const requireFrom = (dir) => createRequire(join(dir, "package.json"));
const { chromium } = requireFrom(join(store.paths.ROOT, "../reui-port"))("playwright");

const args = process.argv.slice(2);
const command = args[0];
const outIndex = args.indexOf("--out");
const out = outIndex === -1 ? DEFAULT_OUT : resolve(args[outIndex + 1]);
const only = args.slice(1).filter((arg, index, all) => !arg.startsWith("--") && all[index - 1] !== "--out");

const listTemplates = () => templates.list()
	.then((names) => (only.length ? names.filter((name) => only.includes(name)) : names));

const loadVite = () => import(pathToFileURL(requireFrom(TEMPLATES).resolve("vite")).href);

const renderOne = (browser, baseUrl, name, viewport, theme) => {
	const errors = [];
	return browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, colorScheme: theme, reducedMotion: "reduce" })
		.then((page) => {
			page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
			page.on("console", (message) => {
				if (message.type() === "error") {
					errors.push(`console: ${message.text()}`);
				}
			});
			// Templates follow the `.dark` class like every shadcn app.
			// The init script runs before <html> exists: add it once it does.
			return page.addInitScript((dark) => {
				const apply = () => document.documentElement.classList.add("dark");
				if (dark && document.documentElement) {
					apply();
				} else if (dark) {
					new MutationObserver((_, observer) => {
						if (document.documentElement) {
							observer.disconnect();
							apply();
						}
					}).observe(document, { childList: true });
				}
			}, theme === "dark")
				.then(() => page.clock.setFixedTime(FIXED_TIME))
				.then(() => page.goto(baseUrl, { waitUntil: "networkidle" }))
				.then(() => page.waitForTimeout(SETTLE_MS))
				.then(() => page.evaluate(OVERFLOW_PROBE).then((probe) => page.evaluate(() => !document.getElementById("app").children.length).then((empty) => ({ ...probe, empty }))))
				.then((result) => {
					if (result.overflow > 1) {
						errors.push(`layout: page scrolls sideways by ${result.overflow}px (widest: ${result.culprit})`);
					}
					if (result.empty) {
						errors.push("render: #app is empty");
					}
					const isShot = viewport.label === SCREENSHOT.viewport && theme === SCREENSHOT.theme;
					return isShot ? page.screenshot({ path: join(TEMPLATES, name, SCREENSHOT.file) }) : null;
				})
				.catch((error) => {
					errors.push(`harness: ${error.message.split("\n")[0]}`);
				})
				.then(() => page.close())
				.then(() => ({ name, viewport: viewport.label, theme, errors }));
		});
};

const checkOne = (vite, browser, name) => {
	const root = join(TEMPLATES, name);
	return vite.build({ root, logLevel: "error" })
		.then(() => vite.preview({ root, logLevel: "error", preview: { port: 0 } }))
		.then((server) => {
			const baseUrl = server.resolvedUrls.local[0];
			const runs = VIEWPORTS.flatMap((viewport) => THEMES.map((theme) => () => renderOne(browser, baseUrl, name, viewport, theme)));
			return runs.reduce((previous, run) => previous.then((results) => run().then((result) => results.concat([result]))), Promise.resolve([]))
				.then((results) => server.close().then(() => results));
		})
		.catch((error) => [{ name, viewport: "build", theme: "-", errors: [`build: ${error.message.split("\n")[0]}`] }]);
};

const check = () => Promise.all([loadVite(), chromium.launch(), listTemplates()])
	.then(([vite, browser, names]) => names.reduce((previous, name) => previous.then((all) => checkOne(vite, browser, name).then((results) => all.concat(results))), Promise.resolve([]))
		.then((results) => browser.close().then(() => results)))
	.then((results) => {
		const failed = results.filter((result) => result.errors.length);
		failed.forEach((result) => {
			console.log(`FAIL ${result.name} ${result.viewport} ${result.theme}`);
			result.errors.forEach((error) => console.log(`  ${error}`));
		});
		console.log(`${results.length - failed.length}/${results.length} template renders clean`);
		process.exitCode = failed.length ? 1 : 0;
	});

const run = (cmd, cmdArgs, cwd) => new Promise((done, fail) => {
	spawn(cmd, cmdArgs, { cwd, stdio: "inherit" }).on("exit", (code) => (code === 0 ? done() : fail(new Error(`${cmd} exited ${code}`))));
});

const packOne = (name) => {
	const staging = join(out, name);
	return rm(staging, { recursive: true, force: true })
		.then(() => cp(join(TEMPLATES, name), staging, { recursive: true, filter: (source) => !SKIP.has(source.split("/").pop()) }))
		.then(() => templates.blocksOf(name))
		.then((blocks) => mkdir(join(staging, "src/blocks/lib"), { recursive: true })
			.then(() => Promise.all(blocks.map((block) => cp(join(BLOCKS, `${block}.js`), join(staging, "src/blocks", `${block}.js`)))))
			.then(() => cp(join(BLOCKS, "lib/lucide.js"), join(staging, "src/blocks/lib/lucide.js")))
			.then(() => writeFile(join(staging, "src/blocks/README.md"), `Blocks from qrp-shadcdn (MIT), vendored by tools/shadcn-blocks/bin/templates.js: ${blocks.join(", ")}.\n`)))
		// The download depends on this release and its qrp range (as the site's zips).
		.then(() => Promise.all([readFile(join(REPO, "package.json"), "utf8"), readFile(join(staging, "package.json"), "utf8")]))
		.then(([repo, own]) => writeFile(join(staging, "package.json"), pins.packageJson(own, pins.rangesOf(JSON.parse(repo)))))
		.then(() => rm(join(out, `${name}.zip`), { force: true }))
		.then(() => run("zip", ["-qr", `${name}.zip`, name], out))
		.then(() => rm(staging, { recursive: true, force: true }))
		.then(() => console.log(`[templates] ${join(out, `${name}.zip`)}`));
};

const pack = () => mkdir(out, { recursive: true })
	.then(listTemplates)
	.then((names) => names.reduce((previous, name) => previous.then(() => packOne(name)), Promise.resolve()));

const commands = { check, pack };

(commands[command] ? commands[command]() : Promise.reject(new Error("usage: node bin/templates.js check|pack [--out dir] [name...]")))
	.catch((error) => {
		console.error(error.message);
		process.exitCode = 2;
	})
	.then(() => process.exit());

