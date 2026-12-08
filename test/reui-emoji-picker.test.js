import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import {
	EmojiPicker, EmojiPickerPanel, EmojiPickerTrigger, EmojiPickerContent,
	normalizeEmojibaseData, searchEmojis, getEmojiValue, isEmojiValue, findEmoji, mergeEmojiPickerI18n
} from "../reui/index.js";

const TONES = ["🏻", "🏼", "🏽", "🏾", "🏿"];

const RAW = [
	{ hexcode: "1F680", emoji: "🚀", label: "rocket", tags: ["space"], group: 5, order: 3, version: 0.6 },
	{ hexcode: "1F600", emoji: "😀", label: "grinning face", tags: ["face", "grin"], group: 0, order: 1, version: 1 },
	{
		hexcode: "1F44D", emoji: "👍", label: "thumbs up", tags: ["hand", "yes"], group: 1, order: 2, version: 0.6,
		skins: TONES.map((tone, at) => ({ tone: at + 1, emoji: `👍${tone}`, version: 1 }))
	},
	{ hexcode: "1F3FB", emoji: "🏻", label: "light skin tone", group: 2, order: 4, version: 1 },
	{ hexcode: "bogus", label: "no emoji", group: 0, order: 5 }
];

const DATA = normalizeEmojibaseData(RAW, {
	shortcodes: [{ "1F44D": ["+1", "thumbsup"] }, { "1F44D": "thumbsup", "1F680": "rocket" }],
	messages: { groups: [{ key: "smileys-emotion", message: "smileys & emotion" }] }
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const mount = (node) => {
	const host = document.createElement("div");

	document.body.append(host);
	host.append(node);

	return host;
};

const cells = (root) => Array.from(root.querySelectorAll("[data-slot=emoji-picker-emoji]"));
const cellText = (root) => cells(root).map((cell) => cell.textContent);
const search = (root) => root.querySelector("[data-slot=emoji-picker-search] input");

const typeInto = (input, text) => {
	input.value = text;
	input.dispatchEvent(new Event("input", { bubbles: true }));
};

test("normalizeEmojibaseData sorts, drops unreadable and component entries, merges shortcodes", () => {
	assert.deepEqual(DATA.emojis.map((emoji) => emoji.id), ["1F600", "1F44D", "1F680"]);
	assert.deepEqual(DATA.emojis[1].shortcodes, ["+1", "thumbsup"]);
	assert.deepEqual(DATA.emojis[1].skins, TONES.map((tone) => `👍${tone}`));
	assert.equal(DATA.emojis[1].skinVersion, 1);
	assert.equal(DATA.categories.smileys, "Smileys & emotion");
	assert.throws(() => normalizeEmojibaseData({}), /Unexpected emoji data/);
});

test("value helpers apply skin tones and ignore VS16", () => {
	const thumbs = DATA.emojis[1];

	assert.equal(getEmojiValue(thumbs), "👍");
	assert.equal(getEmojiValue(thumbs, 3), "👍🏽");
	assert.equal(getEmojiValue(DATA.emojis[0], 3), "😀", "an emoji without skins keeps its form");
	assert.ok(isEmojiValue(thumbs, "👍🏿"));
	assert.ok(isEmojiValue(thumbs, "👍️"));
	assert.ok(findEmoji(DATA.emojis, "👍🏻") === thumbs);
	assert.equal(findEmoji(DATA.emojis, null), undefined);

	const custom = { id: "parrot", emoji: "", label: "party parrot", tags: [], shortcodes: ["partyparrot"], category: "custom", version: 0, src: "/p.gif" };

	assert.equal(getEmojiValue(custom, 2), ":partyparrot:");
});

test("searchEmojis matches names, tags and shortcodes, every term required", () => {
	assert.deepEqual(searchEmojis(DATA.emojis, ":thumbsup:").map((emoji) => emoji.id), ["1F44D"]);
	assert.deepEqual(searchEmojis(DATA.emojis, "face grin").map((emoji) => emoji.id), ["1F600"]);
	assert.deepEqual(searchEmojis(DATA.emojis, "face rocket"), []);
	assert.deepEqual(searchEmojis(DATA.emojis, "   "), []);
	assert.deepEqual(searchEmojis(DATA.emojis, "👍🏾").map((emoji) => emoji.id), ["1F44D"]);
	assert.equal(searchEmojis(DATA.emojis, "e", { limit: 1 }).length, 1);
});

test("mergeEmojiPickerI18n overrides one label and keeps the rest", () => {
	const merged = mergeEmojiPickerI18n({ labels: { search: "Suchen" } });

	assert.equal(merged.labels.search, "Suchen");
	assert.equal(typeof merged.labels.trigger, "string");
	assert.equal(typeof merged.functions.formatSelected, "function");
});

test("an inline panel lists every category and writes a pick to a [state, key] tuple", async () => {
	const s = state({ value: null });
	const picks = [];
	const host = mount(EmojiPicker({
		data: DATA, value: [s, "value"], emojiVersion: 15, recentStorageKey: null, skinToneStorageKey: null,
		onEmojiSelect: (selection) => picks.push(selection.value)
	}, EmojiPickerPanel()));

	await settle();
	assert.deepEqual(cellText(host), ["😀", "👍", "🚀"]);
	assert.equal(host.querySelectorAll("[data-slot=emoji-picker-section]").length, 3);

	cells(host)[2].click();
	await settle();
	assert.equal(s.value, "🚀");
	assert.deepEqual(picks, ["🚀"]);
	host.remove();
});

test("typing in the search narrows the grid and clearing restores it", async () => {
	const host = mount(EmojiPicker({ data: DATA, emojiVersion: 15, recentStorageKey: null, skinToneStorageKey: null }, EmojiPickerPanel()));

	await settle();
	typeInto(search(host), "thumbs");
	await settle();
	assert.deepEqual(cellText(host), ["👍"]);

	typeInto(search(host), "zzqx");
	await settle();
	assert.deepEqual(cellText(host), []);

	typeInto(search(host), "");
	await settle();
	assert.deepEqual(cellText(host), ["😀", "👍", "🚀"]);
	host.remove();
});

test("a controlled skin tone tones the grid and the picked value", async () => {
	const s = state({ value: null, tone: 4 });
	const host = mount(EmojiPicker({
		data: DATA, value: [s, "value"], skinTone: [s, "tone"], emojiVersion: 15, recentStorageKey: null
	}, EmojiPickerPanel()));

	await settle();
	assert.ok(cellText(host).includes("👍🏾"));
	cells(host).find((cell) => cell.textContent === "👍🏾").click();
	await settle();
	assert.equal(s.value, "👍🏾");
	host.remove();
});

test("multiple mode toggles values in and out", async () => {
	const seen = [];
	const host = mount(EmojiPicker({
		data: DATA, multiple: true, defaultValue: [], emojiVersion: 15, recentStorageKey: null, skinToneStorageKey: null,
		onValueChange: (value) => seen.push(value)
	}, EmojiPickerPanel()));

	await settle();
	cells(host)[0].click();
	await settle();
	cells(host)[2].click();
	await settle();
	cells(host)[0].click();
	await settle();
	assert.deepEqual(seen, [["😀"], ["😀", "🚀"], ["🚀"]]);
	host.remove();
});

test("a plain multiple value seeds the state instead of reading as a [state, key] pair", async () => {
	const seen = [];
	const host = mount(EmojiPicker({
		data: DATA, multiple: true, value: ["😀", "🚀"], emojiVersion: 15, recentStorageKey: null, skinToneStorageKey: null,
		onValueChange: (value) => seen.push(value)
	}, EmojiPickerPanel()));

	await settle();
	cells(host)[0].click();
	await settle();
	assert.deepEqual(seen, [["🚀"]]);
	host.remove();
});

test("a trigger opens the popup content and a pick closes it", async () => {
	const s = state({ value: null, open: false });
	const host = mount(EmojiPicker({
		data: DATA, value: [s, "value"], open: [s, "open"], emojiVersion: 15, recentStorageKey: null, skinToneStorageKey: null
	}, EmojiPickerTrigger(), EmojiPickerContent()));
	const trigger = host.querySelector("[data-slot=emoji-picker-trigger]");

	assert.ok(trigger !== null);
	trigger.click();
	await settle();
	assert.equal(s.open, true);

	const grid = cells(document.body);

	assert.ok(grid.length === 3, "the content portals the grid");
	grid[1].click();
	await settle();
	assert.equal(s.value, "👍");
	assert.equal(s.open, false);
	host.remove();
});

test("arrow keys from the search move the active cell and Enter picks it", async () => {
	const s = state({ value: null });
	const host = mount(EmojiPicker({ data: DATA, value: [s, "value"], emojiVersion: 15, recentStorageKey: null, skinToneStorageKey: null }, EmojiPickerPanel()));
	const press = (key) => search(host).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

	await settle();
	search(host).focus();
	press("ArrowDown");
	await settle();
	press("ArrowRight");
	await settle();
	press("Enter");
	await settle();
	assert.equal(s.value, "👍");
	host.remove();
});
