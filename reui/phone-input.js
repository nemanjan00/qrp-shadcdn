/**
 * reui/phone-input.js — PhoneInput: a country picker (searchable list with
 * flags and calling codes) joined to a `type="tel"` input that formats as you
 * type and yields an E.164 value.
 *
 *   PhoneInput({ defaultCountry: "NL", placeholder: "Enter phone number", onChange: (value) => … })
 *
 * `value` (E.164 string, thunk, or `[state, "key"]`), `defaultValue`,
 * `onValueChange(value)` ("" when empty; `onChange` is kept as an alias, the
 * react-phone-number-input name), `defaultCountry`, `variant: "sm" | "default" | "lg"`, `disabled`,
 * `readOnly`, `international`, `countries`, `labels`, `flags`, `flagUrl`,
 * `addInternationalOption`, `countryCallingCodeEditable`, `limitMaxLength`,
 * `focusInputOnCountrySelection`, `initialValueFormat`, `onCountryChange`,
 * `popupClassName`, `scrollAreaClassName`. Other props go to the tel input.
 *
 * Ported from ReUI (https://reui.io/docs/components/phone-input, MIT,
 * Keenthemes). The phone logic follows react-phone-number-input (MIT,
 * catamphetamine) on libphonenumber-js, an optional peer dependency; country
 * names are its English labels. Flags load from `flagUrl` (country-flag-icons'
 * CDN, react-phone-number-input's own default) unless `flags` supplies them.
 */

import { el, state, effect, untracked, list, when, batch } from "@nemanjan00/qrp";
import parsePhoneNumber, { AsYouType, Metadata, getCountries, getCountryCallingCode, isSupportedCountry, parseIncompletePhoneNumber, formatIncompletePhoneNumber } from "libphonenumber-js";
import { parseArgs, pick, cn, read, uid, controllable } from "../utils/index.js";
import { layerWhen } from "../utils/layer.js";
import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { ScrollArea } from "../components/scroll-area.js";
import { ComboboxContent, ComboboxInput, ComboboxSeparator, ComboboxEmpty, ComboboxList, ComboboxItem } from "../components/combobox.js";
import { GlobeIcon, CheckIcon } from "../icons/index.js";

export const PHONE_INPUT_FLAG_URL = "https://purecatamphetamine.github.io/country-flag-icons/3x2/{XX}.svg";
const SVG_NS = "http://www.w3.org/2000/svg";
const HIDDEN_INPUT_STYLE = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: 0px; position: fixed; top: 0px; left: 0px;";
// Base UI's positioner CSS variables, fed from the ones qrp's `anchored` sets.
const POSITIONER_VARS = "--anchor-width: var(--qrp-anchor-width); --anchor-height: var(--qrp-anchor-height); --available-width: var(--qrp-available-width); --available-height: var(--qrp-available-height); --transform-origin: var(--qrp-transform-origin);";

/** English country names (react-phone-number-input's `locale/en.json`). */
export const PHONE_INPUT_COUNTRY_LABELS = Object.freeze({
	AC: "Ascension Island",
	AD: "Andorra",
	AE: "United Arab Emirates",
	AF: "Afghanistan",
	AG: "Antigua and Barbuda",
	AI: "Anguilla",
	AL: "Albania",
	AM: "Armenia",
	AO: "Angola",
	AR: "Argentina",
	AS: "American Samoa",
	AT: "Austria",
	AU: "Australia",
	AW: "Aruba",
	AX: "Åland Islands",
	AZ: "Azerbaijan",
	BA: "Bosnia and Herzegovina",
	BB: "Barbados",
	BD: "Bangladesh",
	BE: "Belgium",
	BF: "Burkina Faso",
	BG: "Bulgaria",
	BH: "Bahrain",
	BI: "Burundi",
	BJ: "Benin",
	BL: "Saint Barthélemy",
	BM: "Bermuda",
	BN: "Brunei Darussalam",
	BO: "Bolivia",
	BQ: "Bonaire, Sint Eustatius and Saba",
	BR: "Brazil",
	BS: "Bahamas",
	BT: "Bhutan",
	BW: "Botswana",
	BY: "Belarus",
	BZ: "Belize",
	CA: "Canada",
	CC: "Cocos (Keeling) Islands",
	CD: "Congo, Democratic Republic of the",
	CF: "Central African Republic",
	CG: "Congo",
	CH: "Switzerland",
	CI: "Cote d'Ivoire",
	CK: "Cook Islands",
	CL: "Chile",
	CM: "Cameroon",
	CN: "China",
	CO: "Colombia",
	CR: "Costa Rica",
	CU: "Cuba",
	CV: "Cape Verde",
	CW: "Curaçao",
	CX: "Christmas Island",
	CY: "Cyprus",
	CZ: "Czech Republic",
	DE: "Germany",
	DJ: "Djibouti",
	DK: "Denmark",
	DM: "Dominica",
	DO: "Dominican Republic",
	DZ: "Algeria",
	EC: "Ecuador",
	EE: "Estonia",
	EG: "Egypt",
	EH: "Western Sahara",
	ER: "Eritrea",
	ES: "Spain",
	ET: "Ethiopia",
	FI: "Finland",
	FJ: "Fiji",
	FK: "Falkland Islands",
	FM: "Federated States of Micronesia",
	FO: "Faroe Islands",
	FR: "France",
	GA: "Gabon",
	GB: "United Kingdom",
	GD: "Grenada",
	GE: "Georgia",
	GF: "French Guiana",
	GG: "Guernsey",
	GH: "Ghana",
	GI: "Gibraltar",
	GL: "Greenland",
	GM: "Gambia",
	GN: "Guinea",
	GP: "Guadeloupe",
	GQ: "Equatorial Guinea",
	GR: "Greece",
	GT: "Guatemala",
	GU: "Guam",
	GW: "Guinea-Bissau",
	GY: "Guyana",
	HK: "Hong Kong",
	HN: "Honduras",
	HR: "Croatia",
	HT: "Haiti",
	HU: "Hungary",
	ID: "Indonesia",
	IE: "Ireland",
	IL: "Israel",
	IM: "Isle of Man",
	IN: "India",
	IO: "British Indian Ocean Territory",
	IQ: "Iraq",
	IR: "Iran",
	IS: "Iceland",
	IT: "Italy",
	JE: "Jersey",
	JM: "Jamaica",
	JO: "Jordan",
	JP: "Japan",
	KE: "Kenya",
	KG: "Kyrgyzstan",
	KH: "Cambodia",
	KI: "Kiribati",
	KM: "Comoros",
	KN: "Saint Kitts and Nevis",
	KP: "North Korea",
	KR: "South Korea",
	KW: "Kuwait",
	KY: "Cayman Islands",
	KZ: "Kazakhstan",
	LA: "Laos",
	LB: "Lebanon",
	LC: "Saint Lucia",
	LI: "Liechtenstein",
	LK: "Sri Lanka",
	LR: "Liberia",
	LS: "Lesotho",
	LT: "Lithuania",
	LU: "Luxembourg",
	LV: "Latvia",
	LY: "Libya",
	MA: "Morocco",
	MC: "Monaco",
	MD: "Moldova",
	ME: "Montenegro",
	MF: "Saint Martin (French Part)",
	MG: "Madagascar",
	MH: "Marshall Islands",
	MK: "North Macedonia",
	ML: "Mali",
	MM: "Myanmar",
	MN: "Mongolia",
	MO: "Macao",
	MP: "Northern Mariana Islands",
	MQ: "Martinique",
	MR: "Mauritania",
	MS: "Montserrat",
	MT: "Malta",
	MU: "Mauritius",
	MV: "Maldives",
	MW: "Malawi",
	MX: "Mexico",
	MY: "Malaysia",
	MZ: "Mozambique",
	NA: "Namibia",
	NC: "New Caledonia",
	NE: "Niger",
	NF: "Norfolk Island",
	NG: "Nigeria",
	NI: "Nicaragua",
	NL: "Netherlands",
	NO: "Norway",
	NP: "Nepal",
	NR: "Nauru",
	NU: "Niue",
	NZ: "New Zealand",
	OM: "Oman",
	PA: "Panama",
	PE: "Peru",
	PF: "French Polynesia",
	PG: "Papua New Guinea",
	PH: "Philippines",
	PK: "Pakistan",
	PL: "Poland",
	PM: "Saint Pierre and Miquelon",
	PR: "Puerto Rico",
	PS: "Palestine",
	PT: "Portugal",
	PW: "Palau",
	PY: "Paraguay",
	QA: "Qatar",
	RE: "Reunion",
	RO: "Romania",
	RS: "Serbia",
	RU: "Russia",
	RW: "Rwanda",
	SA: "Saudi Arabia",
	SB: "Solomon Islands",
	SC: "Seychelles",
	SD: "Sudan",
	SE: "Sweden",
	SG: "Singapore",
	SH: "Saint Helena",
	SI: "Slovenia",
	SJ: "Svalbard and Jan Mayen",
	SK: "Slovakia",
	SL: "Sierra Leone",
	SM: "San Marino",
	SN: "Senegal",
	SO: "Somalia",
	SR: "Suriname",
	SS: "South Sudan",
	ST: "Sao Tome and Principe",
	SV: "El Salvador",
	SX: "Sint Maarten",
	SY: "Syria",
	SZ: "Swaziland",
	TA: "Tristan da Cunha",
	TC: "Turks and Caicos Islands",
	TD: "Chad",
	TG: "Togo",
	TH: "Thailand",
	TJ: "Tajikistan",
	TK: "Tokelau",
	TL: "Timor-Leste",
	TM: "Turkmenistan",
	TN: "Tunisia",
	TO: "Tonga",
	TR: "Turkey",
	TT: "Trinidad and Tobago",
	TV: "Tuvalu",
	TW: "Taiwan",
	TZ: "Tanzania",
	UA: "Ukraine",
	UG: "Uganda",
	US: "United States",
	UY: "Uruguay",
	UZ: "Uzbekistan",
	VA: "Holy See (Vatican City State)",
	VC: "Saint Vincent and the Grenadines",
	VE: "Venezuela",
	VG: "Virgin Islands, British",
	VI: "Virgin Islands, U.S.",
	VN: "Vietnam",
	VU: "Vanuatu",
	WF: "Wallis and Futuna",
	WS: "Samoa",
	XK: "Kosovo",
	YE: "Yemen",
	YT: "Mayotte",
	ZA: "South Africa",
	ZM: "Zambia",
	ZW: "Zimbabwe",
	ZZ: "International"
});

// --- phone logic (react-phone-number-input's phoneInputHelpers) --------------

const prefixOf = (country) => `+${getCountryCallingCode(country)}`;

const couldBelongToCountry = (number, country) => {
	const prefix = prefixOf(country);
	const length = Math.min(number.length, prefix.length);

	return number.slice(0, length) === prefix.slice(0, length);
};

const nationalSignificantDigits = (number, country) => {
	const formatter = new AsYouType(country);

	formatter.input(number);

	const phoneNumber = formatter.getNumber();

	return phoneNumber && phoneNumber.nationalNumber;
};

/** E.164 for (possibly partial) phone digits; undefined when there is none. */
const e164 = (number, country) => {
	if(!number) {
		return undefined;
	}

	if(number[0] === "+") {
		if(number === "+") {
			return undefined;
		}

		const formatter = new AsYouType(country);

		formatter.input(number);

		return formatter.getNumberValue();
	}

	if(!country) {
		return undefined;
	}

	return prefixOf(country) + (nationalSignificantDigits(number, country) || "");
};

const maxNumberLength = (country) => {
	const metadata = new Metadata();

	metadata.selectNumberingPlan(country);

	const lengths = metadata.numberingPlan.possibleLengths();

	return lengths[lengths.length - 1];
};

const trimNumber = (number, country) => {
	const nsn = nationalSignificantDigits(number, country);
	const overflow = nsn ? nsn.length - maxNumberLength(country) : 0;

	return overflow > 0 ? number.slice(0, number.length - overflow) : number;
};

const countryOfPartial = (number) => {
	const formatter = new AsYouType();

	formatter.input(number);

	return formatter.getCountry();
};

const stripCallingCode = (number, country) => {
	const prefix = prefixOf(country);

	if(number.length < prefix.length) {
		return "";
	}

	return number.indexOf(prefix) === 0 ? number.slice(prefix.length) : "";
};

const toNationalDigits = (input, country) => {
	if(input.indexOf(prefixOf(country)) !== 0) {
		return input.replace(/\D/g, "");
	}

	const formatter = new AsYouType(country);

	formatter.input(input);

	const phoneNumber = formatter.getNumber();

	return phoneNumber ? phoneNumber.formatNational().replace(/\D/g, "") : "";
};

/**
 * The country a partial E.164 number belongs to, keeping the user's or the
 * default country when the digits still fit it.
 */
const countryForPartial = (partial, options) => {
	if(partial === "+") {
		return options.country;
	}

	const derived = countryOfPartial(partial);

	if(derived) {
		return !options.countries || options.countries.includes(derived) ? derived : undefined;
	}

	if(options.country) {
		if(couldBelongToCountry(partial, options.country)) {
			if(options.latest && couldBelongToCountry(partial, options.latest)) {
				return options.latest;
			}

			if(options.defaultCountry && couldBelongToCountry(partial, options.defaultCountry)) {
				return options.defaultCountry;
			}
		}

		if(!options.required) {
			return undefined;
		}
	}

	return options.country;
};

const digitsForNewCountry = (digits, prevCountry, newCountry, national) => {
	if(prevCountry === newCountry) {
		return digits;
	}

	if(!digits) {
		return !national && newCountry ? prefixOf(newCountry) : "";
	}

	if(newCountry) {
		if(digits[0] === "+") {
			if(national) {
				return digits.indexOf(prefixOf(newCountry)) === 0 ? stripCallingCode(digits, newCountry) : "";
			}

			return digits.indexOf(prefixOf(newCountry)) === 0 ? digits : prefixOf(newCountry);
		}

		return digits;
	}

	return digits[0] === "+" ? digits : (e164(digits, prevCountry) || "");
};

const initialDigits = (options) => {
	const phoneNumber = options.phoneNumber;

	if((options.international === false || options.national) && phoneNumber && phoneNumber.country) {
		return phoneNumber.formatNational().replace(/\D/g, "");
	}

	if(!options.value && options.international && options.defaultCountry) {
		return prefixOf(options.defaultCountry);
	}

	return options.value || "";
};

/**
 * New phone digits typed → `{ phoneDigits, country, value }`.
 *
 * @param {string} typed digits with an optional leading "+"
 * @param {object} options state and props the change depends on
 * @returns {{ phoneDigits: string, country: string|undefined, value: string|undefined }}
 */
const onDigitsChange = (typed, options) => {
	const callingCodeLocked = options.international && options.countryCallingCodeEditable === false;

	if(callingCodeLocked && options.country) {
		const prefix = prefixOf(options.country);

		if(typed.indexOf(prefix) !== 0) {
			const national = typed && typed[0] !== "+";
			const phoneDigits = national ? prefix + typed : prefix;

			return { phoneDigits, value: national ? e164(phoneDigits, options.country) : undefined, country: options.country };
		}
	}

	const asNational = options.international === false && options.country && typed && typed[0] === "+"
		? toNationalDigits(typed, options.country)
		: typed;
	const trimmed = asNational && options.country && options.limitMaxLength ? trimNumber(asNational, options.country) : asNational;
	const phoneDigits = trimmed && trimmed[0] !== "+" && (!options.country || options.international) ? `+${trimmed}` : trimmed;

	const countryAfterErase = (() => {
		if(!phoneDigits && options.prevPhoneDigits && options.prevPhoneDigits[0] === "+") {
			return options.international ? undefined : options.defaultCountry;
		}

		if(phoneDigits === "+" && options.prevPhoneDigits && options.prevPhoneDigits[0] === "+" && options.prevPhoneDigits.length > 1) {
			return undefined;
		}

		return options.country;
	})();

	const value = (() => {
		if(!phoneDigits) {
			return undefined;
		}

		if(phoneDigits[0] === "+" && (phoneDigits === "+" || (countryAfterErase && prefixOf(countryAfterErase).indexOf(phoneDigits) === 0))) {
			return undefined;
		}

		return e164(phoneDigits, countryAfterErase);
	})();

	const derived = value
		? countryForPartial(value, {
			country: countryAfterErase,
			countries: options.countries,
			defaultCountry: options.defaultCountry,
			latest: options.latest,
			required: false
		})
		: countryAfterErase;

	const renational = value && options.international === false && derived && phoneDigits && phoneDigits[0] === "+";
	const finalDigits = renational ? toNationalDigits(phoneDigits, derived) : phoneDigits;
	const finalValue = renational ? e164(finalDigits, derived) : value;
	const finalCountry = !derived && options.countryRequired ? (options.defaultCountry || options.anyCountry()) : derived;

	return { phoneDigits: finalDigits || "", country: finalCountry, value: finalValue };
};

const formatDigits = (prefix, digits, country) => {
	const formatted = formatIncompletePhoneNumber(prefix + digits, country);

	if(!prefix) {
		return formatted;
	}

	const rest = formatted.slice(prefix.length);

	return rest[0] === " " ? rest.slice(1) : rest;
};

// --- flags --------------------------------------------------------------------

/**
 * The flag drawn for a country: `flags[country]` when given (a function
 * returning an <svg>), else an <svg> showing `flagUrl` for that country.
 */
const flagNode = (country, title, flags, flagUrl) => {
	if(flags && typeof flags[country] === "function") {
		return flags[country](title);
	}

	if(flags) {
		return null;
	}

	const svg = document.createElementNS(SVG_NS, "svg");
	const name = document.createElementNS(SVG_NS, "title");
	const image = document.createElementNS(SVG_NS, "image");

	svg.setAttribute("xmlns", SVG_NS);
	svg.setAttribute("viewBox", "0 0 513 342");
	name.textContent = title || country;
	image.setAttribute("href", flagUrl.replace("{XX}", country).replace("{xx}", country.toLowerCase()));
	image.setAttribute("width", "513");
	image.setAttribute("height", "342");
	image.setAttribute("preserveAspectRatio", "none");
	svg.append(name, image);

	return svg;
};

const FlagComponent = (country, countryName, flags, flagUrl) => el("span", {
	class: "flex h-4 w-4 items-center justify-center [&_svg:not([class*='size-'])]:size-full! [&_svg:not([class*='size-'])]:rounded-[5px]"
}, (country && flagNode(country, countryName, flags, flagUrl)) || GlobeIcon({ class: "size-4 opacity-60" }));

// --- the component ------------------------------------------------------------

const OWN_PROPS = [
	"class", "variant", "popupClassName", "scrollAreaClassName", "value", "bind", "defaultValue", "onValueChange", "onChange", "defaultCountry",
	"disabled", "readOnly", "readonly", "international", "countries", "labels", "flags", "flagUrl", "addInternationalOption",
	"countryCallingCodeEditable", "limitMaxLength", "focusInputOnCountrySelection", "initialValueFormat",
	"displayInitialValueAsLocalNumber", "onCountryChange", "style", "autocomplete", "autoComplete"
];

const setFlag = (node, name, on) => {
	if(on) {
		node.setAttribute(name, "");
	} else {
		node.removeAttribute(name);
	}
};

/**
 * @param {object} [props] tel-input props plus:
 * @param {string|Function|Array} [props.value] E.164 value, thunk, or [state, key]
 * @param {string} [props.defaultValue] initial E.164 value when uncontrolled
 * @param {Function} [props.onValueChange] (value) => void — E.164, or "" when empty
 * @param {Function} [props.onChange] alias of onValueChange (react-phone-number-input's name)
 * @param {string} [props.defaultCountry] two-letter code, e.g. "US"
 * @param {("sm"|"default"|"lg")} [props.variant]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.readOnly]
 * @param {boolean} [props.international] force (true) or forbid (false) the international format
 * @param {string[]} [props.countries] limit the selectable countries
 * @param {object} [props.labels] country code → name (default English)
 * @param {object} [props.flags] country code → (title) => <svg>; skips the flag CDN
 * @param {string} [props.flagUrl] flag image URL with {XX} for the code
 * @param {boolean} [props.addInternationalOption] allow no country (default true)
 * @param {boolean} [props.countryCallingCodeEditable] default true
 * @param {boolean} [props.limitMaxLength]
 * @param {boolean} [props.focusInputOnCountrySelection] default true
 * @param {("national")} [props.initialValueFormat]
 * @param {Function} [props.onCountryChange] (country) => void
 * @param {string} [props.popupClassName] classes for the country popup
 * @param {string} [props.scrollAreaClassName] classes for the country list's scroll area
 * @returns {HTMLElement}
 */
export const PhoneInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, OWN_PROPS);
	const size = own.variant || "default";
	const labels = Object.assign({}, PHONE_INPUT_COUNTRY_LABELS, own.labels || {});
	const flagUrl = own.flagUrl || PHONE_INPUT_FLAG_URL;
	const addInternational = own.addInternationalOption !== false;
	const focusOnSelect = own.focusInputOnCountrySelection !== false;
	const national = Boolean(own.displayInitialValueAsLocalNumber) || own.initialValueFormat === "national";
	const disabled = () => Boolean(read(own.disabled));
	const readOnly = () => Boolean(read(own.readOnly)) || Boolean(read(own.readonly));
	const supported = (own.countries || []).filter((country) => isSupportedCountry(country));
	const countries = supported.length ? supported : getCountries();
	const defaultCountry = own.defaultCountry && isSupportedCountry(own.defaultCountry) ? own.defaultCountry : undefined;
	const invalid = rest["aria-invalid"];

	const options = countries
		.map((country) => ({ value: country, label: labels[country] || country }))
		.sort((a, b) => a.label.localeCompare(b.label));
	const anyCountry = () => options[0].value;

	const model = controllable(own.bind || own.value, own.defaultValue, (value) => {
		[own.onValueChange, own.onChange].filter(Boolean).forEach((callback) => callback(value));
	});
	const external = () => model.get() || undefined;

	const preselected = (value, phoneNumber) => {
		const fromNumber = phoneNumber && phoneNumber.country;
		const picked = fromNumber || (defaultCountry && (!value || couldBelongToCountry(value, defaultCountry)) ? defaultCountry : undefined);
		const allowed = picked && countries.includes(picked) ? picked : undefined;

		return !allowed && !addInternational ? anyCountry() : allowed;
	};

	const initialValue = untracked(external);
	const initialNumber = parsePhoneNumber(initialValue || "");
	const st = state({
		country: preselected(initialValue, initialNumber),
		phoneDigits: initialDigits({ value: initialValue, phoneNumber: initialNumber, defaultCountry, international: own.international, national }),
		value: initialValue,
		latest: undefined,
		userSelected: false,
		focused: false,
		open: false,
		mounted: false,
		search: "",
		highlighted: null
	});

	const emit = (value) => model.set(value || "");

	// An outside value change resets the input, like the library's
	// getDerivedStateFromProps (a value the input just emitted is ignored).
	const seen = { external: initialValue, country: undefined };

	effect(() => {
		const next = external();

		untracked(() => {
			if(next === seen.external || next === st.value) {
				seen.external = next;
				return;
			}

			seen.external = next;

			const phoneNumber = next ? parsePhoneNumber(next) : undefined;
			const parsedCountry = (() => {
				if(!next) {
					return undefined;
				}

				if(phoneNumber && phoneNumber.country) {
					return countries.includes(phoneNumber.country) ? phoneNumber.country : undefined;
				}

				const partial = countryForPartial(next, { country: undefined, countries });

				return partial || (defaultCountry && next.indexOf(prefixOf(defaultCountry)) === 0 ? defaultCountry : undefined);
			})();
			const keepLatest = next && st.latest && (parsedCountry ? st.latest === parsedCountry : couldBelongToCountry(next, st.latest));

			batch(() => {
				st.phoneDigits = initialDigits({ value: next, phoneNumber, defaultCountry, international: own.international, national });
				st.value = next;
				st.country = next ? (parsedCountry || (keepLatest ? st.latest : undefined)) : defaultCountry;

				if(!keepLatest) {
					st.latest = undefined;
				}

				if(!next) {
					st.userSelected = false;
				}
			});
		});
	});

	seen.country = untracked(() => st.country);

	effect(() => {
		const country = st.country;

		if(own.onCountryChange && country !== seen.country) {
			seen.country = country;
			untracked(() => own.onCountryChange(country));
		}
	});

	const onDigits = (typed) => {
		const next = onDigitsChange(typed, {
			prevPhoneDigits: st.phoneDigits,
			country: st.country,
			countryRequired: !addInternational,
			defaultCountry,
			latest: st.latest,
			anyCountry,
			countries,
			international: own.international,
			limitMaxLength: own.limitMaxLength,
			countryCallingCodeEditable: own.countryCallingCodeEditable
		});

		batch(() => {
			st.phoneDigits = next.phoneDigits;
			st.value = next.value;
			st.country = next.country;

			if(st.latest && next.value && !couldBelongToCountry(next.value, st.latest)) {
				st.latest = undefined;
			}
		});

		emit(next.value);
	};

	const onCountry = (country) => {
		const phoneDigits = digitsForNewCountry(st.phoneDigits, st.country, country, !own.international);
		const value = e164(phoneDigits, country);

		batch(() => {
			st.country = country;
			st.latest = country;
			st.userSelected = true;
			st.phoneDigits = phoneDigits;
			st.value = value;
		});

		emit(value);
	};

	// --- the tel input (react-phone-number-input's InputBasic) ---

	const inputFormat = (() => {
		if(own.international === true) {
			return "INTERNATIONAL";
		}

		return own.international === false ? "NATIONAL" : "INTERNATIONAL_OR_NATIONAL";
	})();
	const formatted = () => formatDigits("", st.phoneDigits, st.country);

	const tel = Input(Object.assign({ autocomplete: own.autoComplete || own.autocomplete || "tel" }, rest, {
		type: "tel",
		disabled,
		readonly: readOnly,
		"data-disabled": () => (disabled() ? "" : null),
		class: cn("ring-none! rounded-s-none outline-none! focus:z-1", size === "sm" && "h-7", size === "lg" && "h-9", "PhoneInputInput")
	}));

	effect(() => {
		const text = formatted();

		if(tel.value !== text) {
			tel.value = text;
		}
	});

	tel.addEventListener("input", () => {
		const typed = parseIncompletePhoneNumber(tel.value);
		const sameDigits = typed === st.phoneDigits && formatDigits("", typed, st.country).indexOf(tel.value) === 0;
		const next = sameDigits ? typed.slice(0, -1) : typed;

		onDigits(next);

		// A rejected edit (letters) leaves the digits unchanged: restore the text.
		if(tel.value !== formatted()) {
			tel.value = formatted();
		}
	});

	tel.addEventListener("keydown", (event) => {
		if(event.key === "Backspace" && inputFormat === "INTERNATIONAL" && tel.selectionStart === 1) {
			event.preventDefault();
		}
	});

	tel.addEventListener("focus", () => {
		st.focused = true;
	});

	tel.addEventListener("blur", () => {
		st.focused = false;
	});

	// --- the country select (ReUI's CountrySelect on a Combobox) ---
	// TODO(qrp-shadcdn): components/combobox.js has no mode with a button
	// trigger and the search input inside the popup (Base UI's pattern), so
	// the stock parts below are wired by hand: open/close, filtering,
	// highlight, aria-activedescendant, Escape. That mode would remove this.

	const listId = uid("phone-input-list");
	const rowId = (country) => `${listId}-${country}`;
	const query = () => st.search.toLowerCase();
	const filtered = () => options.filter((option) => option.value && option.label.toLowerCase().includes(query()));
	const selectedLabel = () => {
		const match = filtered().find((option) => option.value === st.country);

		return match ? match.label : (st.country || "");
	};

	const trigger = Button({
		variant: "outline",
		size,
		disabled,
		class: cn("rounded-s-md rounded-e-none flex gap-1 border-e-0 px-2.5 py-0 leading-none hover:bg-transparent focus:z-10 data-pressed:bg-transparent", () => disabled() && "opacity-50")
	}, el("span", { class: "sr-only" }, selectedLabel), () => FlagComponent(st.country, st.country, own.flags, flagUrl));

	trigger.id = uid("phone-input-trigger");
	trigger.setAttribute("data-slot", "combobox-trigger");
	trigger.setAttribute("role", "combobox");
	trigger.setAttribute("aria-haspopup", "dialog");
	trigger.removeAttribute("data-variant");
	trigger.removeAttribute("data-size");

	const hidden = el("input", {
		"aria-hidden": "true",
		tabindex: "-1",
		id: uid("phone-input-country"),
		style: HIDDEN_INPUT_STYLE
	});

	effect(() => {
		hidden.value = st.country || "";
	});

	const search = ComboboxInput({
		placeholder: "e.g. United States",
		showTrigger: false,
		class: "border-input focus-visible:border-border rounded-none border-0 px-0 py-2.5 shadow-none ring-0! outline-none! focus-visible:ring-0 focus-visible:ring-offset-0"
	});
	const searchInput = search.querySelector("input");

	searchInput.removeAttribute("type");
	searchInput.id = uid("phone-input-search");
	searchInput.setAttribute("aria-controls", listId);
	searchInput.setAttribute("aria-haspopup", "listbox");
	searchInput.setAttribute("aria-expanded", "true");
	searchInput.setAttribute("data-state", "open");

	const separator = ComboboxSeparator();

	separator.setAttribute("role", "presentation");
	separator.setAttribute("data-orientation", "horizontal");

	const empty = ComboboxEmpty({ class: "px-4 py-2.5 text-sm", role: "status", "aria-live": "polite", "aria-atomic": "true" },
		when(() => filtered().length === 0, () => "No country found."));

	const indicator = () => el("span", {
		"aria-hidden": "true",
		"data-selected": "",
		class: "pointer-events-none absolute right-2 flex size-4 items-center justify-center"
	}, CheckIcon({ class: "pointer-events-none" }));

	const row = (option) => {
		const item = ComboboxItem({
			value: option.value,
			id: rowId(option.value),
			class: "flex items-center gap-2",
			"aria-selected": () => String(st.country === option.value),
			"data-selected": () => (st.country === option.value ? "" : null),
			"data-highlighted": () => (st.highlighted === option.value ? "" : null)
		},
		FlagComponent(option.value, option.label, own.flags, flagUrl),
		el("span", { class: "flex-1 text-sm" }, option.label),
		el("span", { class: "text-foreground/50 text-sm" }, `+${getCountryCallingCode(option.value)}`),
		when(() => st.country === option.value, indicator));
		const stock = item.querySelector("[data-slot=combobox-item-indicator]");

		if(stock) {
			stock.remove();
		}

		item.setAttribute("data-value", option.value);

		return item;
	};

	const scrollArea = ScrollArea({
		class: cn("size-full min-h-0 **:data-[slot=scroll-area-scrollbar]:m-0 [&_[data-slot=scroll-area-viewport]]:h-full [&_[data-slot=scroll-area-viewport]]:overscroll-contain", own.scrollAreaClassName)
	}, list(() => (st.mounted ? filtered() : []), (option) => option.value, row));
	const viewport = scrollArea.querySelector("[data-slot=scroll-area-viewport]");

	const listNode = ComboboxList({ class: "p-0", id: listId, role: "listbox", tabindex: "-1" },
		when(() => filtered().length > 0, () => el("div", { class: "relative flex max-h-[inherit]" },
			el("div", { class: "p-1 flex max-h-[inherit] w-full scroll-pt-2 scroll-pb-2 flex-col overscroll-contain" }, scrollArea))));

	const popup = ComboboxContent({
		class: cn("w-xs *:data-[slot=input-group]:bg-transparent", own.popupClassName),
		id: uid("phone-input-popup"),
		role: "dialog",
		tabindex: "-1",
		"data-side": "bottom",
		"data-align": "start"
	}, search, separator, empty, listNode);

	const positioner = el("div", { role: "presentation", class: "isolate z-50", style: POSITIONER_VARS, "data-side": "bottom", "data-align": "start" }, popup);

	// Base UI marks an empty result on the popup and the list.
	effect(() => {
		const none = filtered().length === 0;

		setFlag(popup, "data-empty", none);
		setFlag(listNode, "data-empty", none);
	});

	// The viewport is a tab stop only while it scrolls.
	effect(() => {
		filtered();

		if(untracked(() => st.mounted)) {
			requestAnimationFrame(() => {
				viewport.setAttribute("tabindex", viewport.scrollHeight > viewport.clientHeight ? "0" : "-1");
			});
		}
	});

	effect(() => {
		const highlighted = st.highlighted;

		[searchInput, listNode].forEach((node) => {
			if(highlighted) {
				node.setAttribute("aria-activedescendant", rowId(highlighted));
			} else {
				node.removeAttribute("aria-activedescendant");
			}
		});

		const target = highlighted ? popup.querySelector(`[data-value="${highlighted}"]`) : null;

		if(target && target.scrollIntoView) {
			target.scrollIntoView({ block: "nearest" });
		}
	});

	effect(() => {
		const isOpen = st.open;

		trigger.setAttribute("aria-expanded", String(isOpen));
		// Base UI's trigger carries no state while closed, only data-popup-open.
		setFlag(trigger, "data-popup-open", isOpen);
		setFlag(trigger, "data-pressed", isOpen);

		if(isOpen) {
			trigger.setAttribute("aria-controls", popup.id);
		} else {
			trigger.removeAttribute("aria-controls");
		}
	});

	const setOpen = (value) => {
		if(value && (disabled() || st.open)) {
			return;
		}

		batch(() => {
			if(value) {
				st.mounted = true;
			}

			st.open = value;
			st.highlighted = null;
		});
	};

	const select = (country) => {
		setOpen(false);

		if(country) {
			onCountry(country);
		}

		if(focusOnSelect) {
			tel.focus();
		}
	};

	trigger.addEventListener("click", () => setOpen(!st.open));
	trigger.addEventListener("keydown", (event) => {
		if(event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			setOpen(true);
		}
	});

	searchInput.addEventListener("input", () => {
		batch(() => {
			st.search = searchInput.value;
			st.highlighted = null;
		});
	});

	// Arrow keys walk the rows and loop back through the input (no highlight).
	searchInput.addEventListener("keydown", (event) => {
		if(event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();

			const codes = filtered().map((option) => option.value);
			const index = codes.indexOf(st.highlighted);
			const step = event.key === "ArrowDown" ? 1 : -1;
			const next = (() => {
				if(index === -1) {
					return step > 0 ? 0 : codes.length - 1;
				}

				return index + step;
			})();

			st.highlighted = next >= 0 && next < codes.length ? codes[next] : null;
			return;
		}

		if(event.key === "Enter" && st.highlighted) {
			event.preventDefault();
			select(st.highlighted);
		}
	});

	popup.addEventListener("pointerdown", (event) => {
		if(event.target.closest("[data-slot=combobox-item]")) {
			event.preventDefault();
		}
	});

	popup.addEventListener("pointermove", (event) => {
		const item = event.target.closest("[data-slot=combobox-item]");

		if(item && item.getAttribute("data-value") !== st.highlighted) {
			st.highlighted = item.getAttribute("data-value");
		}
	});

	popup.addEventListener("click", (event) => {
		const item = event.target.closest("[data-slot=combobox-item]");

		if(item) {
			select(item.getAttribute("data-value"));
		}
	});

	layerWhen({ get: () => st.open, set: setOpen }, () => ({
		content: positioner,
		inside: [trigger],
		owner: trigger,
		modal: false,
		focus: false,
		onDismiss: (reason) => {
			setOpen(false);

			if(reason === "escape") {
				trigger.focus();
			}
		},
		anchor: { reference: trigger, side: "bottom", align: "start", sideOffset: 6 }
	}), () => {
		popup.setAttribute("data-open", "");
		popup.removeAttribute("data-closed");
		popup.setAttribute("data-state", "open");
		searchInput.focus();
	});

	effect(() => {
		if(!st.open) {
			popup.removeAttribute("data-open");
			popup.setAttribute("data-closed", "");
			popup.setAttribute("data-state", "closed");
		}
	});

	const root = el("div", {
		class: cn(
			"flex",
			() => Boolean(read(invalid)) && String(read(invalid)) !== "false" && "[&_*[data-slot=combobox-trigger]]:border-destructive [&_*[data-slot=combobox-trigger]]:ring-destructive/50",
			own.class,
			"PhoneInput",
			() => ({ "PhoneInput--focus": st.focused, "PhoneInput--disabled": disabled(), "PhoneInput--readOnly": readOnly() })
		)
	}, trigger, hidden, tel);

	if(own.style) {
		root.setAttribute("style", typeof own.style === "string" ? own.style : Object.entries(own.style).map(([key, value]) => `${key}: ${value}`).join("; "));
	}

	return root;
};
