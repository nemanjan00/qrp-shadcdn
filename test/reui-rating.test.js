import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Rating } from "../reui/index.js";

const stars = (node) => Array.from(node.querySelectorAll("[data-slot=rating] > div > div"));
const fill = (star) => star.querySelector(".absolute").style.width;

test("Rating draws maxRating stars with a partial fill for decimals", () => {
	const node = Rating({ rating: 3.5, maxRating: 4 });

	assert.equal(stars(node).length, 4);
	assert.deepEqual(stars(node).map(fill), ["100%", "100%", "100%", "50%"]);
	assert.equal(node.querySelector("[data-slot=rating-value]"), null);
});

test("Rating shows the value with one decimal and follows a thunk", () => {
	const s = state({ score: 2 });
	const node = Rating({ rating: () => s.score, showValue: true, size: "lg" });

	assert.equal(node.querySelector("[data-slot=rating-value]").textContent, "2.0");
	s.score = 4.25;
	assert.equal(node.querySelector("[data-slot=rating-value]").textContent, "4.3");
	assert.ok(node.className.includes("gap-3"));
});

test("an editable Rating writes clicks to a [state, key] tuple and previews on hover", () => {
	const s = state({ score: 1 });
	const seen = [];
	const node = Rating({ rating: [s, "score"], editable: true, onRatingChange: (value) => seen.push(value) });

	stars(node)[3].dispatchEvent(new Event("mouseenter"));
	assert.equal(fill(stars(node)[3]), "100%", "hover previews 4 stars");
	stars(node)[3].dispatchEvent(new Event("mouseleave"));
	assert.equal(fill(stars(node)[3]), "0%");

	stars(node)[2].click();
	assert.equal(s.score, 3);
	assert.deepEqual(seen, [3]);
});

test("a read-only Rating ignores clicks", () => {
	const seen = [];
	const node = Rating({ rating: 2, onRatingChange: (value) => seen.push(value) });

	stars(node)[4].click();
	assert.deepEqual(seen, []);
});
