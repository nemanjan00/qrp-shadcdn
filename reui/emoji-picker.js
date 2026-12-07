/**
 * reui/emoji-picker.js — EmojiPicker: search, shortcodes, skin tones, a
 * frequently used section, custom emoji, a category bar and a virtualized
 * grid over emojibase data in 28 languages.
 *
 *   EmojiPicker({ value: [s, "emoji"] })                       // trigger + popover
 *   EmojiPicker({ onEmojiSelect: ({ value }) => insert(value) },
 *     EmojiPickerTrigger({ variant: "ghost", size: "icon-sm" }),
 *     EmojiPickerContent({ side: "top", align: "end", returnFocus: input }))
 *   Card(EmojiPicker({ defaultValue: null }, EmojiPickerPanel()))  // inline
 *
 * The parts find their picker through the DOM (a qrp context), so they compose
 * in any order and depth, like the React original. `withEmojiPicker(api =>
 * …)` renders custom UI against the picker's state and actions.
 *
 * Ported from ReUI (https://reui.io/docs/components/emoji-picker, MIT,
 * Copyright (c) 2025 Keenthemes Inc). Emoji data: emojibase-data (MIT).
 */

import { el, state, effect, untracked, scoped, onDispose, onChange, list, when, batch } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, read, uid, applyProps, fragmentOf } from "../utils/index.js";
import { PopoverContent } from "../components/popover.js";
import { popupRoot } from "../utils/popup.js";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel } from "../components/dropdown-menu.js";
import { InputGroupAddon, InputGroupInput } from "../components/input-group.js";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "../components/empty.js";
import { Skeleton } from "../components/skeleton.js";
import { Button } from "../components/button.js";
import {
	ClockIcon, SmileIcon, UserRoundIcon, LeafIcon, CoffeeIcon, CarIcon, VolleyballIcon, LightbulbIcon,
	HeartIcon, FlagIcon, SparklesIcon, SmilePlusIcon, SearchIcon, XIcon, CheckIcon
} from "../icons/index.js";

/* -------------------------------------------------------------------------- */
/*                                    I18n                                    */
/* -------------------------------------------------------------------------- */

export const DEFAULT_EMOJI_PICKER_I18N = {
	labels: {
		trigger: "Add emoji",
		panel: "Emoji picker",
		search: "Search emoji",
		clearSearch: "Clear search",
		list: "Emoji",
		categories: "Emoji categories",
		frequent: "Frequently used",
		recent: "Recently used",
		searchResults: "Search results",
		custom: "Custom",
		smileys: "Smileys & emotion",
		people: "People & body",
		nature: "Animals & nature",
		food: "Food & drink",
		travel: "Travel & places",
		activities: "Activities",
		objects: "Objects",
		symbols: "Symbols",
		flags: "Flags",
		skinTone: "Skin tone",
		skinTones: ["Default", "Light", "Medium-light", "Medium", "Medium-dark", "Dark"],
		empty: "No emoji found",
		emptyHint: "Try another word or a shortcode",
		loading: "Loading emoji",
		error: "Couldn't load emoji",
		retry: "Try again",
		preview: "Pick an emoji"
	},
	functions: {
		formatResultCount: (count) => (count === 1 ? "1 emoji found" : `${count} emoji found`),
		formatSelected: (label) => `${label} selected`,
		formatLabel: (label) => label.charAt(0).toLocaleUpperCase() + label.slice(1)
	}
};

/**
 * Merges per section, so an override can carry one key without restating the rest.
 *
 * @param {object} [overrides] `{ labels?, functions? }`
 * @returns {object} a full i18n config
 */
export const mergeEmojiPickerI18n = (overrides) => {
	if(!overrides || (!overrides.labels && !overrides.functions)) {
		return DEFAULT_EMOJI_PICKER_I18N;
	}

	return {
		labels: Object.assign({}, DEFAULT_EMOJI_PICKER_I18N.labels, overrides.labels),
		functions: Object.assign({}, DEFAULT_EMOJI_PICKER_I18N.functions, overrides.functions)
	};
};

/* -------------------------------------------------------------------------- */
/*                                    Data                                    */
/* -------------------------------------------------------------------------- */

/** The pinned emojibase-data release fetched by default. An exact version caches for good. */
export const EMOJI_PICKER_DATA_URL = "https://cdn.jsdelivr.net/npm/emojibase-data@17.0.0";

export const EMOJI_PICKER_CATEGORIES = ["smileys", "people", "nature", "food", "travel", "activities", "objects", "symbols", "flags"];

/* emojibase group numbers. Group 2 holds the bare tone and hair components. */
const GROUPS = ["smileys", "people", null, "nature", "food", "travel", "activities", "objects", "symbols", "flags"];

const MESSAGE_GROUPS = {
	"smileys-emotion": "smileys",
	"people-body": "people",
	"animals-nature": "nature",
	"food-drink": "food",
	"travel-places": "travel",
	activities: "activities",
	objects: "objects",
	symbols: "symbols",
	flags: "flags"
};

const ENGLISH_ONLY_SHORTCODES = ["github", "iamcal"];

/* The locale lands in a URL path, so only a BCP 47 shape gets through. */
const LOCALE_PATTERN = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;

const asNumber = (value) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

const asStrings = (value) => {
	if(Array.isArray(value)) {
		return value.filter((item) => typeof item === "string");
	}

	return typeof value === "string" ? [value] : [];
};

const shortcodeMap = (maps) => (maps || []).reduce((codes, map) => {
	if(!map || typeof map !== "object") {
		return codes;
	}

	Object.entries(map).forEach(([hexcode, value]) => {
		const known = codes.get(hexcode) || [];
		const added = asStrings(value).filter((code) => !known.includes(code));

		codes.set(hexcode, known.concat(added));
	});

	return codes;
}, new Map());

/* Mixed tones in one sequence (two people, two tones) are left out: a single
   tone choice cannot reach them. */
const skinsOf = (item) => (Array.isArray(item.skins) ? item.skins : []).reduce((acc, skin) => {
	const tone = skin && skin.tone;

	if(typeof tone !== "number" || tone < 1 || tone > 5 || typeof skin.emoji !== "string") {
		return acc;
	}

	acc.skins[tone - 1] = skin.emoji;
	acc.version = Math.max(acc.version, asNumber(skin.version));

	return acc;
}, { skins: [], version: 0 });

/**
 * Turns emojibase's `data.json`, `messages.json` and shortcode files into
 * picker data. Entries it cannot read are dropped rather than trusted.
 *
 * @param {Array} raw emojibase `data.json`
 * @param {object} [options]
 * @param {string} [options.locale] default "en"
 * @param {object} [options.messages] emojibase `messages.json`
 * @param {object[]} [options.shortcodes] shortcode maps (hexcode → code(s))
 * @returns {{ locale: string, emojis: object[], categories: object }}
 */
export const normalizeEmojibaseData = (raw, options = {}) => {
	if(!Array.isArray(raw)) {
		throw new Error("Unexpected emoji data");
	}

	const locale = options.locale || "en";
	const codes = shortcodeMap(options.shortcodes);
	const sorted = raw.flatMap((item) => {
		const category = item && typeof item.group === "number" ? GROUPS[item.group] : undefined;

		if(!category || typeof item.emoji !== "string" || typeof item.hexcode !== "string") {
			return [];
		}

		const tones = skinsOf(item);
		const version = asNumber(item.version);
		const emoji = {
			id: item.hexcode,
			emoji: item.emoji,
			label: typeof item.label === "string" ? item.label : "",
			tags: asStrings(item.tags),
			shortcodes: codes.get(item.hexcode) || [],
			category,
			version
		};

		if(tones.skins.filter(Boolean).length === 5) {
			emoji.skins = tones.skins;

			if(tones.version > version) {
				emoji.skinVersion = tones.version;
			}
		}

		return [{ emoji, order: asNumber(item.order) }];
	});

	sorted.sort((a, b) => a.order - b.order);

	const groups = options.messages && Array.isArray(options.messages.groups) ? options.messages.groups : [];
	const categories = groups.reduce((acc, group) => {
		const key = group && MESSAGE_GROUPS[group.key];

		if(key && typeof group.message === "string" && group.message) {
			acc[key] = group.message.charAt(0).toLocaleUpperCase(locale) + group.message.slice(1);
		}

		return acc;
	}, {});

	return { locale, emojis: sorted.map((entry) => entry.emoji), categories };
};

const dataCache = new Map();
/* Settled loads, read while rendering so a second picker never flashes a
   loading state for data the page already has. */
const dataReady = new Map();

const presetsOf = (shortcodes) => (shortcodes === false ? [] : [shortcodes || "github"].flat());

const dataKey = (options) => [
	options.url || EMOJI_PICKER_DATA_URL,
	options.locale || "en",
	presetsOf(options.shortcodes).join("+")
].join("|");

const fetchEmojiPickerData = (options) => {
	const locale = options.locale || "en";

	if(!LOCALE_PATTERN.test(locale)) {
		return Promise.reject(new Error(`Invalid emoji locale: ${locale}`));
	}

	const base = (options.url || EMOJI_PICKER_DATA_URL).replace(/\/+$/, "");
	const json = (path) => fetch(`${base}/${path}`).then((response) => {
		if(!response.ok) {
			throw new Error(`${response.status} for ${path}`);
		}

		return response.json();
	});
	/* Only the emoji themselves are required; names and codes degrade. */
	const optional = (path) => json(path).catch(() => undefined);

	return Promise.all([
		json(`${locale}/data.json`),
		optional(`${locale}/messages.json`),
		...presetsOf(options.shortcodes).map((preset) => optional(`${ENGLISH_ONLY_SHORTCODES.includes(preset) ? "en" : locale}/shortcodes/${preset}.json`))
	]).then(([raw, messages, ...shortcodes]) => normalizeEmojibaseData(raw, { locale, messages, shortcodes }));
};

/**
 * Fetches and normalizes emojibase data once per URL, locale and shortcode
 * set; every picker on the page shares the request. A failed load is
 * forgotten, so the next call retries.
 *
 * @param {object} [options] `{ locale, url, shortcodes }`
 * @returns {Promise<object>} picker data
 */
export const loadEmojiPickerData = (options = {}) => {
	const key = dataKey(options);

	if(!dataCache.has(key)) {
		dataCache.set(key, fetchEmojiPickerData(options).then((data) => {
			dataReady.set(key, data);

			return data;
		}, (error) => {
			dataCache.delete(key);
			throw error;
		}));
	}

	return dataCache.get(key);
};

const optionOf = (options, name) => read(read(options)[name]);

/**
 * Loads emoji data for a custom surface: a shortcode autocomplete, a reaction
 * bar. Options may be values or thunks. The result reads reactively.
 *
 * @param {object|Function} [options]
 * @param {object} [options.data] data already in hand; skips the fetch
 * @param {boolean} [options.enabled] holds the fetch until true (default true)
 * @param {string} [options.locale] emojibase locale (default "en")
 * @param {string} [options.url] base URL of a self-hosted emojibase-data copy
 * @param {string|string[]|false} [options.shortcodes] shortcode presets
 * @returns {{ data: object|null, status: string, error: *, retry: Function }}
 */
export const useEmojiPickerData = (options = {}) => {
	const s = state({ result: null, attempt: 0 });
	const locale = () => optionOf(options, "locale") || "en";
	const key = () => dataKey({ locale: locale(), url: optionOf(options, "url"), shortcodes: optionOf(options, "shortcodes") });
	const enabled = () => optionOf(options, "enabled") !== false;

	effect(() => {
		const provided = optionOf(options, "data");
		const current = key();
		const shortcodes = optionOf(options, "shortcodes");
		const url = optionOf(options, "url");
		const lang = locale();

		void s.attempt;

		if(provided || !enabled() || dataReady.has(current)) {
			return;
		}

		untracked(() => loadEmojiPickerData({ locale: lang, url, shortcodes }).then(
			(data) => {
				s.result = Object.freeze({ key: current, data });
			},
			(error) => {
				s.result = Object.freeze({ key: current, error });
			}
		));
	});

	const current = () => (s.result && s.result.key === key() ? s.result : null);

	return {
		get data() {
			const result = current();

			return optionOf(options, "data") || (result && result.data) || dataReady.get(key()) || null;
		},
		get status() {
			const result = current();

			if(this.data) {
				return "ready";
			}

			if(result && result.error !== undefined) {
				return "error";
			}

			return enabled() ? "loading" : "idle";
		},
		get error() {
			const result = current();

			return result ? result.error : undefined;
		},
		retry: () => batch(() => {
			s.result = null;
			s.attempt += 1;
		})
	};
};

/* -------------------------------------------------------------------------- */
/*                                   Support                                  */
/* -------------------------------------------------------------------------- */

/* Apple first, then Firefox's bundled Twemoji (it has flags on Windows, where
   Segoe UI Emoji does not), then Windows and Android. */
const EMOJI_FONT = "\"Apple Color Emoji\", \"Twemoji Mozilla\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", \"Noto Color Emoji\", sans-serif";

const FULL_SUPPORT = Object.freeze({ version: Infinity, flags: true });
const supportCache = new WeakMap();
const PROBE = 20;

/* Country flags (two regional indicators) and subdivision flags (black flag
   plus tag characters): what Windows draws as letters. */
const isRegionalFlag = (text) => /^(?:[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[\u{E0060}-\u{E007F}]+)$/u.test(text);

/* A color glyph ignores fillStyle, so red and blue draws match pixel for
   pixel; a missing glyph's box takes the color. A ZWJ sequence the font
   cannot join draws as several glyphs, wider than one. */
const drawsAsEmoji = (context, text) => {
	const draw = (color) => {
		context.clearRect(0, 0, PROBE * 2, PROBE * 2);
		context.fillStyle = color;
		context.fillText(text, 0, 0);

		return context.getImageData(0, 0, PROBE * 2, PROBE).data;
	};
	const red = draw("#f00");
	const blue = draw("#00f");
	const alpha = Array.from({ length: red.length / 4 }, (_, pixel) => pixel * 4 + 3)
		.filter((index) => red[index] || blue[index]);
	const differs = alpha.some((index) => red[index - 3] !== blue[index - 3] || red[index - 1] !== blue[index - 1]);

	return alpha.length > 0 && !differs && context.measureText(text).width < PROBE * 1.6;
};

const canvasContext = () => {
	if(typeof document === "undefined") {
		return null;
	}

	const canvas = document.createElement("canvas");

	canvas.setAttribute("width", String(PROBE * 2));
	canvas.setAttribute("height", String(PROBE * 2));

	try {
		return canvas.getContext ? canvas.getContext("2d", { willReadFrequently: true }) : null;
	} catch {
		return null;
	}
};

/**
 * The newest Emoji version this device draws, probed with the first emoji of
 * each version in the data, newest first, plus a flag. A probe that fails
 * even the oldest version is unreliable (blocked or noised canvas), so it
 * reports full support rather than an empty grid.
 */
const detectSupport = (emojis) => {
	if(supportCache.has(emojis)) {
		return supportCache.get(emojis);
	}

	const context = canvasContext();
	let support = FULL_SUPPORT;

	if(context) {
		context.font = `${PROBE}px ${EMOJI_FONT}`;
		context.textBaseline = "top";

		const samples = emojis.reduce((map, emoji) => {
			if(!emoji.src && !isRegionalFlag(emoji.emoji) && !map.has(emoji.version)) {
				map.set(emoji.version, emoji.emoji);
			}

			return map;
		}, new Map());
		const versions = [...samples.keys()].sort((a, b) => b - a);
		const found = versions.find((version) => drawsAsEmoji(context, samples.get(version)));

		if(found !== undefined) {
			support = Object.freeze({
				version: found === versions[0] ? Infinity : found,
				flags: drawsAsEmoji(context, "\u{1F1EA}\u{1F1FA}")
			});
		}
	}

	supportCache.set(emojis, support);

	return support;
};

/* -------------------------------------------------------------------------- */
/*                                   Search                                   */
/* -------------------------------------------------------------------------- */

/* Accents drop, and hiragana reads as katakana, so ねこ finds ネコ. */
const fold = (text) => text
	.normalize("NFKD")
	.replace(/\p{M}/gu, "")
	.toLowerCase()
	.replace(/[ぁ-ゖ]/g, (kana) => String.fromCharCode(kana.charCodeAt(0) + 0x60));

const searchIndexCache = new WeakMap();

const searchIndexOf = (emoji) => {
	if(!searchIndexCache.has(emoji)) {
		const label = fold(emoji.label);

		searchIndexCache.set(emoji, {
			label,
			words: label.split(/[\s:,-]+/).filter(Boolean),
			tags: emoji.tags.map(fold),
			shortcodes: emoji.shortcodes.map(fold)
		});
	}

	return searchIndexCache.get(emoji);
};

/* Best field match for one term: exact beats a prefix beats a substring, and
   a name or shortcode beats a keyword. */
const scoreTerm = (index, term) => {
	const scores = [
		index.label === term ? 100 : 0,
		...index.shortcodes.map((code) => {
			if(code === term) {
				return 100;
			}

			if(code.startsWith(term)) {
				return 80;
			}

			return code.includes(term) ? 30 : 0;
		}),
		index.label.startsWith(term) ? 75 : 0,
		...index.words.map((word) => (word.startsWith(term) ? 70 : 0)),
		...index.tags.map((tag) => {
			if(tag === term) {
				return 60;
			}

			if(tag.startsWith(term)) {
				return 50;
			}

			return tag.includes(term) ? 20 : 0;
		})
	];
	const best = Math.max(...scores);

	if(best === 0 && index.label.includes(term)) {
		return 35;
	}

	return best;
};

/**
 * The value a pick stores: the toned native emoji, or `:shortcode:` for a custom one.
 *
 * @param {object} emoji
 * @param {number} [skinTone] 0 (default) to 5
 * @returns {string}
 */
export const getEmojiValue = (emoji, skinTone = 0) => {
	if(emoji.src) {
		return `:${emoji.shortcodes[0] || emoji.id}:`;
	}

	return (skinTone > 0 && emoji.skins && emoji.skins[skinTone - 1]) || emoji.emoji;
};

/* emojibase writes the fully qualified form (thumbs up with VS16), while
   stored text and older data often carry the bare one, so values compare
   without the selector. */
const bare = (text) => text.replace(/️/g, "");

/**
 * Whether a stored value is this emoji: any tone, with or without VS16.
 *
 * @param {object} emoji
 * @param {string} value
 * @returns {boolean}
 */
export const isEmojiValue = (emoji, value) => {
	const target = bare(value);

	return bare(getEmojiValue(emoji)) === target || Boolean(emoji.skins && emoji.skins.some((skin) => bare(skin) === target));
};

/**
 * Finds the emoji a value came from, any tone, or a custom emoji's `:shortcode:`.
 *
 * @param {object[]} emojis
 * @param {string|null|undefined} value
 * @returns {object|undefined}
 */
export const findEmoji = (emojis, value) => {
	if(!value) {
		return undefined;
	}

	return emojis.find((emoji) => isEmojiValue(emoji, value));
};

/**
 * Ranks emoji against a query. Every word must match the name, a keyword or
 * a shortcode; colons around a shortcode are ignored, so `:thumbsup:` works.
 * Ties keep the input order.
 *
 * @param {object[]} emojis
 * @param {string} query
 * @param {{ limit?: number }} [options]
 * @returns {object[]}
 */
export const searchEmojis = (emojis, query, options = {}) => {
	const terms = fold(query).replace(/:/g, " ").split(/\s+/).filter(Boolean);

	if(terms.length === 0) {
		return [];
	}

	const exact = query.trim();
	const scored = emojis.flatMap((emoji, at) => {
		if(exact && isEmojiValue(emoji, exact)) {
			return [{ emoji, score: 1000, at }];
		}

		const index = searchIndexOf(emoji);
		const scores = terms.map((term) => scoreTerm(index, term));

		if(scores.includes(0)) {
			return [];
		}

		return [{ emoji, score: scores.reduce((sum, score) => sum + score, 0), at }];
	});

	scored.sort((a, b) => b.score - a.score || a.at - b.at);

	const ranked = scored.map((entry) => entry.emoji);

	return options.limit === undefined ? ranked : ranked.slice(0, options.limit);
};

/* -------------------------------------------------------------------------- */
/*                                   Storage                                  */
/* -------------------------------------------------------------------------- */

/* One version counter per storage key, so every picker using a key re-reads
   it after a write, this tab's or another's. Created on first use: importing
   this module has no side effects. */
let storageVersions = null;
let storageListening = false;
/* Writes storage refused (private mode, quota, a blocked origin), kept for
   this page so the picker still remembers within the visit. */
const storageMemory = new Map();

const versions = () => {
	if(!storageVersions) {
		storageVersions = state({});
	}

	return storageVersions;
};

const bumpStored = (key) => {
	const store = versions();

	store[key] = (store[key] || 0) + 1;
};

/* Another tab's write: drop this tab's copy and re-read. */
const listenStorage = () => {
	if(storageListening || typeof window === "undefined" || !window.addEventListener) {
		return;
	}

	storageListening = true;
	window.addEventListener("storage", (event) => {
		if(event.key === null) {
			[...storageMemory.keys()].forEach((key) => {
				storageMemory.delete(key);
			});
			Object.keys(versions()).forEach(bumpStored);

			return;
		}

		storageMemory.delete(event.key);
		bumpStored(event.key);
	});
};

const readStored = (key) => {
	if(!key) {
		return null;
	}

	listenStorage();
	void versions()[key];

	if(storageMemory.has(key)) {
		return storageMemory.get(key);
	}

	try {
		return window.localStorage.getItem(key);
	} catch {
		return null;
	}
};

const writeStored = (key, value) => {
	try {
		window.localStorage.setItem(key, value);
		storageMemory.delete(key);
	} catch {
		storageMemory.set(key, value);
	}

	bumpStored(key);
};

const parseRecent = (raw) => {
	if(!raw) {
		return null;
	}

	try {
		const entries = JSON.parse(raw);

		if(!Array.isArray(entries)) {
			return null;
		}

		return entries.flatMap((entry) => (entry && typeof entry.id === "string"
			? [{ id: entry.id, count: Math.max(1, asNumber(entry.count)) }]
			: []));
	} catch {
		return null;
	}
};

const parseTone = (raw) => {
	const tone = Number(raw);

	return raw !== null && Number.isInteger(tone) && tone >= 0 && tone <= 5 ? tone : null;
};

/* -------------------------------------------------------------------------- */
/*                                   Layout                                   */
/* -------------------------------------------------------------------------- */

/* The panel's padding: the search, the tabs, the section names, the first
   column of glyphs and the preview all start this far in. */
const PADDING = 8;

/* Pixel geometry the virtual grid computes with. Cells and headers are
   fixed-height on purpose: a measured row would cost a layout pass per row. */
const sizeOf = (cell, emoji, header) => Object.freeze({ cell, emoji, header, gutter: PADDING - (cell - emoji) / 2 });

const SIZES = {
	sm: sizeOf(26, 16, 28),
	default: sizeOf(30, 20, 28),
	lg: sizeOf(38, 26, 32)
};

const VISIBLE_ROWS = 7;
const OVERSCAN = 4;
const RECENT_CAP = 48;
/* happy-dom and an unmeasured first frame report 0; this keeps the window sane. */
const FALLBACK_HEIGHT = 320;

const cellKey = (section, id) => `${section}\u0000${id}`;

let layoutSeq = 0;

const buildLayout = (sections, columns, size) => {
	const rows = [];
	const positions = new Map();
	const layoutSections = [];
	const height = sections.reduce((top, section, index) => {
		const firstRow = rows.length;
		const count = Math.ceil(section.emojis.length / columns);

		Array.from({ length: count }, (_, row) => {
			const cells = section.emojis.slice(row * columns, (row + 1) * columns);

			cells.forEach((emoji, col) => positions.set(cellKey(section.id, emoji.id), { row: rows.length, col }));
			rows.push({ section: index, top: top + size.header + row * size.cell, cells });

			return row;
		});

		const sectionHeight = size.header + count * size.cell;

		layoutSections.push({ section, top, height: sectionHeight, firstRow });

		return top + sectionHeight;
	}, 0);

	layoutSeq += 1;

	return { id: layoutSeq, sections: layoutSections, rows, height: height + size.gutter, positions };
};

/* The last item whose top is at or above `offset` (binary search). */
const indexAt = (items, offset) => {
	const search = (low, high, found) => {
		if(low > high) {
			return found;
		}

		const middle = (low + high) >> 1;

		return items[middle].top <= offset ? search(middle + 1, high, middle) : search(low, middle - 1, found);
	};

	return search(0, items.length - 1, 0);
};

/* Recomputes only when one of `deps()` changes identity. Reading it inside a
   reactive binding tracks the deps, so it behaves like a React useMemo. */
const memo = (deps, compute) => {
	let last = null;
	let value;

	return () => {
		const next = deps();

		if(last && next.length === last.length && next.every((item, index) => Object.is(item, last[index]))) {
			return value;
		}

		last = next;
		value = compute(...next);

		return value;
	};
};

/* -------------------------------------------------------------------------- */
/*                                Class strings                               */
/* -------------------------------------------------------------------------- */

/* ReUI renames the slot of the shadcn Button, InputGroup and Tabs parts it
   builds on, so they carry ReUI's (base-vega) shadcn classes verbatim. */
const BUTTON_BASE = "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const BUTTON_VARIANTS = {
	default: "bg-primary text-primary-foreground hover:bg-primary/80",
	outline: "border-border bg-background shadow-xs hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
	secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
	ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
	destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
	link: "text-primary underline-offset-4 hover:underline"
};

const BUTTON_SIZES = {
	default: "h-9 gap-1.5 px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
	xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
	sm: "h-8 gap-1 rounded-[min(var(--radius-md),10px)] px-2.5 in-data-[slot=button-group]:rounded-md has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5",
	lg: "h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
	icon: "size-9",
	"icon-xs": "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
	"icon-sm": "size-8 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-md",
	"icon-lg": "size-10"
};

const buttonClass = (variant, size, extra) => cn(BUTTON_BASE, BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.default, BUTTON_SIZES[size] || BUTTON_SIZES.default, extra);

const INPUT_GROUP_CLASS = "group/input-group relative flex h-9 w-full min-w-0 items-center rounded-md border border-input shadow-xs transition-[color,box-shadow] outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>textarea]:h-auto dark:bg-input/30 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5";

const INPUT_GROUP_BUTTON_ICON_XS = "flex items-center gap-2 text-sm shadow-none size-6 rounded-[calc(var(--radius)-5px)] p-0 has-[>svg]:p-0";

const TABS_CLASS = "group/tabs flex gap-2 data-horizontal:flex-col";
const TABS_LIST_CLASS = "group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-9 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none gap-1 bg-transparent";
const TABS_TRIGGER_CLASS = [
	"relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	"group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
	"data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
	"after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100"
].join(" ");

const EMPTY_CLASS = "flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-lg border-dashed p-12 text-center text-balance";

const DROPDOWN_RADIO_ITEM_CLASS = "relative flex cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-8 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/* The emoji font stack, swappable through `--emoji-picker-font` for a
   self-hosted color font. */
const EMOJI_FONT_FAMILY = "font-[family-name:var(--emoji-picker-font,Apple_Color_Emoji,Twemoji_Mozilla,Segoe_UI_Emoji,Segoe_UI_Symbol,Noto_Color_Emoji,sans-serif)]";
const EMOJI_FONT_CLASS = `${EMOJI_FONT_FAMILY} leading-none`;

/* tailwind-merge lets a font size drop an earlier leading-* (a v4 text size
   sets the line height), so a sized glyph loses `leading-none`. */
const glyphClass = (className) => {
	const sized = /(^|\s)text-(xs|sm|base|lg|[2-9]?xl|\[\d)/.test(className || "");

	return cn(sized ? EMOJI_FONT_FAMILY : EMOJI_FONT_CLASS, className);
};

const PANEL_CLASS = "flex min-h-0 w-[calc(var(--emoji-picker-columns)*var(--emoji-picker-cell)+var(--emoji-picker-gutter)*2)] max-w-full min-w-0 flex-col data-disabled:pointer-events-none data-disabled:opacity-50 data-[columns=auto]:w-full";

const CONTENT_CLASS = "max-h-[min(var(--available-height,100dvh),var(--radix-popover-content-available-height,100dvh))] w-auto gap-0 overflow-hidden p-0";

const CATEGORIES_CLASS = "shrink-0 border-b px-(--emoji-picker-padding) first:pt-(--emoji-picker-padding) last:pb-(--emoji-picker-padding) [[data-slot=emoji-picker-list]~&]:border-t [[data-slot=emoji-picker-list]~&]:border-b-0 [[data-slot=emoji-picker-list]~&]:pt-1";

/* The triggers share the row evenly, so any number of categories fits. */
const TAB_CLASS = "max-w-9 min-w-0 px-0";

/* The shadcn Command group heading, at a fixed height so the virtual grid can
   place rows without measuring. */
const SECTION_HEADER_CLASS = "sticky top-0 z-1 flex h-(--emoji-picker-header) items-center bg-(--emoji-picker-surface) px-(--emoji-picker-padding) pt-1 text-xs text-muted-foreground select-none font-medium";

/* A cell is a ghost icon button: a highlight paints its background only. */
const CELL_CLASS = "mx-auto flex size-(--emoji-picker-cell) cursor-default items-center justify-center text-(length:--emoji-picker-emoji) transition-colors duration-100 select-none data-active:bg-muted aria-disabled:opacity-40 data-selected:bg-primary/10 data-selected:inset-ring-1 data-selected:inset-ring-primary/30 dark:data-selected:bg-primary/20 forced-colors:data-active:outline-2 forced-colors:data-active:outline-solid rounded-md";

/* The keyboard's cell takes the shadcn Button's focus ring, no wider than the gutter. */
const CELL_FOCUS_CLASS = "data-keyboard:z-2 data-keyboard:border data-keyboard:border-ring data-keyboard:ring-[length:min(3px,var(--emoji-picker-gutter))] data-keyboard:ring-ring/50";

/* No scrollbar; a fade at each end that has rows scrolled out of view. */
const LIST_CLASS = "relative h-(--emoji-picker-list-height) min-h-[calc(var(--emoji-picker-header)+var(--emoji-picker-cell)*2)] overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] data-keyboard:[--emoji-picker-fade-size:0px] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_bottom,#000_var(--emoji-picker-header),transparent_var(--emoji-picker-header),#000_calc(var(--emoji-picker-header)+var(--emoji-picker-fade-start,0px)),#000_calc(100%-var(--emoji-picker-fade-end,0px)),transparent)] data-overflow-start:[--emoji-picker-fade-start:var(--emoji-picker-fade-size,calc(var(--emoji-picker-cell)*2/3))] data-overflow-end:[--emoji-picker-fade-end:var(--emoji-picker-fade-size,calc(var(--emoji-picker-cell)*2/3))]";

const ROW_CLASS = "absolute inset-x-(--emoji-picker-gutter) grid grid-cols-[repeat(var(--emoji-picker-columns),minmax(0,1fr))]";

/* -------------------------------------------------------------------------- */
/*                                    Icons                                   */
/* -------------------------------------------------------------------------- */

const CATEGORY_ICONS = {
	recent: ClockIcon,
	smileys: SmileIcon,
	people: UserRoundIcon,
	nature: LeafIcon,
	food: CoffeeIcon,
	travel: CarIcon,
	activities: VolleyballIcon,
	objects: LightbulbIcon,
	symbols: HeartIcon,
	flags: FlagIcon,
	custom: SparklesIcon
};

/* A custom category's icon: a factory, or a node cloned per use. */
const renderIcon = (icon) => {
	if(typeof icon === "function") {
		return icon({ "aria-hidden": "true" });
	}

	if(icon instanceof Node) {
		return icon.cloneNode(true);
	}

	return icon === undefined || icon === null ? null : icon;
};

/* -------------------------------------------------------------------------- */
/*                                 Controller                                 */
/* -------------------------------------------------------------------------- */

const PickerContext = createContext(null);

const toValues = (value) => {
	if(Array.isArray(value)) {
		return value.slice();
	}

	return value ? [value] : [];
};

const isTuple = (source) => Array.isArray(source) && source.length === 2 && typeof source[1] === "string" && source[0] && typeof source[0] === "object";

/* A controlled prop: a thunk, a `[state, "key"]` pair, or a plain value. */
const readControl = (source) => (isTuple(source) ? source[0][source[1]] : read(source));

const writeControl = (source, value) => {
	if(isTuple(source)) {
		source[0][source[1]] = value;
	}
};

const normalizeCustom = (emoji) => ({
	id: emoji.id,
	emoji: "",
	label: emoji.label,
	tags: emoji.tags || [],
	shortcodes: emoji.shortcodes && emoji.shortcodes.length ? emoji.shortcodes : [emoji.id],
	category: emoji.category || "custom",
	version: 0,
	src: emoji.src
});

const isTouch = () => typeof window !== "undefined" && Boolean(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);

/* An explicit label wins, then the data's own language, then English. */
const categoryLabel = (key, labels, overrides, data) => {
	if(!EMOJI_PICKER_CATEGORIES.includes(key)) {
		return undefined;
	}

	const explicit = overrides && overrides.labels ? overrides.labels[key] : undefined;

	if(explicit !== undefined) {
		return explicit;
	}

	const localized = data && data.locale !== "en" ? data.categories[key] : undefined;

	return localized !== undefined ? localized : labels[key];
};

/**
 * Builds the shared state and actions every part reads.
 *
 * @param {object} own the EmojiPicker props
 * @returns {object} the picker controller
 */
const createPicker = (own) => {
	const prop = (name, fallback) => {
		const value = read(own[name]);

		return value === undefined ? fallback : value;
	};
	const multiple = own.multiple === true;
	const id = own.id || uid("emoji-picker");
	const listId = `${id}-list`;
	const size = () => SIZES[prop("size", "default")] || SIZES.default;
	const ui = state({
		uncontrolled: toValues(own.defaultValue),
		open: Boolean(own.defaultOpen),
		query: "",
		active: null,
		focused: false,
		activeSection: null,
		jump: null,
		measuredColumns: null,
		wanted: false,
		announcement: "",
		pinnedRecent: null,
		memoryRecent: own.defaultRecent || [],
		memoryTone: own.defaultSkinTone || 0,
		tabHighlight: null
	});
	const initialValues = toValues(own.defaultValue);
	const picker = { id, listId, ui, own, multiple, content: null, searchNode: null, listNode: null, focusTarget: null, pageRows: VISIBLE_ROWS, goalColumn: null };

	picker.size = size;
	picker.columns = () => prop("columns", 8);
	picker.columnCount = () => {
		const columns = picker.columns();

		return columns === "auto" ? (ui.measuredColumns || 8) : Math.max(1, columns);
	};
	picker.disabled = () => Boolean(prop("disabled", false));
	picker.invalid = () => Boolean(prop("invalid", false));
	picker.label = () => prop("aria-label");
	picker.labelledBy = () => prop("aria-labelledby");
	picker.describedBy = () => prop("aria-describedby");
	picker.locale = () => prop("locale", "en");
	picker.i18nOverrides = () => prop("i18n");
	picker.i18n = memo(() => [picker.i18nOverrides()], mergeEmojiPickerI18n);
	picker.labels = () => picker.i18n().labels;
	picker.functions = () => picker.i18n().functions;

	/* Values. A plain `value` (null included) is controlled, as in React. */
	picker.values = () => (own.value === undefined ? ui.uncontrolled : toValues(readControl(own.value)));
	picker.valueMode = () => own.value !== undefined || own.defaultValue !== undefined || multiple || Boolean(own.name);
	picker.commitValues = (next) => {
		const current = untracked(picker.values);

		if(next.length === current.length && next.every((value, index) => value === current[index])) {
			return;
		}

		if(own.value === undefined) {
			ui.uncontrolled = next;
		} else {
			writeControl(own.value, multiple ? next : (next[0] || null));
		}

		if(own.onValueChange) {
			own.onValueChange(multiple ? next : (next[0] || null));
		}
	};

	/* Open state. */
	picker.isOpen = () => Boolean(own.open === undefined ? ui.open : readControl(own.open));
	picker.setOpen = (next) => {
		if(next && untracked(picker.disabled)) {
			return;
		}

		if(Boolean(next) === untracked(picker.isOpen)) {
			return;
		}

		if(own.open === undefined) {
			ui.open = Boolean(next);
		} else {
			writeControl(own.open, Boolean(next));
		}

		if(own.onOpenChange) {
			own.onOpenChange(Boolean(next));
		}
	};

	/* Query. */
	picker.query = () => (own.query === undefined ? ui.query : (readControl(own.query) || ""));
	picker.setQuery = (next) => batch(() => {
		if(own.query === undefined) {
			ui.query = next;
		} else {
			writeControl(own.query, next);
		}

		if(own.onQueryChange) {
			own.onQueryChange(next);
		}

		ui.active = null;
		ui.announcement = "";
	});

	/* Data. */
	picker.requestData = () => {
		if(!ui.wanted) {
			ui.wanted = true;
		}
	};
	picker.dataState = useEmojiPickerData(() => ({
		data: prop("data"),
		locale: picker.locale(),
		url: prop("dataUrl"),
		shortcodes: prop("shortcodes", "github"),
		enabled: ui.wanted || picker.isOpen()
	}));
	picker.data = () => picker.dataState.data;
	picker.status = () => picker.dataState.status;
	picker.retry = () => picker.dataState.retry();

	const support = memo(() => [picker.data(), prop("emojiVersion", "auto")], (data, setting) => {
		if(setting !== "auto") {
			return { version: setting, flags: true };
		}

		return data ? detectSupport(data.emojis) : FULL_SUPPORT;
	});

	const unicode = memo(() => [picker.data(), support(), own.filter], (data, supported, filter) => {
		if(!data) {
			return [];
		}

		return data.emojis.flatMap((emoji) => {
			if(emoji.version > supported.version || (!supported.flags && isRegionalFlag(emoji.emoji)) || (filter && !filter(emoji))) {
				return [];
			}

			if(emoji.skins && (emoji.skinVersion || 0) > supported.version) {
				return [Object.assign({}, emoji, { skins: undefined, skinVersion: undefined })];
			}

			return [emoji];
		});
	});
	const custom = memo(() => [prop("customEmojis"), own.filter], (customEmojis, filter) => (customEmojis || [])
		.map(normalizeCustom)
		.filter((emoji) => !filter || filter(emoji)));

	picker.emojis = memo(() => [custom(), unicode()], (customList, unicodeList) => customList.concat(unicodeList));

	const byId = memo(() => [picker.emojis()], (all) => new Map(all.map((emoji) => [emoji.id, emoji])));

	/* Every value the data can produce, filtered or not, for display. */
	const byValue = memo(() => [custom(), picker.data()], (customList, data) => customList
		.concat(data ? data.emojis : [])
		.reduce((map, emoji) => {
			map.set(bare(getEmojiValue(emoji)), emoji);
			(emoji.skins || []).forEach((skin) => map.set(bare(skin), emoji));

			return map;
		}, new Map()));

	picker.findByValue = (value) => byValue().get(bare(value));

	/* Recent. */
	const recentStorageKey = () => (own.recentStorageKey === undefined ? "reui-emoji-picker-recent" : own.recentStorageKey);
	const storedRecent = memo(() => [own.recent === undefined ? readStored(recentStorageKey()) : null], parseRecent);

	picker.recentEntries = () => {
		if(own.recent !== undefined) {
			return readControl(own.recent) || [];
		}

		if(recentStorageKey()) {
			return storedRecent() || own.defaultRecent || [];
		}

		return ui.memoryRecent;
	};

	const recentMode = () => prop("recentMode", "frequent");
	const shownRecent = () => {
		const limit = prop("recentLimit");

		return limit === undefined ? picker.columnCount() * 2 : limit;
	};

	picker.recent = memo(() => [ui.pinnedRecent || picker.recentEntries(), recentMode(), byId(), shownRecent()], (entries, mode, ids, limit) => {
		const ordered = mode === "frequent" ? entries.slice().sort((a, b) => b.count - a.count) : entries;

		return ordered.flatMap((entry) => (ids.has(entry.id) ? [ids.get(entry.id)] : [])).slice(0, limit);
	});

	/* Skin tone. */
	const skinToneStorageKey = () => (own.skinToneStorageKey === undefined ? "reui-emoji-picker-skin-tone" : own.skinToneStorageKey);

	picker.skinTone = () => {
		if(own.skinTone !== undefined) {
			return readControl(own.skinTone) || 0;
		}

		if(skinToneStorageKey()) {
			const stored = parseTone(readStored(skinToneStorageKey()));

			return stored === null ? (own.defaultSkinTone || 0) : stored;
		}

		return ui.memoryTone;
	};
	picker.setSkinTone = (tone) => {
		if(own.skinTone === undefined) {
			if(skinToneStorageKey()) {
				writeStored(skinToneStorageKey(), String(tone));
			} else {
				ui.memoryTone = tone;
			}
		} else {
			writeControl(own.skinTone, tone);
		}

		if(own.onSkinToneChange) {
			own.onSkinToneChange(tone);
		}
	};

	/* Sections. */
	picker.tabs = memo(() => [picker.emojis(), picker.recent(), prop("categories"), prop("customCategories"), custom(), picker.labels(), recentMode(), picker.i18nOverrides(), picker.data()],
		(all, recent, categories, customCategories, customList, labels, mode, overrides, data) => {
			const customIds = [...new Set((customCategories || []).map((category) => category.id).concat(customList.map((emoji) => emoji.category)))];
			const order = categories || ["recent", ...customIds, ...EMOJI_PICKER_CATEGORIES];
			const grouped = all.reduce((map, emoji) => {
				if(!map.has(emoji.category)) {
					map.set(emoji.category, []);
				}

				map.get(emoji.category).push(emoji);

				return map;
			}, new Map());

			return [...new Set(order)].flatMap((key) => {
				const emojis = key === "recent" ? recent : grouped.get(key);

				if(!emojis || !emojis.length) {
					return [];
				}

				const customCategory = (customCategories || []).find((item) => item.id === key);
				const label = key === "recent"
					? labels[mode]
					: ((customCategory && customCategory.label) || categoryLabel(key, labels, overrides, data) || labels.custom);
				const icon = (customCategory && customCategory.icon) || CATEGORY_ICONS[key] || CATEGORY_ICONS.custom;

				return [{ id: key, label, emojis, icon }];
			});
		});

	/* Disabled stand-ins until the data lands, so the row does not jump. */
	picker.placeholderTabs = memo(() => [prop("categories"), picker.labels()], (categories, labels) => (categories || EMOJI_PICKER_CATEGORIES)
		.filter((key) => EMOJI_PICKER_CATEGORIES.includes(key))
		.map((key) => ({ id: key, label: labels[key], emojis: [], icon: CATEGORY_ICONS[key] })));

	picker.results = memo(() => [picker.emojis(), picker.query()], (all, query) => (query.trim() ? searchEmojis(all, query) : null));

	picker.sections = memo(() => [picker.results(), picker.tabs(), picker.labels()], (results, tabs, labels) => {
		if(!results) {
			return tabs;
		}

		return results.length ? [{ id: "search", label: labels.searchResults, emojis: results, icon: null }] : [];
	});

	picker.layout = memo(() => [picker.sections(), picker.columnCount(), size()], buildLayout);

	/* With a query and nothing chosen yet, the first result is highlighted, so
	   Enter picks the best match. */
	picker.activePosition = () => {
		const layout = picker.layout();
		const active = ui.active;
		const found = active ? layout.positions.get(cellKey(active.section, active.id)) : undefined;

		if(!found && picker.results() && layout.rows.length) {
			return { row: 0, col: 0 };
		}

		return found;
	};
	picker.activeEmoji = () => {
		const at = picker.activePosition();

		return at ? picker.layout().rows[at.row].cells[at.col] : null;
	};

	const selected = memo(() => [picker.values()], (values) => new Set(values.map(bare)));

	picker.isSelected = (emoji) => selected().has(bare(getEmojiValue(emoji))) || Boolean(emoji.skins && emoji.skins.some((skin) => selected().has(bare(skin))));
	picker.full = () => {
		const max = prop("max");

		return multiple && max !== undefined && picker.values().length >= max;
	};

	picker.setActive = (cell) => {
		picker.goalColumn = null;
		ui.active = cell;
	};
	picker.releaseKeyboard = () => {
		const active = ui.active;

		if(active && active.source === "keyboard") {
			ui.active = { section: active.section, id: active.id, source: "pointer" };
		}
	};

	picker.jumpTo = (sectionId) => batch(() => {
		if(untracked(picker.results)) {
			picker.setQuery("");
		}

		ui.active = null;
		ui.jump = sectionId;
	});

	const recordRecent = (emojiId) => {
		const entries = untracked(picker.recentEntries);

		if(ui.pinnedRecent === null) {
			ui.pinnedRecent = entries;
		}

		const previous = entries.find((entry) => entry.id === emojiId);
		const next = [{ id: emojiId, count: (previous ? previous.count : 0) + 1 }]
			.concat(entries.filter((entry) => entry.id !== emojiId).map((entry) => ({ id: entry.id, count: entry.count })))
			.slice(0, RECENT_CAP);

		if(own.recent === undefined) {
			if(recentStorageKey()) {
				writeStored(recentStorageKey(), JSON.stringify(next));
			} else {
				ui.memoryRecent = next;
			}
		} else {
			writeControl(own.recent, next);
		}

		if(own.onRecentChange) {
			own.onRecentChange(next);
		}
	};

	picker.pick = (emoji, event) => untracked(() => batch(() => {
		if(picker.disabled()) {
			return;
		}

		const tone = emoji.skins ? picker.skinTone() : 0;
		const value = getEmojiValue(emoji, tone);
		const values = picker.values();

		if(multiple && picker.isSelected(emoji)) {
			picker.commitValues(values.filter((item) => !isEmojiValue(emoji, item)));

			return;
		}

		if(picker.full()) {
			return;
		}

		picker.commitValues(multiple ? values.concat([value]) : [value]);

		if(own.onEmojiSelect) {
			own.onEmojiSelect({ value, emoji, skinTone: tone });
		}

		recordRecent(emoji.id);

		const closeOnSelect = own.closeOnSelect === undefined ? !multiple : read(own.closeOnSelect);
		const close = closeOnSelect && !(event && event.shiftKey) && picker.isOpen();

		if(close) {
			picker.setOpen(false);
		} else {
			const functions = picker.functions();

			ui.announcement = functions.formatSelected(functions.formatLabel(emoji.label));
		}
	}));

	picker.clear = () => picker.commitValues([]);

	picker.move = (target) => untracked(() => {
		const layout = picker.layout();
		const rows = layout.rows;

		if(rows.length === 0) {
			return;
		}

		const at = picker.activePosition();
		/* With nothing highlighted, the keyboard starts at the first row in view
		   under the sticky header, so it picks up after a category jump. */
		const to = !at && target !== "first" && target !== "last" ? "visible" : target;
		const vertical = ["up", "down", "pageUp", "pageDown"].includes(to);
		let row = 0;
		let col = 0;

		if(to === "visible") {
			const offset = (picker.listNode ? picker.listNode.scrollTop : 0) + size().header - 1;

			row = indexAt(rows, offset);

			if(rows[row].top < offset && row + 1 < rows.length) {
				row += 1;
			}

			picker.goalColumn = null;
		} else if(at && to !== "first" && to !== "last") {
			row = at.row;
			col = vertical && picker.goalColumn !== null ? picker.goalColumn : at.col;

			if(to === "next") {
				if(col + 1 < rows[row].cells.length) {
					col += 1;
				} else if(row + 1 < rows.length) {
					row += 1;
					col = 0;
				}
			} else if(to === "prev") {
				if(col > 0) {
					col -= 1;
				} else if(row > 0) {
					row -= 1;
					col = rows[row].cells.length - 1;
				}
			} else if(to === "down") {
				row = Math.min(row + 1, rows.length - 1);
			} else if(to === "pageDown") {
				row = Math.min(row + picker.pageRows, rows.length - 1);
			} else if(to === "pageUp") {
				row = Math.max(row - picker.pageRows, 0);
			} else if(to === "up") {
				/* Up from the top row hands the arrows back to the search caret. */
				if(row === 0 && !picker.results()) {
					ui.active = null;

					return;
				}

				row = Math.max(row - 1, 0);
			}

			picker.goalColumn = vertical ? col : null;
			col = Math.min(col, rows[row].cells.length - 1);
		} else if(to === "last") {
			row = rows.length - 1;
			col = rows[row].cells.length - 1;
			picker.goalColumn = null;
		} else {
			picker.goalColumn = null;
		}

		ui.active = { section: layout.sections[rows[row].section].section.id, id: rows[row].cells[col].id, source: "keyboard" };
	});

	picker.navigate = (event, fromSearch) => untracked(() => {
		if(event.isComposing || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}

		const active = ui.active;
		const at = picker.activePosition();
		/* Left and Right belong to the caret until the arrows enter the grid. */
		const inGrid = !fromSearch || Boolean(active && active.source === "keyboard");
		const rtl = typeof getComputedStyle === "function" && getComputedStyle(event.currentTarget).direction === "rtl";
		const run = (to) => {
			event.preventDefault();
			picker.move(to);
		};

		switch(event.key) {
			case "ArrowDown":
				return run(at ? "down" : "visible");
			case "ArrowUp":
				if(at) {
					return run("up");
				}

				return fromSearch ? undefined : run("visible");
			case "ArrowRight":
			case "ArrowLeft":
				if(!inGrid) {
					return undefined;
				}

				return run((event.key === "ArrowRight") !== rtl ? "next" : "prev");
			case "PageDown":
				return run("pageDown");
			case "PageUp":
				return run("pageUp");
			case "Home":
			case "End":
				if(fromSearch) {
					return undefined;
				}

				return run(event.key === "Home" ? "first" : "last");
			case "Enter":
			case " ": {
				const emoji = picker.activeEmoji();

				if((event.key === " " && fromSearch) || !emoji) {
					return undefined;
				}

				event.preventDefault();

				return picker.pick(emoji, event);
			}
			default:
				return undefined;
		}
	});

	/* Every open and close starts the grid over: no stale search, no stale highlight. */
	onChange(picker.isOpen, () => batch(() => {
		ui.query = "";
		ui.active = null;
		ui.focused = false;
		ui.jump = null;
		ui.announcement = "";
		ui.pinnedRecent = null;
	}));

	/* A language switch drops the last announcement, so the live region never
	   holds text in the previous language. */
	onChange(picker.locale, () => {
		ui.announcement = "";
	});

	picker.reset = () => picker.commitValues(initialValues);

	picker.api = {
		get data() {
			return picker.data();
		},
		get status() {
			return picker.status();
		},
		retry: () => picker.retry(),
		get emojis() {
			return picker.emojis();
		},
		get query() {
			return picker.query();
		},
		setQuery: (next) => picker.setQuery(next),
		get skinTone() {
			return picker.skinTone();
		},
		setSkinTone: (tone) => picker.setSkinTone(tone),
		get activeEmoji() {
			return picker.activeEmoji();
		},
		get value() {
			return picker.values()[0] || null;
		},
		get values() {
			return picker.values();
		},
		get recent() {
			const recent = picker.tabs().find((section) => section.id === "recent");

			return recent ? recent.emojis : [];
		},
		select: (emoji) => picker.pick(emoji),
		clear: () => picker.clear(),
		get open() {
			return picker.isOpen();
		},
		setOpen: (next) => picker.setOpen(next)
	};

	return picker;
};

/* -------------------------------------------------------------------------- */
/*                                 Part wiring                                */
/* -------------------------------------------------------------------------- */

/* Parts are built before their EmojiPicker, so each returns its element at
   once and fills it in when the picker reaches it through the DOM. The build
   gets its own scope: it outlives the context reader's re-runs and is
   disposed with the part's owner. */
const whenPicker = (node, build, known) => {
	let built = false;
	let dispose = null;

	const run = (picker) => {
		built = true;
		untracked(() => {
			dispose = scoped(() => build(picker)).dispose;
		});
	};

	onDispose(() => {
		if(dispose) {
			dispose();
		}
	});

	if(known) {
		run(known);

		return node;
	}

	return PickerContext.watch(node, (picker) => {
		if(picker && !built) {
			run(picker);
		}
	});
};

/* Sets CSS custom properties (and anything else) from a style prop or object. */
const applyStyle = (node, style) => {
	if(!style) {
		return;
	}

	if(typeof style === "string") {
		node.style.cssText += `;${style}`;

		return;
	}

	Object.entries(style).forEach(([name, value]) => {
		const property = name.startsWith("--") ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

		node.style.setProperty(property, String(value));
	});
};

/* Appends rendered children to an existing node (markers included). */
const appendTo = (node, children) => {
	node.append(fragmentOf(children));

	return node;
};

/* -------------------------------------------------------------------------- */
/*                                    Root                                    */
/* -------------------------------------------------------------------------- */

/* The shadcn Popover root, re-placed once its open animation ends.
   TODO(qrp): behaviors/anchored measures the popup with
   getBoundingClientRect, which includes the zoom-in-95 transform of the
   opening animation, so a popup flipped above its trigger sits 5% of its
   height too low until something else repositions it. Measuring the layout
   box (offsetWidth/offsetHeight) would make this hook unnecessary. */
const PickerPopover = popupRoot("popover", {
	onOpen: ({ content, handle }) => {
		const settle = (event) => {
			if(event.target === content) {
				content.removeEventListener("animationend", settle);
				handle.update();
			}
		};

		content.addEventListener("animationend", settle);
	}
});

const PICKER_KEYS = [
	"class", "multiple", "value", "defaultValue", "onValueChange", "max", "onEmojiSelect", "open", "defaultOpen",
	"onOpenChange", "closeOnSelect", "data", "locale", "dataUrl", "shortcodes", "emojiVersion", "categories", "filter",
	"customEmojis", "customCategories", "recentMode", "recentLimit", "recent", "defaultRecent", "onRecentChange",
	"recentStorageKey", "skinTone", "defaultSkinTone", "onSkinToneChange", "skinToneStorageKey", "query", "onQueryChange",
	"size", "columns", "renderEmoji", "disabled", "invalid", "name", "form", "required", "inputRef", "id", "aria-label",
	"aria-labelledby", "aria-describedby", "i18n"
];

/* The hidden form field: submits the value (comma-joined when multiple) and
   restores the default on a form reset. */
const formField = (picker) => {
	const own = picker.own;
	const field = el("input", {
		type: "text",
		name: own.name,
		form: own.form,
		required: Boolean(own.required),
		disabled: () => picker.disabled(),
		value: () => picker.values().join(","),
		tabindex: "-1",
		"aria-hidden": "true",
		"data-slot": "emoji-picker-field",
		class: "pointer-events-none absolute size-px max-w-px opacity-0",
		/* A failed `required` check focuses this field; hand that to the control. */
		onfocus: (event) => {
			const target = picker.focusTarget || picker.searchNode;

			if(target) {
				target.focus();
			} else {
				event.currentTarget.blur();
			}
		}
	});

	if(typeof own.inputRef === "function") {
		own.inputRef(field);
	} else if(own.inputRef && typeof own.inputRef === "object") {
		own.inputRef.current = field;
	}

	/* The restore waits a task, like a native reset's default action. */
	const onReset = (event) => {
		if(event.target !== field.form) {
			return;
		}

		setTimeout(() => {
			if(!event.defaultPrevented) {
				picker.reset();
			}
		});
	};

	document.addEventListener("reset", onReset, true);
	onDispose(() => document.removeEventListener("reset", onReset, true));

	return field;
};

/**
 * The picker root. Without children it renders a trigger and a popover;
 * with an `EmojiPickerContent` child the parts compose a popover; with an
 * `EmojiPickerPanel` child it is an inline picker.
 *
 * @param {object} [props]
 * @param {string|null|Function|Array} [props.value] controlled value: a native emoji or `:shortcode:` (array with `multiple`); thunk or `[state, key]`
 * @param {string|null|string[]} [props.defaultValue]
 * @param {Function} [props.onValueChange] (value) => void
 * @param {boolean} [props.multiple] picks toggle in a list; the picker stays open
 * @param {number} [props.max] most values with `multiple`
 * @param {Function} [props.onEmojiSelect] ({ value, emoji, skinTone }) => void, on every pick
 * @param {boolean|Function|Array} [props.open] controlled open state
 * @param {boolean} [props.defaultOpen]
 * @param {Function} [props.onOpenChange] (open) => void
 * @param {boolean} [props.closeOnSelect] default true, false with `multiple`
 * @param {object} [props.data] data in hand; skips the fetch
 * @param {string|Function} [props.locale] emojibase locale (default "en")
 * @param {string} [props.dataUrl] self-hosted emojibase-data base URL
 * @param {string|string[]|false} [props.shortcodes] shortcode presets (default "github")
 * @param {number|"auto"} [props.emojiVersion] hide newer emoji; "auto" probes the device
 * @param {string[]} [props.categories] which sections show, in order
 * @param {Function} [props.filter] (emoji) => boolean
 * @param {object[]} [props.customEmojis] `{ id, label, src, tags?, shortcodes?, category? }`
 * @param {object[]} [props.customCategories] `{ id, label, icon? }`
 * @param {("frequent"|"recent")} [props.recentMode]
 * @param {number} [props.recentLimit] recent emoji shown (default two rows)
 * @param {string|null} [props.recentStorageKey] localStorage key; null keeps it in memory
 * @param {number} [props.skinTone] controlled tone 0..5
 * @param {number} [props.defaultSkinTone]
 * @param {Function} [props.onSkinToneChange]
 * @param {string|null} [props.skinToneStorageKey]
 * @param {string|Function|Array} [props.query] controlled search text
 * @param {Function} [props.onQueryChange]
 * @param {("sm"|"default"|"lg")} [props.size]
 * @param {number|"auto"} [props.columns] cells per row (default 8)
 * @param {Function} [props.renderEmoji] (emoji, value) => Renderable
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.invalid]
 * @param {string} [props.name] submits the value with a native form
 * @param {object} [props.i18n] `{ labels?, functions? }` overrides
 * @returns {DocumentFragment}
 */
export const EmojiPicker = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, PICKER_KEYS);
	const picker = createPicker(own);
	const kids = children.length ? children : [EmojiPickerTrigger({ class: own.class }), EmojiPickerContent()];
	const content = kids.find((child) => child instanceof Element && child.getAttribute("data-slot") === "popover-content") || null;
	const fragment = PickerPopover({ open: () => picker.isOpen(), onOpenChange: (next) => picker.setOpen(next) }, ...kids);

	picker.content = content;

	if(content) {
		PickerContext.provide(content, picker);
	}

	[...fragment.childNodes].forEach((node) => PickerContext.provide(node, picker));

	if(own.name || own.required) {
		fragment.append(formField(picker));
	}

	return fragment;
};

/**
 * Renders custom UI against the nearest picker: `withEmojiPicker((api) => …)`.
 * `api` reads reactively (`api.emojis`, `api.skinTone`, `api.value`, …) and
 * acts (`api.select(emoji)`, `api.clear()`, `api.setOpen(false)`).
 *
 * @param {Function} render (api) => Renderable
 * @returns {Array} a renderable child
 */
export const withEmojiPicker = (render) => {
	const probe = document.createComment("emoji-picker");

	return [probe, when(() => PickerContext.read(probe), (picker) => render(picker.api))];
};

/* -------------------------------------------------------------------------- */
/*                                    Glyph                                   */
/* -------------------------------------------------------------------------- */

const glyph = (picker, emoji, value, className) => {
	const render = picker ? picker.own.renderEmoji : undefined;

	if(emoji && typeof render === "function") {
		return render(emoji, value);
	}

	if(emoji && emoji.src) {
		const image = el("img", {
			src: emoji.src,
			alt: "",
			width: "64",
			height: "64",
			loading: "lazy",
			decoding: "async",
			class: cn("size-[1em] object-contain", className)
		});

		/* As an attribute: el() would set the property from a truthy string. */
		image.setAttribute("draggable", "false");

		return image;
	}

	return el("span", { class: glyphClass(className) }, value);
};

/**
 * An emoji value drawn like the grid draws it, custom images included.
 * `value` defaults to the picker's value.
 *
 * @param {object} [props] `{ value?, placeholder? }` plus span props
 * @returns {HTMLElement}
 */
export const EmojiPickerValue = (...args) => makeValue(null, args);

const makeValue = (known, args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "placeholder"]);
	const node = el("span", Object.assign({ "data-slot": "emoji-picker-value" }, rest, { class: cn("inline-flex items-center justify-center", own.class) }));

	return whenPicker(node, (picker) => {
		const value = () => (own.value === undefined ? (picker.values()[0] || null) : read(own.value));

		applyProps(node, { "data-placeholder": () => (value() ? null : "") });
		appendTo(node, [() => {
			const current = value();

			if(!current) {
				return own.placeholder === undefined ? null : own.placeholder;
			}

			return glyph(picker, picker.findByValue(current), current);
		}]);
	}, known);
};

/* -------------------------------------------------------------------------- */
/*                                   Trigger                                  */
/* -------------------------------------------------------------------------- */

/**
 * A shadcn Button that opens the picker: the value, or a smiley. Hovering or
 * focusing it starts the data fetch, so the grid is ready on open.
 *
 * @param {object} [props] `variant` (default "outline"), `size` (default "icon"), Button props
 * @returns {HTMLButtonElement}
 */
export const EmojiPickerTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "size", "id", "aria-label"]);
	const node = el("button", { type: "button", "data-qs-role": "popover-trigger", "data-slot": "emoji-picker-trigger" });

	return whenPicker(node, (picker) => {
		const value = () => (picker.multiple ? null : (picker.values()[0] || null));
		const emoji = () => (value() ? picker.findByValue(value()) : undefined);
		const name = () => picker.label() || picker.labels().trigger;

		picker.focusTarget = node;
		node.id = picker.id;
		applyProps(node, Object.assign({
			disabled: () => picker.disabled(),
			"aria-label": () => {
				/* A label of the trigger's own wins (`null` falls back). */
				const ownLabel = read(own["aria-label"]);

				if(ownLabel !== undefined && ownLabel !== null) {
					return ownLabel;
				}

				if(picker.labelledBy()) {
					return null;
				}

				/* Before the data loads, the glyph itself stands in for its name. */
				if(emoji()) {
					return `${name()}: ${picker.functions().formatLabel(emoji().label)}`;
				}

				return value() ? `${name()}: ${value()}` : name();
			},
			"aria-labelledby": () => picker.labelledBy() || null,
			"aria-describedby": () => picker.describedBy() || null,
			"aria-invalid": () => (picker.invalid() ? "true" : null),
			"data-invalid": () => (picker.invalid() ? "" : null),
			"data-placeholder": () => (value() ? null : "")
		}, rest, {
			/* The value glyph reads larger than label text; a class size wins. */
			class: () => buttonClass(read(own.variant) || "outline", read(own.size) || "icon", cn(value() && !children.length && "text-lg", read(own.class)))
		}));

		/* Base UI names the popup only while it is open. */
		effect(() => {
			if(picker.isOpen() && picker.content) {
				node.setAttribute("aria-controls", picker.content.id);
			} else {
				node.removeAttribute("aria-controls");
			}
		});

		node.addEventListener("pointerenter", picker.requestData);
		node.addEventListener("focus", picker.requestData);

		if(children.length) {
			appendTo(node, children);
		} else {
			appendTo(node, [when(value, () => makeValue(picker, []), () => SmilePlusIcon({ "aria-hidden": "true" }))]);
		}
	});
};

/* -------------------------------------------------------------------------- */
/*                                Content, Panel                              */
/* -------------------------------------------------------------------------- */

const TABBABLE = "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex=\"-1\"])";

const elementOf = (target) => {
	const value = read(target);

	if(value && value.current !== undefined && !(value instanceof Node)) {
		return value.current;
	}

	return value || null;
};

/**
 * The popover. It wraps its children in an `EmojiPickerPanel`, so it takes the
 * same parts; with none it renders the default layout. Tab cycles inside it.
 *
 * @param {object} [props] PopoverContent props (`side`, `align` default "start",
 *   `sideOffset`…) plus `returnFocus` (element, `{ current }` or thunk) for close
 * @returns {HTMLElement}
 */
export const EmojiPickerContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "align", "returnFocus"]);
	const panel = makePanel(null, [{}].concat(children), "popup");
	const node = PopoverContent(Object.assign({ align: own.align || "start", tabindex: "-1" }, rest, { class: cn(CONTENT_CLASS, own.class) }), panel);

	node.addEventListener("keydown", (event) => {
		if(event.defaultPrevented || event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
			return;
		}

		/* tabIndex, not the selector alone: the category tabs rove. */
		const items = [...node.querySelectorAll(TABBABLE)].filter((item) => item.tabIndex >= 0);
		const first = items[0];
		const last = items[items.length - 1];
		const active = node.ownerDocument.activeElement;

		if(!event.shiftKey && active === last) {
			event.preventDefault();
			first.focus();
		} else if(event.shiftKey && active === first) {
			event.preventDefault();
			last.focus();
		}
	});

	return whenPicker(node, (picker) => {
		if(rest["aria-labelledby"] === undefined) {
			applyProps(node, { "aria-labelledby": () => picker.labelledBy() || null });
		}

		applyProps(node, { "aria-label": () => (picker.labelledBy() ? null : (picker.label() || picker.labels().panel)) });

		/* Where focus goes on close, such as a composer's field. */
		if(own.returnFocus) {
			onChange(picker.isOpen, (open) => {
				if(open) {
					return;
				}

				const target = elementOf(own.returnFocus);
				const active = document.activeElement;

				if(target && (!active || active === document.body || node.contains(active) || active === picker.focusTarget)) {
					target.focus();
				}
			});
		}
	});
};

/**
 * The picker surface. Inline, put it straight inside an `EmojiPicker`.
 * Without children it renders the search, the tabs, the grid and a footer
 * with the preview and the skin tone; with children, only those parts.
 *
 * @param {object} [props] div props (`style` may set the `--emoji-picker-*` vars)
 * @returns {HTMLElement}
 */
export const EmojiPickerPanel = (...args) => makePanel(null, args, "inline");

const makePanel = (known, args, surface) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "style"]);
	const inline = surface === "inline";
	const node = el("div", Object.assign({ "data-slot": "emoji-picker-panel" }, rest), ...children);

	return whenPicker(node, (picker) => {
		if(inline) {
			picker.requestData();
		}

		applyProps(node, {
			role: inline ? "group" : null,
			"aria-labelledby": () => (inline ? (picker.labelledBy() || null) : null),
			"aria-label": () => (inline && !picker.labelledBy() ? (picker.label() || picker.labels().panel) : null),
			"data-columns": () => (picker.columns() === "auto" ? "auto" : null),
			"data-disabled": () => (picker.disabled() ? "" : null),
			class: cn(PANEL_CLASS, inline ? "[--emoji-picker-surface:var(--color-card)]" : "[--emoji-picker-surface:var(--color-popover)]", own.class)
		});

		effect(() => {
			const { cell, emoji, header, gutter } = picker.size();

			applyStyle(node, {
				"--emoji-picker-cell": `${cell}px`,
				"--emoji-picker-emoji": `${emoji}px`,
				"--emoji-picker-header": `${header}px`,
				"--emoji-picker-gutter": `${gutter}px`,
				"--emoji-picker-padding": `${PADDING}px`,
				"--emoji-picker-columns": picker.columnCount(),
				"--emoji-picker-list-height": `${header + VISIBLE_ROWS * cell + gutter}px`
			});
			applyStyle(node, read(own.style));
		});

		if(!children.length) {
			const grid = makeList(picker, []);

			appendTo(node, [
				EmojiPickerHeader(makeSearch(picker, [])),
				makeCategories(picker, []),
				grid,
				listStatus.get(grid),
				EmojiPickerFooter(makePreview(picker, []), makeSkinTone(picker, []))
			]);
		}
	}, known);
};

/** The row above the grid, for the search and anything beside it. */
export const EmojiPickerHeader = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("div", Object.assign({ "data-slot": "emoji-picker-header" }, rest, {
		class: cn("flex items-center gap-2 px-(--emoji-picker-padding) pt-(--emoji-picker-padding) pb-2", own.class)
	}), ...children);
};

/** The row under the grid: the preview and the skin tone by default. */
export const EmojiPickerFooter = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("div", Object.assign({ "data-slot": "emoji-picker-footer" }, rest, {
		class: cn("flex h-10 shrink-0 items-center gap-2 border-t px-(--emoji-picker-padding)", own.class)
	}), ...children);
};

/* -------------------------------------------------------------------------- */
/*                                   Search                                   */
/* -------------------------------------------------------------------------- */

const optionId = (listId, at) => `${listId}-${at.row}-${at.col}`;

/**
 * The search field, a shadcn InputGroup. Focus stays here while the arrow
 * keys move through the grid (a combobox over the listbox); Enter picks.
 *
 * @param {object} [props] input props (`placeholder`, handlers…)
 * @returns {HTMLElement}
 */
export const EmojiPickerSearch = (...args) => makeSearch(null, args);

const makeSearch = (known, args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "placeholder"]);
	const node = el("div", { role: "group", "data-slot": "emoji-picker-search", class: cn(INPUT_GROUP_CLASS, "flex-1", own.class) });

	return whenPicker(node, (picker) => {
		const labels = () => picker.labels();
		const popup = Boolean(node.closest("[data-slot=popover-content]"));
		const input = InputGroupInput(Object.assign({
			id: uid("emoji-picker-search"),
			type: "text",
			role: "combobox",
			"aria-expanded": "true",
			"aria-controls": picker.listId,
			"aria-activedescendant": () => {
				const at = picker.activePosition();

				return at ? optionId(picker.listId, at) : null;
			},
			"aria-autocomplete": "list",
			"aria-label": () => labels().search,
			placeholder: () => (own.placeholder === undefined ? labels().search : read(own.placeholder)),
			autocomplete: "off",
			autocorrect: "off",
			autocapitalize: "off",
			spellcheck: "false",
			enterkeyhint: "search",
			disabled: () => picker.disabled(),
			/* The search, except on a touch screen, where focusing it would
			   raise the keyboard over the grid. */
			"data-autofocus": popup && !isTouch() ? "" : null
		}, rest));

		picker.searchNode = input;

		effect(() => {
			const query = picker.query();

			if(input.value !== query) {
				input.value = query;
			}
		});

		input.addEventListener("input", () => picker.setQuery(input.value));
		input.addEventListener("focus", () => {
			picker.ui.focused = true;
		});
		input.addEventListener("blur", () => {
			picker.ui.focused = false;
		});
		input.addEventListener("keydown", (event) => {
			if(event.defaultPrevented) {
				return;
			}

			/* In a popover Escape closes it; inline it clears the search. */
			if(event.key === "Escape" && untracked(picker.query) && !untracked(picker.isOpen)) {
				event.preventDefault();
				picker.setQuery("");

				return;
			}

			picker.navigate(event, true);
		});

		appendTo(node, [
			InputGroupAddon(SearchIcon({ "aria-hidden": "true" })),
			input,
			when(() => Boolean(picker.query()), () => InputGroupAddon({ align: "inline-end" }, el("button", {
				type: "button",
				"data-slot": "emoji-picker-search-clear",
				"data-variant": "ghost",
				"data-size": "icon-xs",
				"aria-label": () => labels().clearSearch,
				class: buttonClass("ghost", "default", INPUT_GROUP_BUTTON_ICON_XS),
				onclick: () => {
					picker.setQuery("");
					input.focus();
				}
			}, XIcon({ "aria-hidden": "true" }))))
		]);
	}, known);
};

/* -------------------------------------------------------------------------- */
/*                                  Skin tone                                 */
/* -------------------------------------------------------------------------- */

const HAND = "✋";
const TONE_MODIFIERS = ["", "\u{1F3FB}", "\u{1F3FC}", "\u{1F3FD}", "\u{1F3FE}", "\u{1F3FF}"];
const TONES = [0, 1, 2, 3, 4, 5];

const toneGlyph = (tone) => el("span", { "aria-hidden": "true", class: glyphClass("text-base") }, () => HAND + TONE_MODIFIERS[read(tone)]);

/**
 * A shadcn Button with a hand in the current tone that opens the six tones
 * in a shadcn DropdownMenu. Ghost at `icon-sm` by default.
 *
 * @param {object} [props] `variant`, `size`, Button props
 * @returns {DocumentFragment}
 */
export const EmojiPickerSkinTone = (...args) => makeSkinTone(null, args);

const makeSkinTone = (known, args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "size"]);
	const trigger = el("button", { type: "button", "data-slot": "emoji-picker-skin-tone", id: uid("emoji-picker-tone") });
	const menu = state({ open: false });
	/* Base UI sizes a menu to its trigger (`w-(--anchor-width)`), floored by min-w-40. */
	const content = DropdownMenuContent({ align: "end", class: "w-(--qrp-anchor-width) min-w-40" });
	const fragment = DropdownMenu({ open: [menu, "open"] }, DropdownMenuTrigger(trigger), content);

	/* qrp's menu writes the orientation Base UI leaves implicit; the menu is named by its trigger. */
	content.removeAttribute("aria-orientation");
	content.setAttribute("aria-labelledby", trigger.id);

	whenPicker(trigger, (picker) => {
		const labels = () => picker.labels();
		const labelId = uid("emoji-picker-tone-label");

		applyProps(trigger, Object.assign({
			disabled: () => picker.disabled(),
			"aria-label": () => `${labels().skinTone}: ${labels().skinTones[picker.skinTone()]}`
		}, rest, {
			class: () => buttonClass(read(own.variant) || "ghost", read(own.size) || "icon-sm", read(own.class))
		}));

		effect(() => {
			if(menu.open) {
				trigger.setAttribute("aria-controls", content.id);
			} else {
				trigger.removeAttribute("aria-controls");
			}
		});

		appendTo(trigger, [toneGlyph(picker.skinTone)]);

		const item = (tone) => {
			const checked = () => picker.skinTone() === tone;

			return DropdownMenuItem({
				id: uid("emoji-picker-tone-option"),
				role: "menuitemradio",
				"data-slot": "dropdown-menu-radio-item",
				"aria-checked": () => String(checked()),
				"data-state": () => (checked() ? "checked" : "unchecked"),
				class: DROPDOWN_RADIO_ITEM_CLASS,
				onSelect: () => picker.setSkinTone(tone)
			},
			el("span", { "data-slot": "dropdown-menu-radio-item-indicator", class: "pointer-events-none absolute right-2 flex items-center justify-center" },
				when(checked, () => el("span", { "aria-hidden": "true", "data-state": "checked" }, CheckIcon()))),
			toneGlyph(tone),
			() => labels().skinTones[tone]);
		};

		appendTo(content, [el("div", { role: "group", "data-slot": "dropdown-menu-group", "aria-labelledby": labelId },
			DropdownMenuLabel({ id: labelId, "aria-hidden": "true", class: "px-2 py-1.5 text-xs font-medium text-muted-foreground data-inset:pl-8" }, () => labels().skinTone),
			el("div", { role: "group", "data-slot": "dropdown-menu-radio-group" }, ...TONES.map(item)))]);
	}, known);

	return fragment;
};

/* -------------------------------------------------------------------------- */
/*                                 Categories                                 */
/* -------------------------------------------------------------------------- */

/**
 * Category tabs, the shadcn Tabs in its line variant, that jump the grid and
 * follow its scroll. Arrow keys move between them; Enter or Space jumps. A
 * jump during a search clears it.
 *
 * @param {object} [props] div props
 * @returns {HTMLElement}
 */
export const EmojiPickerCategories = (...args) => makeCategories(null, args);

const makeCategories = (known, args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({ "data-slot": "emoji-picker-categories" }, rest, { class: cn(CATEGORIES_CLASS, own.class) }));

	return whenPicker(node, (picker) => {
		const ui = picker.ui;
		const placeholder = () => picker.status() !== "ready";
		const tabs = () => (placeholder() ? picker.placeholderTabs() : picker.tabs());
		const tabOf = (id) => tabs().find((tab) => tab.id === id) || null;
		/* Controlled by the scroll, not by a pick: a click jumps, and the grid's
		   scroll then moves the tab. */
		const current = () => {
			if(picker.query().trim()) {
				return "";
			}

			const all = tabs();

			return ui.activeSection || (all[0] ? all[0].id : "");
		};
		/* The roving tab stop follows the current tab while focus is elsewhere,
		   and the last tab focused or clicked; a search (no current tab) leaves
		   it where it was. */
		onChange(current, (next) => {
			if(next && !node.contains(document.activeElement) && untracked(tabs).some((tab) => tab.id === next)) {
				ui.tabHighlight = next;
			}
		});

		const stop = () => {
			const ids = tabs().map((tab) => tab.id);

			if(ui.tabHighlight && ids.includes(ui.tabHighlight)) {
				return ui.tabHighlight;
			}

			return ids.includes(current()) ? current() : ids[0];
		};
		const ids = new Map();
		const tabId = (key) => {
			if(!ids.has(key)) {
				ids.set(key, uid("emoji-picker-tab"));
			}

			return ids.get(key);
		};

		const trigger = (key) => {
			const tab = () => tabOf(key);
			const selected = () => current() === key;
			const disabled = () => placeholder() || picker.disabled();

			return el("button", {
				type: "button",
				role: "tab",
				id: tabId(key),
				"aria-controls": picker.listId,
				"aria-label": () => (tab() ? tab().label : null),
				title: () => (tab() ? tab().label : null),
				"aria-selected": () => String(selected()),
				"aria-disabled": () => String(disabled()),
				"data-disabled": () => (disabled() ? "" : null),
				tabindex: () => (stop() === key ? "0" : "-1"),
				"data-orientation": "horizontal",
				"data-slot": "emoji-picker-category",
				"data-category": key,
				"data-active": () => (selected() ? "" : null),
				class: cn(TABS_TRIGGER_CLASS, TAB_CLASS),
				onfocus: () => {
					ui.tabHighlight = key;
				},
				onclick: () => {
					if(untracked(disabled)) {
						return;
					}

					ui.tabHighlight = key;
					picker.jumpTo(key);
				}
			}, () => {
				const current = tab();

				return current ? renderIcon(current.icon) : null;
			});
		};

		const tablist = el("div", {
			role: "tablist",
			"data-slot": "tabs-list",
			"data-variant": "line",
			"data-orientation": "horizontal",
			"aria-label": () => picker.labels().categories,
			class: cn(TABS_LIST_CLASS, "w-full justify-between")
		}, list(() => tabs().map((tab) => tab.id), (key) => key, trigger));

		tablist.addEventListener("keydown", (event) => {
			const buttons = [...tablist.querySelectorAll("[role=tab]")].filter((button) => button.getAttribute("aria-disabled") !== "true");
			const index = buttons.indexOf(document.activeElement);

			if(index < 0 || !buttons.length) {
				return;
			}

			const targets = {
				ArrowRight: buttons[(index + 1) % buttons.length],
				ArrowLeft: buttons[(index - 1 + buttons.length) % buttons.length],
				Home: buttons[0],
				End: buttons[buttons.length - 1]
			};
			const target = targets[event.key];

			if(target) {
				event.preventDefault();
				target.focus();
			}
		});

		appendTo(node, [el("div", { "data-slot": "tabs", "data-orientation": "horizontal", class: TABS_CLASS }, tablist)]);
	}, known);
};

/* -------------------------------------------------------------------------- */
/*                                    List                                    */
/* -------------------------------------------------------------------------- */

/**
 * The virtual grid: only the rows in view render. Section headers stick
 * while their rows scroll. Holds the loading, error and empty states.
 *
 * @param {object} [props] div props
 * @returns {HTMLElement}
 */
export const EmojiPickerList = (...args) => makeList(null, args);

const listStatus = new WeakMap();

const makeList = (known, args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({ role: "listbox", "data-slot": "emoji-picker-list" }, rest, { class: cn(LIST_CLASS, own.class) }));

	return whenPicker(node, (picker) => {
		const ui = picker.ui;
		const range = state({ start: 0, end: VISIBLE_ROWS + OVERSCAN });
		const ready = () => picker.status() === "ready";
		const empty = () => ready() && picker.layout().rows.length === 0;
		/* A click on the grid's own background focuses it without a highlight. */
		let pointerDown = false;
		/* Where the grid last scrolled itself; any other scroll is the user's. */
		let scrolledTo = null;
		let frame = 0;

		picker.listNode = node;

		if(!node.closest("[data-slot=popover-content]")) {
			picker.requestData();
		}

		const scrollGrid = (top) => {
			node.scrollTop = top;
			scrolledTo = node.scrollTop;
		};

		const update = () => untracked(() => {
			const layout = picker.layout();
			const size = picker.size();
			const height = node.clientHeight || FALLBACK_HEIGHT;
			const top = node.scrollTop;
			const last = Math.max(0, layout.rows.length - 1);
			const start = Math.max(0, indexAt(layout.rows, top) - OVERSCAN);
			const end = Math.min(last, indexAt(layout.rows, top + height) + OVERSCAN);

			batch(() => {
				if(range.start !== start || range.end !== end) {
					range.start = start;
					range.end = end;
				}

				const section = layout.sections[indexAt(layout.sections, top + 1)];
				const id = section ? section.section.id : null;

				if(ui.activeSection !== id) {
					ui.activeSection = id;
				}
			});

			picker.pageRows = Math.max(1, Math.floor((height - size.header) / size.cell));
			node.toggleAttribute("data-overflow-start", top > 1);
			node.toggleAttribute("data-overflow-end", top + node.clientHeight < node.scrollHeight - 1);
		});

		/* Once more after the frame, when the rows' own bindings have settled. */
		const schedule = () => {
			update();

			if(typeof requestAnimationFrame === "function") {
				cancelAnimationFrame(frame);
				frame = requestAnimationFrame(update);
			}
		};

		onDispose(() => {
			if(typeof cancelAnimationFrame === "function") {
				cancelAnimationFrame(frame);
			}
		});

		/* A new query, and every open, start at the top. */
		onChange(picker.query, () => {
			scrollGrid(0);
			schedule();
		});
		onChange(picker.isOpen, () => {
			scrollGrid(0);
			schedule();
		});
		onChange(picker.layout, schedule);

		effect(() => {
			const jump = ui.jump;
			const layout = picker.layout();

			if(!jump) {
				return;
			}

			untracked(() => {
				const section = layout.sections.find((item) => item.section.id === jump);

				if(!section) {
					return;
				}

				scrollGrid(section.top);
				schedule();
				ui.jump = null;
			});
		});

		/* Keeps a keyboard-highlighted cell clear of the sticky header and the bottom edge. */
		effect(() => {
			const active = ui.active;
			const at = picker.activePosition();
			const layout = picker.layout();
			const size = picker.size();

			if(!active || active.source !== "keyboard" || !at) {
				return;
			}

			untracked(() => {
				const row = layout.rows[at.row];

				if(!row) {
					return;
				}

				const height = node.clientHeight || FALLBACK_HEIGHT;

				if(row.top - size.header < node.scrollTop) {
					scrollGrid(row.top - size.header);
				} else if(row.top + size.cell + size.gutter > node.scrollTop + height) {
					scrollGrid(row.top + size.cell + size.gutter - height);
				}

				schedule();
			});
		});

		/* Re-reads the window and the fades on resize and, under
		   `columns="auto"`, how many cells fit. */
		const measure = () => untracked(() => {
			const size = picker.size();

			if(picker.columns() === "auto" && node.clientWidth > 0) {
				const columns = Math.max(1, Math.floor((node.clientWidth - size.gutter * 2) / size.cell));

				if(ui.measuredColumns !== columns) {
					ui.measuredColumns = columns;
				}
			}

			update();
		});

		if(typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(measure);

			observer.observe(node);
			onDispose(() => observer.disconnect());
		}

		measure();

		const rendered = memo(() => [range.start, range.end, picker.layout(), picker.activePosition() ? picker.activePosition().row : -1], (start, end, layout, activeRow) => {
			const rows = new Set();

			Array.from({ length: Math.max(0, Math.min(end, layout.rows.length - 1) - start + 1) }, (_, index) => rows.add(start + index));

			/* The highlighted row always renders, so aria-activedescendant resolves. */
			if(activeRow >= 0) {
				rows.add(activeRow);
			}

			return [...rows].sort((a, b) => a - b).reduce((map, row) => {
				const section = layout.rows[row] ? layout.rows[row].section : undefined;

				if(section !== undefined) {
					if(!map.has(section)) {
						map.set(section, []);
					}

					map.get(section).push(row);
				}

				return map;
			}, new Map());
		});

		const keyboard = () => {
			const active = ui.active;

			return ui.focused && Boolean(active && active.source === "keyboard") && Boolean(picker.activePosition());
		};

		const cell = (layout, section, rowIndex, emoji, col) => {
			const isActive = () => {
				const at = picker.activePosition();

				return Boolean(at && at.row === rowIndex && at.col === col);
			};
			const isSelected = () => picker.isSelected(emoji);
			const refused = () => picker.full() && !isSelected();
			const value = () => getEmojiValue(emoji, emoji.skins ? picker.skinTone() : 0);
			const first = (rowIndex - section.firstRow) * picker.columnCount();

			return el("div", {
				id: optionId(picker.listId, { row: rowIndex, col }),
				role: "option",
				"aria-label": () => picker.functions().formatLabel(emoji.label),
				"aria-selected": () => String(picker.valueMode() ? isSelected() : isActive()),
				"aria-disabled": () => (refused() ? "true" : null),
				"aria-posinset": String(first + col + 1),
				"aria-setsize": String(section.section.emojis.length),
				"data-slot": "emoji-picker-emoji",
				"data-active": () => (isActive() ? "" : null),
				"data-keyboard": () => (keyboard() && isActive() ? "" : null),
				"data-selected": () => (isSelected() && picker.valueMode() ? "true" : null),
				class: cn(CELL_CLASS, CELL_FOCUS_CLASS),
				/* Keeps focus in the search, so typing goes on. A panel that does
				   not hold focus yet takes it there, or on the list on touch. */
				onpointerdown: (event) => {
					event.preventDefault();

					const focused = document.activeElement;

					if(focused === picker.searchNode || focused === node) {
						return;
					}

					const target = event.pointerType === "touch" ? node : (picker.searchNode || node);

					if(target === node) {
						pointerDown = true;
					}

					target.focus({ preventScroll: true });
				},
				onpointermove: () => {
					const active = ui.active;

					if(untracked(isActive) && active && active.source === "pointer") {
						return;
					}

					picker.setActive({ section: section.section.id, id: emoji.id, source: "pointer" });
				},
				onclick: (event) => {
					if(!untracked(refused)) {
						picker.pick(emoji, event);
					}
				}
			}, () => glyph(picker, emoji, value()));
		};

		const sectionNode = (layout, sectionIndex) => {
			const section = layout.sections[sectionIndex];
			const headerId = `${picker.listId}-${sectionIndex}`;

			return el("div", {
				role: "group",
				"aria-labelledby": headerId,
				"data-slot": "emoji-picker-section",
				"data-section": section.section.id,
				class: "absolute inset-x-0",
				style: `top: ${section.top}px; height: ${section.height}px`
			},
			el("div", { id: headerId, "data-slot": "emoji-picker-section-header", class: SECTION_HEADER_CLASS }, section.section.label),
			list(() => rendered().get(sectionIndex) || [], (row) => row, (rowIndex) => {
				const row = layout.rows[rowIndex];

				return el("div", { role: "presentation", class: ROW_CLASS, style: `top: ${row.top - section.top}px` },
					...row.cells.map((emoji, col) => cell(layout, section, rowIndex, emoji, col)));
			}));
		};

		const grid = () => {
			const layout = picker.layout();

			return el("div", { class: "relative", style: `height: ${layout.height}px` },
				list(() => [...rendered().keys()].sort((a, b) => a - b), (index) => index, (index) => sectionNode(layout, index)));
		};

		const skeleton = () => el("div", { role: "status", "aria-label": () => picker.labels().loading, class: "flex flex-col" },
			el("div", { class: "flex h-(--emoji-picker-header) items-center px-(--emoji-picker-padding) pt-1" }, Skeleton({ class: "h-3 w-24" })),
			el("div", { class: "grid grid-cols-[repeat(var(--emoji-picker-columns),minmax(0,1fr))] px-(--emoji-picker-gutter)" },
				list(() => Array.from({ length: picker.columnCount() * 5 }, (_, index) => index), (index) => index, () => el("div", {
					class: "flex size-(--emoji-picker-cell) items-center justify-center"
				}, Skeleton({ class: "size-(--emoji-picker-emoji) rounded-full" })))));

		const failure = () => Empty({ class: "h-full" },
			EmptyHeader(EmptyTitle(() => picker.labels().error)),
			EmptyContent(Button({ type: "button", variant: "outline", size: "sm", onclick: () => picker.retry() }, () => picker.labels().retry)));

		const nothing = () => el("div", { "data-slot": "emoji-picker-empty", class: cn(EMPTY_CLASS, "h-full") },
			EmptyHeader(
				EmptyMedia({ variant: "icon" }, SearchIcon({ "aria-hidden": "true" })),
				EmptyTitle(() => picker.labels().empty),
				EmptyDescription(() => picker.labels().emptyHint)));

		applyProps(node, Object.assign({
			id: picker.listId,
			"aria-label": () => picker.labels().list,
			"aria-multiselectable": picker.multiple ? "true" : null,
			"aria-busy": () => (ready() ? null : "true"),
			"aria-activedescendant": () => {
				const at = picker.activePosition();

				return at ? optionId(picker.listId, at) : null;
			},
			/* A tab stop of its own, search or not, once there is an emoji. */
			tabindex: () => (picker.disabled() || !ready() || empty() ? "-1" : "0"),
			"data-keyboard": () => (keyboard() ? "" : null)
		}));

		node.addEventListener("scroll", () => {
			if(scrolledTo === null || Math.abs(node.scrollTop - scrolledTo) > 1) {
				picker.releaseKeyboard();
			}

			update();
		});
		node.addEventListener("pointerdown", (event) => {
			if(!event.defaultPrevented) {
				pointerDown = true;
			}
		});
		node.addEventListener("focus", () => {
			ui.focused = true;

			const fromPointer = pointerDown || isTouch();
			const active = ui.active;

			pointerDown = false;

			/* Tabbing in starts at the first emoji in view; a highlight the
			   keyboard already holds stays where it is. */
			if(!fromPointer && !(active && active.source === "keyboard")) {
				picker.move("visible");
			}
		});
		node.addEventListener("blur", () => {
			pointerDown = false;
			ui.focused = false;
		});
		node.addEventListener("keydown", (event) => {
			if(event.defaultPrevented || event.target !== node) {
				return;
			}

			/* Typing in the grid goes on in the search. */
			const search = picker.searchNode;
			const typed = (event.key.length === 1 && event.key !== " ") || event.key === "Backspace";

			if(search && typed && !event.isComposing && !event.altKey && !event.ctrlKey && !event.metaKey) {
				search.focus();

				return;
			}

			picker.navigate(event, false);
		});

		appendTo(node, [
			when(ready, () => when(() => picker.layout().id, grid)),
			when(() => !ready() && picker.status() !== "error", skeleton),
			when(() => picker.status() === "error", failure),
			when(empty, nothing)
		]);

		const status = el("div", { role: "status", "aria-live": "polite", class: "sr-only" }, () => {
			if(ui.announcement) {
				return ui.announcement;
			}

			if(picker.query().trim() && ready()) {
				return picker.functions().formatResultCount(picker.layout().rows.reduce((sum, row) => sum + row.cells.length, 0));
			}

			return "";
		});

		/* The live region sits right after the grid. A list built before it is
		   placed hands the region to whoever places it (the default panel). */
		if(node.parentNode) {
			node.after(status);
		} else {
			listStatus.set(node, status);
			queueMicrotask(() => {
				if(!status.parentNode && node.parentNode) {
					node.after(status);
				}
			});
		}

		onDispose(() => status.remove());
	}, known);
};

/* -------------------------------------------------------------------------- */
/*                                   Preview                                  */
/* -------------------------------------------------------------------------- */

/**
 * The highlighted emoji, large, with its name and first shortcode; the value
 * while nothing is highlighted. Visual only: the grid already announces it.
 *
 * @param {object} [props] div props
 * @returns {HTMLElement}
 */
export const EmojiPickerPreview = (...args) => makePreview(null, args);

const makePreview = (known, args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({ "aria-hidden": "true", "data-slot": "emoji-picker-preview" }, rest, {
		class: cn("flex min-w-0 flex-1 items-center gap-2 select-none", own.class)
	}));

	return whenPicker(node, (picker) => {
		const shown = () => {
			const active = picker.activeEmoji();

			if(active) {
				return { emoji: active, value: getEmojiValue(active, active.skins ? picker.skinTone() : 0) };
			}

			const value = !picker.multiple ? picker.values()[0] : null;
			const fallback = value ? picker.findByValue(value) : null;

			return fallback ? { emoji: fallback, value } : null;
		};

		appendTo(node, [() => {
			const current = shown();

			if(!current) {
				return [
					el("span", { class: "text-muted-foreground flex size-[22px] shrink-0 items-center justify-center [&_svg]:size-5" }, SmilePlusIcon({ "aria-hidden": "true" })),
					el("span", { class: "text-muted-foreground truncate text-sm" }, picker.labels().preview)
				];
			}

			const shortcode = current.emoji.shortcodes[0];

			return [
				glyph(picker, current.emoji, current.value, "shrink-0 text-[22px]"),
				/* One line, so the footer stays as dense as the grid. */
				el("span", { class: "flex h-5 min-w-0 flex-1 flex-wrap items-baseline gap-x-2 overflow-hidden" },
					el("span", { class: "max-w-full truncate text-sm leading-5 font-medium" }, picker.functions().formatLabel(current.emoji.label)),
					shortcode ? el("span", { class: "text-muted-foreground text-xs leading-5" }, ":", shortcode, ":") : null)
			];
		}]);
	}, known);
};
