// scratch debug script (calendar/carousel agent); deleted after use
import servers from "./src/servers/index.js";
import { chromium } from "playwright";
const [name, side = "qrp", stepsJson = "[]", probeJs = "document.querySelector('#example-root').innerText.slice(0,300)"] = process.argv.slice(2);
const steps = JSON.parse(stepsJson);
const urls = { [side]: await servers.start(side) };
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
page.on("console", (m) => console.log("console:", m.text()));
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.clock.setFixedTime(new Date("2026-01-15T10:00:00Z"));
await page.goto(`${urls[side]}/?example=${name}`);
await page.waitForSelector("body[data-ready]");
await page.waitForTimeout(800);
const probe = () => page.evaluate(probeJs);
console.log(JSON.stringify(await probe()));
for (const step of steps) {
	const t = step.selector ? page.locator(step.selector).first() : null;
	if (step.do === "click") await t.click();
	if (step.do === "press") await (t ? t.press(step.key) : page.keyboard.press(step.key));
	if (step.do === "hover") await t.hover();
	if (step.do === "focus") await t.focus();
	if (step.do === "type") await t.pressSequentially(step.text);
	await page.waitForTimeout(step.after || 600);
	console.log(JSON.stringify(step), JSON.stringify(await probe()));
}
await b.close(); await servers.stopAll(); process.exit(0);
