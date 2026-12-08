/** EmojiPicker — search, skin tones, recents, custom emoji and a virtual grid (ReUI, MIT, Keenthemes). */

import type { Renderable } from "@nemanjan00/qrp";
import type { BaseProps, BindTuple, ButtonSize, ButtonVariant, ClassValue, Controllable, MaybeThunk, PlacementProps, QsComponent } from "../index.js";

/** 0 is the default yellow; 1 to 5 run from light to dark. */
export type EmojiPickerSkinTone = 0 | 1 | 2 | 3 | 4 | 5;

/** The Unicode categories, in their standard order. */
export type EmojiPickerCategory = "smileys" | "people" | "nature" | "food" | "travel" | "activities" | "objects" | "symbols" | "flags";

export interface EmojiPickerEmoji {
	/** The hexcode of a Unicode emoji, like `1F44D`; the given id of a custom one. */
	id: string;
	/** The native emoji at the default tone. Empty for a custom emoji. */
	emoji: string;
	/** Lowercase name in the data's language, like `thumbs up`. */
	label: string;
	tags: string[];
	/** Without colons, like `+1` and `thumbsup`. */
	shortcodes: string[];
	/** A category key, or a custom category id. */
	category: string;
	/** The Emoji version that added it. 0 for a custom emoji. */
	version: number;
	/** The five toned forms, light to dark. */
	skins?: string[];
	skinVersion?: number;
	/** Image URL of a custom emoji. */
	src?: string;
}

export interface EmojiPickerCustomEmoji {
	id: string;
	label: string;
	/** Image URL. A square image of 64px or more stays sharp at every size. */
	src: string;
	tags?: string[];
	/** Defaults to the id. The first one makes the value: `:partyparrot:`. */
	shortcodes?: string[];
	/** A `customCategories` id. Defaults to `custom`. */
	category?: string;
}

export interface EmojiPickerCustomCategory {
	id: string;
	label: string;
	/** Tab icon: an icon factory or a node (cloned per use). Defaults to a sparkle. */
	icon?: Renderable | ((props?: object) => Element);
}

export interface EmojiPickerData {
	locale: string;
	emojis: EmojiPickerEmoji[];
	/** Category names in the data's language. */
	categories: Partial<Record<EmojiPickerCategory, string>>;
}

/** What a pick hands back. */
export interface EmojiPickerSelection {
	/** The native emoji with the skin tone applied, or `:shortcode:` for a custom emoji. */
	value: string;
	emoji: EmojiPickerEmoji;
	skinTone: EmojiPickerSkinTone;
}

/** One frequently used emoji, by base id. `count` orders the frequent mode. */
export interface EmojiPickerRecentEntry {
	id: string;
	count: number;
}

export type EmojiPickerShortcodePreset = "github" | "iamcal" | "emojibase" | "cldr";
export type EmojiPickerSize = "sm" | "default" | "lg";
export type EmojiPickerDataStatus = "idle" | "loading" | "ready" | "error";

export interface EmojiPickerLabels {
	trigger: string;
	panel: string;
	search: string;
	clearSearch: string;
	list: string;
	categories: string;
	frequent: string;
	recent: string;
	searchResults: string;
	custom: string;
	smileys: string;
	people: string;
	nature: string;
	food: string;
	travel: string;
	activities: string;
	objects: string;
	symbols: string;
	flags: string;
	skinTone: string;
	/** Default, then light to dark. */
	skinTones: [string, string, string, string, string, string];
	empty: string;
	emptyHint: string;
	loading: string;
	error: string;
	retry: string;
	preview: string;
}

export interface EmojiPickerFunctions {
	formatResultCount: (count: number) => string;
	formatSelected: (label: string) => string;
	formatLabel: (label: string) => string;
}

export interface EmojiPickerI18nConfig {
	labels: EmojiPickerLabels;
	functions: EmojiPickerFunctions;
}

/** One level deeper than `Partial`, so a single label can be overridden. */
export interface EmojiPickerI18nOverrides {
	labels?: Partial<EmojiPickerLabels>;
	functions?: Partial<EmojiPickerFunctions>;
}

export interface EmojiPickerDataOptions {
	/** An emojibase locale: `en`, `de`, `ja`, `pt`, `zh-hant` and 23 more. */
	locale?: MaybeThunk<string>;
	/** Base URL of an emojibase-data copy, for self-hosting or a stricter CSP. */
	url?: MaybeThunk<string | undefined>;
	shortcodes?: MaybeThunk<EmojiPickerShortcodePreset | EmojiPickerShortcodePreset[] | false>;
}

export interface UseEmojiPickerDataOptions extends EmojiPickerDataOptions {
	/** Data already in hand. Skips the fetch. */
	data?: MaybeThunk<EmojiPickerData | undefined>;
	/** Holds the fetch until true. */
	enabled?: MaybeThunk<boolean>;
}

/** Reads reactively: use it inside thunks. */
export interface EmojiPickerDataState {
	readonly data: EmojiPickerData | null;
	readonly status: EmojiPickerDataStatus;
	readonly error: unknown;
	retry(): void;
}

/** The picker's state and actions; properties read reactively. */
export interface EmojiPickerApi {
	readonly data: EmojiPickerData | null;
	readonly status: EmojiPickerDataStatus;
	retry(): void;
	/** Custom emoji, then the data after version, flag and `filter` checks. */
	readonly emojis: EmojiPickerEmoji[];
	readonly query: string;
	setQuery(query: string): void;
	readonly skinTone: EmojiPickerSkinTone;
	setSkinTone(tone: EmojiPickerSkinTone): void;
	readonly activeEmoji: EmojiPickerEmoji | null;
	/** Single mode: the value, or `null`. Multiple mode: the first value. */
	readonly value: string | null;
	readonly values: string[];
	readonly recent: EmojiPickerEmoji[];
	/** Same as clicking the emoji's cell. */
	select(emoji: EmojiPickerEmoji): void;
	clear(): void;
	readonly open: boolean;
	setOpen(open: boolean): void;
}

export interface EmojiPickerProps {
	/** The value: a native emoji, `:shortcode:` for a custom one, `null` for empty; an array with `multiple`. A plain value seeds it, `[state, "key"]` binds it, a thunk drives it. */
	value?: Controllable<string | null | string[]>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	defaultValue?: string | null | string[];
	onValueChange?: (value: any) => void;
	/** Picks toggle in and out of a list of values, and the picker stays open. */
	multiple?: boolean;
	/** The most values with `multiple`. */
	max?: MaybeThunk<number>;
	/** Fires on every pick: the insert-into-text hook. */
	onEmojiSelect?: (selection: EmojiPickerSelection) => void;
	open?: Controllable<boolean>;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** Defaults to true, false with `multiple`. Shift+click keeps it open either way. */
	closeOnSelect?: MaybeThunk<boolean>;
	data?: MaybeThunk<EmojiPickerData | undefined>;
	locale?: MaybeThunk<string>;
	dataUrl?: MaybeThunk<string | undefined>;
	shortcodes?: MaybeThunk<EmojiPickerShortcodePreset | EmojiPickerShortcodePreset[] | false>;
	/** Hides emoji newer than this Emoji version. `"auto"` probes what the device draws. */
	emojiVersion?: MaybeThunk<number | "auto">;
	/** Which sections show, in order: `recent`, custom category ids and category keys. */
	categories?: MaybeThunk<string[] | undefined>;
	/** Drops emoji. Pass a stable function. */
	filter?: MaybeThunk<((emoji: EmojiPickerEmoji) => boolean) | undefined>;
	customEmojis?: MaybeThunk<EmojiPickerCustomEmoji[] | undefined>;
	customCategories?: MaybeThunk<EmojiPickerCustomCategory[] | undefined>;
	recentMode?: MaybeThunk<"frequent" | "recent">;
	/** How many recent emoji show. Defaults to 2 rows; 0 hides the section. */
	recentLimit?: MaybeThunk<number | undefined>;
	recent?: Controllable<EmojiPickerRecentEntry[]>;
	defaultRecent?: EmojiPickerRecentEntry[];
	onRecentChange?: (recent: EmojiPickerRecentEntry[]) => void;
	/** localStorage key for the recent list; `null` keeps it in memory. */
	recentStorageKey?: string | null;
	skinTone?: Controllable<EmojiPickerSkinTone>;
	defaultSkinTone?: EmojiPickerSkinTone;
	onSkinToneChange?: (tone: EmojiPickerSkinTone) => void;
	/** localStorage key for the skin tone; `null` keeps it in memory. */
	skinToneStorageKey?: string | null;
	/** Search text: a plain value seeds it, a thunk drives it, `[state, "key"]` binds it. */
	query?: Controllable<string>;
	defaultQuery?: string;
	onQueryChange?: (query: string) => void;
	size?: MaybeThunk<EmojiPickerSize>;
	/** Cells per row. `"auto"` fills the panel's width. */
	columns?: MaybeThunk<number | "auto">;
	/** Draws an emoji: an image set, a sprite, a brand font. */
	renderEmoji?: (emoji: EmojiPickerEmoji, value: string) => Renderable;
	disabled?: MaybeThunk<boolean>;
	invalid?: MaybeThunk<boolean>;
	/** Submits the value with a native form; multiple values are comma-joined. */
	name?: string;
	form?: string;
	required?: boolean;
	/** Called with the hidden form field. */
	inputRef?: (node: HTMLInputElement) => void;
	/** Lands on the trigger. */
	id?: string;
	"aria-label"?: MaybeThunk<string>;
	"aria-labelledby"?: MaybeThunk<string>;
	"aria-describedby"?: MaybeThunk<string>;
	i18n?: MaybeThunk<EmojiPickerI18nOverrides | undefined>;
	/** Without children, reaches the default trigger. */
	class?: ClassValue;
}

export interface EmojiPickerRoot {
	(props: EmojiPickerProps, ...children: Renderable[]): DocumentFragment;
	(...children: Renderable[]): DocumentFragment;
}

export const EmojiPicker: EmojiPickerRoot;

export interface EmojiPickerTriggerProps {
	variant?: MaybeThunk<ButtonVariant>;
	size?: MaybeThunk<ButtonSize>;
}

export interface EmojiPickerContentProps extends PlacementProps {
	/** Where focus goes on close, such as a composer's field. Defaults to the trigger. */
	returnFocus?: Element | { current: Element | null } | (() => Element | null);
}

export interface EmojiPickerValueProps {
	/** Defaults to the picker's value. */
	value?: MaybeThunk<string | null>;
	placeholder?: Renderable;
}

export interface EmojiPickerSearchProps {
	placeholder?: MaybeThunk<string>;
}

export const EmojiPickerTrigger: QsComponent<EmojiPickerTriggerProps, HTMLButtonElement>;
export const EmojiPickerContent: QsComponent<EmojiPickerContentProps>;
export const EmojiPickerPanel: QsComponent;
export const EmojiPickerHeader: QsComponent;
export const EmojiPickerFooter: QsComponent;
export const EmojiPickerSearch: QsComponent<EmojiPickerSearchProps>;
export const EmojiPickerCategories: QsComponent;
export const EmojiPickerList: QsComponent;
export const EmojiPickerPreview: QsComponent;
export const EmojiPickerValue: QsComponent<EmojiPickerValueProps>;

export interface EmojiPickerSkinToneComponent {
	(props: EmojiPickerTriggerProps & BaseProps, ...children: Renderable[]): DocumentFragment;
	(...children: Renderable[]): DocumentFragment;
}

/** The skin tone button and its menu (returned in a fragment, like an overlay root). */
export const EmojiPickerSkinTone: EmojiPickerSkinToneComponent;

/** Renders custom UI against the nearest picker. */
export function withEmojiPicker(render: (api: EmojiPickerApi) => Renderable): Renderable;

export const DEFAULT_EMOJI_PICKER_I18N: EmojiPickerI18nConfig;
export function mergeEmojiPickerI18n(overrides?: EmojiPickerI18nOverrides): EmojiPickerI18nConfig;

/** The pinned emojibase-data release fetched by default. */
export const EMOJI_PICKER_DATA_URL: string;
export const EMOJI_PICKER_CATEGORIES: EmojiPickerCategory[];

export function normalizeEmojibaseData(raw: unknown, options?: { locale?: string; messages?: unknown; shortcodes?: unknown[] }): EmojiPickerData;
export function loadEmojiPickerData(options?: { locale?: string; url?: string; shortcodes?: EmojiPickerShortcodePreset | EmojiPickerShortcodePreset[] | false }): Promise<EmojiPickerData>;
/** Loads emoji data for a custom surface; the result reads reactively. */
export function useEmojiPickerData(options?: UseEmojiPickerDataOptions | (() => UseEmojiPickerDataOptions)): EmojiPickerDataState;
export function searchEmojis(emojis: EmojiPickerEmoji[], query: string, options?: { limit?: number }): EmojiPickerEmoji[];
export function getEmojiValue(emoji: EmojiPickerEmoji, skinTone?: EmojiPickerSkinTone): string;
export function isEmojiValue(emoji: EmojiPickerEmoji, value: string): boolean;
export function findEmoji(emojis: EmojiPickerEmoji[], value: string | null | undefined): EmojiPickerEmoji | undefined;
