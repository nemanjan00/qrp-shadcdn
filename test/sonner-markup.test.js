import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mount, el } from "@nemanjan00/qrp";

import { createToasts } from "@nemanjan00/qrp/toasts";
import { emitter } from "@nemanjan00/qrp/events";
import { toastLayer, toastApi } from "../utils/toaster.js";
import { Toaster } from "../index.js";

const EXIT_MS = 5;

const tick = (ms = 5) => new Promise((resolve) => setTimeout(resolve, ms));

/** A Toaster on a private bus, so these tests don't share the default stack. */
const setup = (props = {}) => {
	const host = document.createElement("div");

	document.body.append(host);

	const layer = toastLayer(createToasts({ timeout: 0, exitMs: EXIT_MS, bus: emitter() }));
	const toast = toastApi(layer);
	const mounted = mount(host, () => Toaster(Object.assign({ toaster: layer }, props)));
	const list = () => [...host.querySelectorAll("[data-sonner-toast]")];
	const done = () => {
		mounted.dispose();
		host.remove();
	};

	return { host, toast, list, done };
};

test("Sonner markup: the region is the live region; toasts carry no role of their own", () => {
	const { host, toast, list, done } = setup();

	toast("Plain");

	const region = host.querySelector("section");

	assert.equal(region.getAttribute("tabindex"), "-1");
	assert.equal(region.getAttribute("aria-live"), "polite");
	assert.equal(list()[0].hasAttribute("role"), false);
	assert.equal(list()[0].hasAttribute("aria-live"), false);
	assert.equal(list()[0].getAttribute("data-styled"), "true");
	done();
});

test("Sonner markup: icons follow sonner (none for a plain toast, lucide per type, a fading loader for promises)", async () => {
	const { toast, list, done } = setup({ closeButton: true });

	toast("Plain");
	assert.equal(list()[0].querySelector("[data-icon]"), null, "a plain toast has no icon slot");

	toast.success("Saved");
	assert.ok(list()[0].querySelector("[data-icon] > svg.lucide-circle-check"), "newest toast first, with shadcn's success icon");

	toast.loading("Working");

	const loading = list()[0];
	const loader = loading.querySelector("[data-icon] > .sonner-loader");

	assert.ok(loader);
	assert.equal(loader.getAttribute("data-visible"), "true");
	assert.equal(loading.querySelector("[data-close-button]"), null, "no close button while loading");

	let settle;
	const pending = new Promise((resolve) => { settle = resolve; });

	toast.promise(pending, { loading: "Deploying", success: "Deployed" });

	const promised = list()[0];

	assert.equal(promised.getAttribute("data-promise"), "true");
	settle();
	await tick();

	const slot = promised.querySelector("[data-icon]");

	assert.equal(slot.querySelector(".sonner-loader").getAttribute("data-visible"), "false", "the spinner stays, hidden");
	assert.ok(slot.querySelector(":scope > svg.lucide-circle-check"));
	assert.ok(promised.querySelector("[data-close-button]"));
	assert.equal(promised.querySelector("[data-close-button] svg").classList.contains("lucide"), false, "sonner's own close glyph");
	done();
});

test("Sonner markup: a custom toast is unstyled, its node where the title goes", () => {
	const { toast, list, done } = setup();

	toast.custom(() => el("div", { class: "card" }, "Custom"));

	const item = list()[0];

	assert.equal(item.getAttribute("data-styled"), "false");
	assert.ok(item.querySelector(":scope > [data-content] > [data-title] > .card"));
	done();
});

test("Sonner markup: stacks open newest corner first after the Toaster's own", () => {
	const { host, toast, done } = setup();

	toast("A", { position: "top-left" });
	toast("B", { position: "top-center" });

	const corners = [...host.querySelectorAll("[data-sonner-toaster]")].map((stack) => `${stack.dataset.yPosition}-${stack.dataset.xPosition}`);

	assert.deepEqual(corners, ["bottom-right", "top-center", "top-left"]);
	done();
});

test("Sonner markup: dismissing the last toast hands focus back to where it came from", async () => {
	const { toast, list, done } = setup();
	const outside = document.createElement("button");

	document.body.append(outside);
	outside.focus();

	toast.custom((id) => el("button", { onclick: () => toast.dismiss(id) }, "Close"));

	const inner = list()[0].querySelector("button");

	inner.focus();
	// happy-dom's focus() leaves relatedTarget unset; a browser names the
	// element focus came from.
	inner.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: outside }));
	inner.click();
	await tick(EXIT_MS + 20);

	assert.equal(list().length, 0);
	assert.ok(document.activeElement === outside, "focus returned to the trigger");
	outside.remove();
	done();
});
