import { PNG } from "pngjs";

// picsum.photos serves a different photo for every request to the same
// `?random=N` URL (and per run for a plain size URL), so the reference and the
// port showed different pictures and the screenshot diff failed on the <img>
// alone (c-aspect-ratio-*, c-popover-8, c-hover-card-5, carousels…). Both
// sides' requests to it are answered locally instead: one deterministic image
// per URL, its size taken from the path like picsum's own, so layout
// (object-fit, crops, intrinsic size) still compares.
export const PICSUM_PATTERN = /^https?:\/\/(?:[a-z0-9-]+\.)?picsum\.photos\//;
const DEFAULT_SIZE = { width: 600, height: 400 };
// picsum caps sizes too; this keeps a typo from allocating gigabytes.
const MAX_SIDE = 2400;

const hash = (text) => Array.from(text).reduce((value, char) => (Math.imul(value, 31) + char.charCodeAt(0)) | 0, 7) >>> 0;

/**
 * Width and height from a picsum path: /W/H, /W (square), /id/N/W/H, /seed/S/W/H.
 * @param {URL} url
 * @returns {{width: number, height: number}}
 */
const sizeOf = (url) => {
	const numbers = url.pathname.split("/").filter(Boolean)
		.filter((part, index, parts) => !["id", "seed"].includes(parts[index - 1]))
		.filter((part) => /^\d+$/.test(part))
		.map(Number);
	if (!numbers.length) {
		return DEFAULT_SIZE;
	}
	const clamp = (value) => Math.max(1, Math.min(MAX_SIDE, value));
	return { width: clamp(numbers[0]), height: clamp(numbers.length > 1 ? numbers[1] : numbers[0]) };
};

// A two-color diagonal gradient plus a darker top-left quadrant, so a crop or
// a flipped object-position shows up as a pixel difference.
const render = (url) => {
	const size = sizeOf(url);
	const seed = hash(url.href);
	const grayscale = url.searchParams.has("grayscale");
	const from = [seed & 0xff, (seed >>> 8) & 0xff, (seed >>> 16) & 0xff];
	const to = from.map((channel) => 255 - channel);
	const png = new PNG({ width: size.width, height: size.height });
	const span = size.width + size.height;
	Array.from({ length: size.height }).forEach((_, y) => {
		Array.from({ length: size.width }).forEach((__, x) => {
			const mix = (x + y) / span;
			const shade = x < size.width / 2 && y < size.height / 2 ? 0.6 : 1;
			const rgb = from.map((channel, index) => Math.round((channel + (to[index] - channel) * mix) * shade));
			const gray = Math.round(rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114);
			const offset = (y * size.width + x) * 4;
			const pixel = grayscale ? [gray, gray, gray] : rgb;
			png.data[offset] = pixel[0];
			png.data[offset + 1] = pixel[1];
			png.data[offset + 2] = pixel[2];
			png.data[offset + 3] = 255;
		});
	});
	return PNG.sync.write(png);
};

const remoteImages = {
	_cache: new Map(),

	/** The stand-in PNG for a picsum URL (cached: the same URL, the same bytes). */
	imageFor: (href) => {
		if (!remoteImages._cache.has(href)) {
			remoteImages._cache.set(href, render(new URL(href)));
		}
		return remoteImages._cache.get(href);
	},

	/**
	 * Answers every picsum request on a Playwright page with its stand-in.
	 * @param {import("playwright").Page} page
	 */
	stub: (page) => {
		return page.route(PICSUM_PATTERN, (route) => route.fulfill({
			status: 200,
			contentType: "image/png",
			headers: { "access-control-allow-origin": "*", "cache-control": "no-store" },
			body: remoteImages.imageFor(route.request().url())
		}));
	}
};

export default remoteImages;
