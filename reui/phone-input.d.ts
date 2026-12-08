/** PhoneInput — country picker + formatted tel input (ReUI, MIT, Keenthemes). Needs libphonenumber-js. */

import type { BindTuple, Controllable, QsComponent } from "../index.js";

export type PhoneInputVariant = "sm" | "default" | "lg";

export interface PhoneInputProps {
	/** E.164 value (`"+12125551234"`): plain, thunk, or a `[state, key]` tuple (written on change). */
	value?: Controllable<string | undefined>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	/** Initial E.164 value when uncontrolled. */
	defaultValue?: string;
	/** Called with the E.164 value, or "" when empty. */
	onValueChange?: (value: string) => void;
	/** Two-letter country code selected when the value doesn't say. */
	defaultCountry?: string;
	variant?: PhoneInputVariant;
	disabled?: boolean | (() => boolean);
	readOnly?: boolean | (() => boolean);
	/** true: always "+<code> …"; false: always national format. */
	international?: boolean;
	/** Limit the selectable countries. */
	countries?: string[];
	/** Country code → name (default English names). */
	labels?: Record<string, string>;
	/** Country code → (title) => an <svg>. When given, no flag is fetched. */
	flags?: Record<string, (title: string) => SVGElement>;
	/** Flag image URL with `{XX}` for the country code. */
	flagUrl?: string;
	/** Allow no country (international numbers). Default true. */
	addInternationalOption?: boolean;
	countryCallingCodeEditable?: boolean;
	limitMaxLength?: boolean;
	/** Focus the tel input after picking a country. Default true. */
	focusInputOnCountrySelection?: boolean;
	initialValueFormat?: "national";
	onCountryChange?: (country: string | undefined) => void;
	/** Classes for the country popup. */
	popupClassName?: string;
	/** Classes for the country list's scroll area. */
	scrollAreaClassName?: string;
	placeholder?: string;
	name?: string;
}

/** Returns the wrapper `div.PhoneInput`; other props go to the tel input. */
export const PhoneInput: QsComponent<PhoneInputProps>;
/** Default flag source (country-flag-icons, 3x2). */
export const PHONE_INPUT_FLAG_URL: string;
/** English country names by two-letter code (`ZZ` is "International"). */
export const PHONE_INPUT_COUNTRY_LABELS: Readonly<Record<string, string>>;
