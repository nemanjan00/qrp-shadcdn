import servers from "./src/servers/index.js";
import { chromium } from "playwright";
const name = process.argv[2];
const urls = await servers.startAll();
const b = await chromium.launch();
for (const side of ["reference", "qrp"]) {
	const p = await b.newPage();
	p.on("console", (m) => console.log(side, "console", m.type(), m.text()));
	p.on("pageerror", (e) => console.log(side, "pageerror", e.message));
	const t = Date.now();
	await p.goto(`${urls[side]}/?example=${name}`);
	await p.waitForSelector("body[data-ready]", { timeout: 15000 }).catch((e) => console.log(side, "notready"));
	console.log(side, "ready", Date.now() - t);
	const anims = await p.evaluate(() => document.getAnimations().map((a) => [a.animationName || a.id, a.effect && a.effect.target && a.effect.target.outerHTML.slice(0, 120), a.effect.getTiming().iterations]));
	console.log(side, JSON.stringify(anims));
	const imgs = await p.evaluate(() => Array.from(document.images).map((i) => [i.src, i.complete]));
	console.log(side, JSON.stringify(imgs));
}
await b.close(); await servers.stopAll(); process.exit();
