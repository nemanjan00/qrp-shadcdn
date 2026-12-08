// scratch debug script (message-scroller agent); deleted after use
import servers from "./src/servers/index.js";
import { chromium } from "playwright";
const [name, side = "qrp", ...rest] = process.argv.slice(2);
const steps = rest.length ? JSON.parse(rest[0]) : [];
const urls = { [side]: await servers.start(side) };
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
page.on("console", (m) => console.log("console:", m.text()));
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.clock.setFixedTime(new Date("2026-01-15T10:00:00Z"));
await page.goto(`${urls[side]}/?example=${name}`);
await page.waitForSelector("body[data-ready]");
await page.waitForTimeout(800);
const probe = () => page.evaluate(() => {
	const v = document.querySelector("[data-slot=message-scroller-viewport]");
	const b = document.querySelector("[data-slot=message-scroller-button]");
	const sp = document.querySelector("[data-message-scroller-spacer]");
	return { top: v.scrollTop, sh: v.scrollHeight, ch: v.clientHeight, scrollable: v.getAttribute("data-scrollable"), pending: v.hasAttribute("data-pending-scroll"), active: b && b.getAttribute("data-active"), spacer: sp && [sp.hidden, sp.style.height, sp.style.marginTop], focus: document.activeElement && (document.activeElement.getAttribute("data-slot") || document.activeElement.tagName), text: document.querySelector("#example-root").innerText.slice(0, 0) };
});
console.log(JSON.stringify(await probe()));
for (const step of steps) {
	const t = step.selector ? page.locator(step.selector).first() : null;
	if (step.do === "click") await t.click();
	if (step.do === "press") await (t ? t.press(step.key) : page.keyboard.press(step.key));
	if (step.do === "focus") await t.focus();
	if (step.do === "type") await t.pressSequentially(step.text);
	if (step.do === "wait") await page.waitForTimeout(step.ms);
	await page.waitForTimeout(step.after || 300);
	console.log(JSON.stringify(step), JSON.stringify(await probe()));
}
await b.close(); await servers.stopAll(); process.exit(0);
