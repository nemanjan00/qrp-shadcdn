/**
 * reui/color-picker.js — Color Picker: a saturation area, hue, alpha and
 * channel sliders, a hue wheel, HEX/RGB/HSL/HSB/OKLCH fields, swatches and an
 * eye dropper, inline or in a popover.
 *
 *   ColorPicker({ value: [s, "color"], alpha: true, swatches: ["#ef4444", …] })
 *   ColorPicker({ defaultValue: "#0ea5e9" },
 *     ColorPickerInput(),
 *     ColorPickerContent())
 *   ColorPicker({ value: () => s.color, onValueChange: (v) => { s.color = v; } },
 *     ColorPickerPanel())
 *
 * `value` (string, thunk, or `[state, "key"]`), `defaultValue`,
 * `onValueChange` (every change, a drag included), `onValueCommit` (once an
 * interaction ends), `format`, `alpha`, `swatches`, `open`/`defaultOpen`/
 * `onOpenChange`, `disabled`, `readOnly`, `invalid`, `name`/`form`/`required`
 * for a native form. With no children the picker draws a trigger and a
 * popover. Parts find their picker through qrp context, so they can sit
 * anywhere inside it.
 * Ported from ReUI (https://reui.io/docs/components/color-picker, MIT, Keenthemes).
 */

import { el, state, derive, effect, list, when, onDispose } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, read, uid, controllable, fragmentOf } from "../utils/index.js";
import { Button } from "../components/button.js";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "../components/dropdown-menu.js";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "../components/input-group.js";
import { Popover, PopoverContent } from "../components/popover.js";
import { Separator } from "../components/separator.js";
import { ChevronDownIcon, PipetteIcon, CheckIcon, CopyIcon } from "../icons/index.js";

/* -------------------------------------------------------------------------- */
/*                                  Constants                                 */
/* -------------------------------------------------------------------------- */

const SPACE_CHANNELS = {
	rgb: ["red", "green", "blue"],
	hsl: ["hue", "saturation", "lightness"],
	hsv: ["hue", "saturation", "brightness"],
	oklch: ["lightness", "chroma", "hue"]
};

export const COLOR_PICKER_FORMATS = ["hex", "rgb", "hsl", "hsb", "oklch"];

const FORMAT_LABELS = {
	hex: "HEX",
	rgb: "RGB",
	hsl: "HSL",
	hsb: "HSB",
	oklch: "OKLCH"
};

/* -------------------------------------------------------------------------- */
/*                                 Color math                                 */
/* -------------------------------------------------------------------------- */

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const wrapHue = (hue) => ((hue % 360) + 360) % 360;

/* Trailing zeros dropped, and never "-0". */
const fixed = (value, digits) => String(Number(value.toFixed(digits)) + 0);

const rgbToHsv = ([red, green, blue], fallbackHue = 0) => {
	const r = red / 255;
	const g = green / 255;
	const b = blue / 255;
	const max = Math.max(r, g, b);
	const delta = max - Math.min(r, g, b);
	const hueOf = () => {
		if(max === r) {
			return ((g - b) / delta) % 6;
		}

		if(max === g) {
			return (b - r) / delta + 2;
		}

		return (r - g) / delta + 4;
	};
	const hue = delta > 1e-9 ? wrapHue(hueOf() * 60) : fallbackHue;

	return [hue, max === 0 ? 0 : (delta / max) * 100, max * 100];
};

const hsvToRgb = ([hue, saturation, brightness]) => {
	const s = saturation / 100;
	const v = brightness / 100;
	const channel = (n) => {
		const k = (n + hue / 60) % 6;

		return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
	};

	return [channel(5), channel(3), channel(1)];
};

/* HSL and HSB share a hue, carried over as is, so a gray keeps it. */
const hsvToHsl = ([hue, saturation, brightness]) => {
	const s = saturation / 100;
	const v = brightness / 100;
	const l = v * (1 - s / 2);
	const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);

	return [hue, sl * 100, l * 100];
};

const hslToHsv = ([hue, saturation, lightness]) => {
	const s = saturation / 100;
	const l = lightness / 100;
	const v = l + s * Math.min(l, 1 - l);

	return [hue, v === 0 ? 0 : 2 * (1 - l / v) * 100, v * 100];
};

const toLinear = (channel) => {
	const c = channel / 255;

	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (channel) => 255 * (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055);

/* OKLab by Björn Ottosson, the matrices CSS Color 4 uses. Linear sRGB in,
   unbounded, so a wide-gamut color converts without clipping. */
const linearToOklab = ([r, g, b]) => {
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	];
};

/* OKLab, or polar a and b, to OKLCH in the picker's units: L 0 to 100. */
const oklabToOklch = ([lightness, a, b], fallbackHue = 0) => {
	const chroma = Math.sqrt(a * a + b * b);
	const hue = chroma < 1e-4 ? fallbackHue : wrapHue((Math.atan2(b, a) * 180) / Math.PI);

	return [lightness * 100, chroma, hue];
};

const rgbToOklch = (rgb, fallbackHue = 0) => oklabToOklch(linearToOklab(rgb.map(toLinear)), fallbackHue);

const oklchToLinear = ([lightness, chroma, hue]) => {
	const angle = (hue * Math.PI) / 180;
	const L = lightness / 100;
	const a = chroma * Math.cos(angle);
	const b = chroma * Math.sin(angle);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;

	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
	];
};

const inSrgb = (linear) => linear.every((channel) => channel >= -1e-4 && channel <= 1 + 1e-4);

const clipLinear = (linear) => linear.map((channel) => clamp(channel, 0, 1));

/* How far a clipped color lands from the OKLCH it stands for, in OKLab. */
const clipError = (clipped, [lightness, chroma, hue]) => {
	const [l, a, b] = linearToOklab(clipped);
	const angle = (hue * Math.PI) / 180;

	return Math.hypot(l - lightness / 100, a - chroma * Math.cos(angle), b - chroma * Math.sin(angle));
};

/* CSS Color 4 gamut mapping: lower chroma at the same lightness and hue
   until clipping the rest moves the color less than a just-noticeable
   difference (0.02 in OKLab), then clip. */
const oklchToRgb = ([lightness, chroma, hue]) => {
	const encode = (linear) => linear.map((channel) => fromLinear(channel));

	if(lightness >= 100) {
		return [255, 255, 255];
	}

	if(lightness <= 0) {
		return [0, 0, 0];
	}

	const target = [lightness, Math.max(0, chroma), hue];
	const origin = oklchToLinear(target);

	if(inSrgb(origin)) {
		return encode(clipLinear(origin));
	}

	const clipped = clipLinear(origin);

	if(clipError(clipped, target) < 0.02) {
		return encode(clipped);
	}

	/* Bisects chroma: `low` stays in gamut until a clip lands within the
	   difference, after which it only marks a close-enough clip. */
	const bisect = (low, high, lowInGamut, last) => {
		if(high - low <= 1e-4) {
			return last;
		}

		const mid = (low + high) / 2;
		const current = [lightness, mid, hue];
		const linear = oklchToLinear(current);

		if(lowInGamut && inSrgb(linear)) {
			return bisect(mid, high, lowInGamut, last);
		}

		const next = clipLinear(linear);
		const error = clipError(next, current);

		if(error >= 0.02) {
			return bisect(low, mid, lowInGamut, next);
		}

		return 0.02 - error < 1e-4 ? next : bisect(mid, high, false, next);
	};

	return encode(bisect(0, target[1], true, clipped));
};

const toRgb = (color) => {
	const { space, channels } = color;

	if(space === "rgb") {
		return channels;
	}

	if(space === "hsv") {
		return hsvToRgb(channels);
	}

	if(space === "hsl") {
		return hsvToRgb(hslToHsv(channels));
	}

	return oklchToRgb(channels);
};

/** A color's channels in another space. */
const toSpace = (color, space) => {
	const { space: from, channels } = color;

	if(from === space) {
		return channels;
	}

	if(from === "hsv" && space === "hsl") {
		return hsvToHsl(channels);
	}

	if(from === "hsl" && space === "hsv") {
		return hslToHsv(channels);
	}

	const rgb = toRgb(color);
	const hue = from === "rgb" ? 0 : channels[from === "oklch" ? 2 : 0];

	if(space === "rgb") {
		return rgb;
	}

	if(space === "hsv") {
		return rgbToHsv(rgb, hue);
	}

	if(space === "hsl") {
		return hsvToHsl(rgbToHsv(rgb, hue));
	}

	return rgbToOklch(rgb, hue);
};

/**
 * Whether a color fits sRGB. OKLCH can reach past it; the picker then maps it
 * into sRGB the way CSS does.
 *
 * @param {object} color a parsed color
 * @returns {boolean}
 */
export const isColorInSrgb = (color) => color.space !== "oklch" || inSrgb(oklchToLinear(color.channels));

const HEX_PATTERN = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/;
/* [\s\S], not ".", so a function pretty-printed over several lines reads. */
const FUNCTION_PATTERN = /^([a-z][a-z\d-]*)\(([\s\S]*)\)$/;
const NUMBER_PATTERN = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg|rad|grad|turn)?$/;

/* The 148 CSS named colors, each name then its hex. */
const NAMED_COLORS =
	"alicebluef0f8ff antiquewhitefaebd7 aqua00ffff aquamarine7fffd4 " +
	"azuref0ffff beigef5f5dc bisqueffe4c4 black000000 blanchedalmondffebcd " +
	"blue0000ff blueviolet8a2be2 browna52a2a burlywooddeb887 " +
	"cadetblue5f9ea0 chartreuse7fff00 chocolated2691e coralff7f50 " +
	"cornflowerblue6495ed cornsilkfff8dc crimsondc143c cyan00ffff " +
	"darkblue00008b darkcyan008b8b darkgoldenrodb8860b darkgraya9a9a9 " +
	"darkgreen006400 darkgreya9a9a9 darkkhakibdb76b darkmagenta8b008b " +
	"darkolivegreen556b2f darkorangeff8c00 darkorchid9932cc darkred8b0000 " +
	"darksalmone9967a darkseagreen8fbc8f darkslateblue483d8b " +
	"darkslategray2f4f4f darkslategrey2f4f4f darkturquoise00ced1 " +
	"darkviolet9400d3 deeppinkff1493 deepskyblue00bfff dimgray696969 " +
	"dimgrey696969 dodgerblue1e90ff firebrickb22222 floralwhitefffaf0 " +
	"forestgreen228b22 fuchsiaff00ff gainsborodcdcdc ghostwhitef8f8ff " +
	"goldffd700 goldenroddaa520 gray808080 green008000 greenyellowadff2f " +
	"grey808080 honeydewf0fff0 hotpinkff69b4 indianredcd5c5c indigo4b0082 " +
	"ivoryfffff0 khakif0e68c lavendere6e6fa lavenderblushfff0f5 " +
	"lawngreen7cfc00 lemonchiffonfffacd lightblueadd8e6 lightcoralf08080 " +
	"lightcyane0ffff lightgoldenrodyellowfafad2 lightgrayd3d3d3 " +
	"lightgreen90ee90 lightgreyd3d3d3 lightpinkffb6c1 lightsalmonffa07a " +
	"lightseagreen20b2aa lightskyblue87cefa lightslategray778899 " +
	"lightslategrey778899 lightsteelblueb0c4de lightyellowffffe0 lime00ff00 " +
	"limegreen32cd32 linenfaf0e6 magentaff00ff maroon800000 " +
	"mediumaquamarine66cdaa mediumblue0000cd mediumorchidba55d3 " +
	"mediumpurple9370db mediumseagreen3cb371 mediumslateblue7b68ee " +
	"mediumspringgreen00fa9a mediumturquoise48d1cc mediumvioletredc71585 " +
	"midnightblue191970 mintcreamf5fffa mistyroseffe4e1 moccasinffe4b5 " +
	"navajowhiteffdead navy000080 oldlacefdf5e6 olive808000 olivedrab6b8e23 " +
	"orangeffa500 orangeredff4500 orchidda70d6 palegoldenrodeee8aa " +
	"palegreen98fb98 paleturquoiseafeeee palevioletreddb7093 " +
	"papayawhipffefd5 peachpuffffdab9 perucd853f pinkffc0cb plumdda0dd " +
	"powderblueb0e0e6 purple800080 rebeccapurple663399 redff0000 " +
	"rosybrownbc8f8f royalblue4169e1 saddlebrown8b4513 salmonfa8072 " +
	"sandybrownf4a460 seagreen2e8b57 seashellfff5ee siennaa0522d " +
	"silverc0c0c0 skyblue87ceeb slateblue6a5acd slategray708090 " +
	"slategrey708090 snowfffafa springgreen00ff7f steelblue4682b4 tand2b48c " +
	"teal008080 thistled8bfd8 tomatoff6347 turquoise40e0d0 violetee82ee " +
	"wheatf5deb3 whiteffffff whitesmokef5f5f5 yellowffff00 " +
	"yellowgreen9acd32";

const namedColors = { map: null };

const namedColor = (name) => {
	if(!namedColors.map) {
		namedColors.map = new Map(NAMED_COLORS.split(" ").map((entry) => [entry.slice(0, -6), entry.slice(-6)]));
	}

	return namedColors.map.get(name);
};

/* One CSS number: 100% is worth `percentOf`; angles only where allowed. */
const readNumber = (token, percentOf, angle = false) => {
	if(token === "none") {
		return 0;
	}

	const match = NUMBER_PATTERN.exec(token);

	if(!match) {
		return null;
	}

	const value = Number(match[1]);

	if(!Number.isFinite(value)) {
		return null;
	}

	const unit = match[2];

	if(!unit) {
		return value;
	}

	if(unit === "%") {
		return angle ? null : (value * percentOf) / 100;
	}

	if(!angle) {
		return null;
	}

	if(unit === "rad") {
		return (value * 180) / Math.PI;
	}

	if(unit === "grad") {
		return value * 0.9;
	}

	if(unit === "turn") {
		return value * 360;
	}

	return value;
};

const multiply = (matrix, [x, y, z]) => matrix.map((row) => row[0] * x + row[1] * y + row[2] * z);

const compose = (outer, inner) => outer.map((row) => [0, 1, 2].map((column) => row[0] * inner[0][column] + row[1] * inner[1][column] + row[2] * inner[2][column]));

/* CSS Color 4's matrices: XYZ D65 to linear sRGB, each RGB space to XYZ,
   and Bradford from D50, the white of lab(), lch() and ProPhoto. */
const XYZ_TO_SRGB = [
	[12831 / 3959, -329 / 214, -1974 / 3959],
	[-851781 / 878810, 1648619 / 878810, 36519 / 878810],
	[705 / 12673, -2585 / 12673, 705 / 667]
];
const D50_TO_D65 = [
	[0.955473421488075, -0.02309845494876471, 0.06325924320057072],
	[-0.0283697093338637, 1.0099953980813041, 0.021041441191917323],
	[0.012314014864481998, -0.020507649298898964, 1.330365926242124]
];
const D50_TO_SRGB = compose(XYZ_TO_SRGB, D50_TO_D65);

/* sRGB's curve, carried past 0 and 1 by symmetry, as color() allows. */
const decodeSrgb = (value) => {
	const size = Math.abs(value);

	return Math.sign(value) * (size <= 0.04045 ? size / 12.92 : ((size + 0.055) / 1.055) ** 2.4);
};

const RGB_SPACES = {
	srgb: { decode: decodeSrgb, toSrgb: null },
	"srgb-linear": { decode: (value) => value, toSrgb: null },
	"display-p3": {
		decode: decodeSrgb,
		toSrgb: compose(XYZ_TO_SRGB, [
			[0.4865709486482162, 0.26566769316909306, 0.1982172852343625],
			[0.2289745640697488, 0.6917385218365064, 0.079286914093745],
			[0, 0.04511338185890264, 1.043944368900976]
		])
	},
	"a98-rgb": {
		decode: (value) => Math.sign(value) * Math.abs(value) ** (563 / 256),
		toSrgb: compose(XYZ_TO_SRGB, [
			[573536 / 994567, 263643 / 1420810, 187206 / 994567],
			[591459 / 1989134, 6239551 / 9945670, 374412 / 4972835],
			[53769 / 1989134, 351524 / 4972835, 4929758 / 4972835]
		])
	},
	"prophoto-rgb": {
		decode: (value) => {
			const size = Math.abs(value);

			return size <= 16 / 512 ? value / 16 : Math.sign(value) * size ** 1.8;
		},
		toSrgb: compose(D50_TO_SRGB, [
			[0.7977666449006423, 0.13518129740053308, 0.0313477341283922],
			[0.2880748288194013, 0.711835234241873, 0.00008993693872564],
			[0, 0, 0.8251046025104602]
		])
	},
	rec2020: {
		decode: (value) => {
			const size = Math.abs(value);

			return size < 0.018053968510807 * 4.5
				? value / 4.5
				: Math.sign(value) * ((size + 0.09929682680944) / 1.09929682680944) ** (1 / 0.45);
		},
		toSrgb: compose(XYZ_TO_SRGB, [
			[0.6369580483012914, 0.14461690358620832, 0.1688809751641721],
			[0.2627002120112671, 0.6779980715188708, 0.05930171646986196],
			[0, 0.028072693049087428, 1.060985057710791]
		])
	},
	xyz: { decode: (value) => value, toSrgb: XYZ_TO_SRGB },
	"xyz-d65": { decode: (value) => value, toSrgb: XYZ_TO_SRGB },
	"xyz-d50": { decode: (value) => value, toSrgb: D50_TO_SRGB }
};

/* CIE Lab, D50 white, to XYZ D50, as CSS Color 4 writes it. */
const labToXyz = ([lightness, a, b]) => {
	const kappa = 24389 / 27;
	const epsilon = 216 / 24389;
	const fy = (lightness + 16) / 116;
	const fx = a / 500 + fy;
	const fz = fy - b / 200;
	const x = fx ** 3 > epsilon ? fx ** 3 : (116 * fx - 16) / kappa;
	const y = lightness > kappa * epsilon ? fy ** 3 : lightness / kappa;
	const z = fz ** 3 > epsilon ? fz ** 3 : (116 * fz - 16) / kappa;

	return [x * (0.3457 / 0.3585), y, z * ((1 - 0.3457 - 0.3585) / 0.3585)];
};

/* A color that can reach past sRGB is kept as OKLCH, so nothing is clipped
   until a format or a screen needs sRGB. */
const fromLinearSrgb = (linear) => oklabToOklch(linearToOklab(linear));

const isUnit = (channels) => channels.every((channel) => channel >= -1e-6 && channel <= 1 + 1e-6);

const readHueFunction = (name, parts) => {
	const hue = readNumber(parts[0], 1, true);
	const first = readNumber(parts[1], 100);
	const second = readNumber(parts[2], 100);

	if(hue === null || first === null || second === null) {
		return null;
	}

	const x = clamp(first, 0, 100);
	const y = clamp(second, 0, 100);

	if(name === "hsl") {
		return { space: "hsl", channels: [hue, x, y] };
	}

	if(name !== "hwb") {
		return { space: "hsv", channels: [hue, x, y] };
	}

	/* hwb(): whiteness and blackness are HSB's saturation and brightness
	   read from the other end; summing past 100% gives their gray. */
	const total = x + y;

	if(total >= 100) {
		return { space: "hsv", channels: [hue, 0, (x / total) * 100] };
	}

	const brightness = 100 - y;

	return { space: "hsv", channels: [hue, (1 - x / brightness) * 100, brightness] };
};

const readOkFunction = (name, parts) => {
	const lightness = readNumber(parts[0], 1);
	const second = readNumber(parts[1], 0.4);
	const third = name === "oklch" ? readNumber(parts[2], 1, true) : readNumber(parts[2], 0.4);

	if(lightness === null || second === null || third === null) {
		return null;
	}

	const l = clamp(lightness, 0, 1);

	if(name === "oklch") {
		return { space: "oklch", channels: [l * 100, Math.max(0, second), third] };
	}

	return { space: "oklch", channels: oklabToOklch([l, second, third]) };
};

const readLabFunction = (name, parts) => {
	const lightness = readNumber(parts[0], 100);
	const second = readNumber(parts[1], name === "lab" ? 125 : 150);
	const third = name === "lch" ? readNumber(parts[2], 1, true) : readNumber(parts[2], 125);

	if(lightness === null || second === null || third === null) {
		return null;
	}

	const l = clamp(lightness, 0, 100);
	const angle = (third * Math.PI) / 180;
	const [a, b] = name === "lab"
		? [second, third]
		: [Math.max(0, second) * Math.cos(angle), Math.max(0, second) * Math.sin(angle)];

	return { space: "oklch", channels: fromLinearSrgb(multiply(D50_TO_SRGB, labToXyz([l, a, b]))) };
};

const readColorFunction = (parts) => {
	const target = RGB_SPACES[parts[0]];

	if(!target || parts.length !== 4) {
		return null;
	}

	const values = parts.slice(1).map((part) => readNumber(part, 1));

	if(values.some((value) => value === null)) {
		return null;
	}

	if(parts[0] === "srgb" && isUnit(values)) {
		return { space: "rgb", channels: values.map((value) => clamp(value, 0, 1) * 255) };
	}

	const linear = values.map(target.decode);

	return { space: "oklch", channels: fromLinearSrgb(target.toSrgb ? multiply(target.toSrgb, linear) : linear) };
};

/* The channels of one function, as a color in the picker's spaces. */
const readChannels = (name, parts) => {
	if(name === "rgb") {
		const rgb = parts.map((part) => readNumber(part, 255));

		if(rgb.some((value) => value === null)) {
			return null;
		}

		return { space: "rgb", channels: rgb.map((value) => clamp(value, 0, 255)) };
	}

	if(["hsl", "hsv", "hsb", "hwb"].includes(name)) {
		return readHueFunction(name, parts);
	}

	if(name === "oklch" || name === "oklab") {
		return readOkFunction(name, parts);
	}

	if(name === "lab" || name === "lch") {
		return readLabFunction(name, parts);
	}

	if(name === "color") {
		return readColorFunction(parts);
	}

	return null;
};

const parseHex = (digits) => {
	const full = digits.length <= 4 ? [...digits].map((digit) => digit + digit).join("") : digits;
	const byte = (index) => parseInt(full.slice(index, index + 2), 16);

	return {
		space: "rgb",
		channels: [byte(0), byte(2), byte(4)],
		alpha: full.length === 8 ? byte(6) / 255 : 1
	};
};

/**
 * Reads a CSS color: hex with 3, 4, 6 or 8 digits, `#` optional; the 148
 * named colors and `transparent`; `rgb()`, `hsl()`, `hwb()`, `lab()`,
 * `lch()`, `oklab()`, `oklch()` and `color()`, plus `hsb()` or `hsv()`;
 * modern or comma syntax, with or without alpha. A color that can fall
 * outside sRGB is kept as OKLCH. Anything else is `null`.
 *
 * @param {string|null|undefined} input
 * @returns {{ space: string, channels: number[], alpha: number }|null}
 */
export const parseColor = (input) => {
	if(typeof input !== "string") {
		return null;
	}

	const text = input.trim().toLowerCase();

	if(!text) {
		return null;
	}

	if(text === "transparent") {
		return { space: "rgb", channels: [0, 0, 0], alpha: 0 };
	}

	const hex = HEX_PATTERN.exec(namedColor(text) || text);

	if(hex) {
		return parseHex(hex[1]);
	}

	const call = FUNCTION_PATTERN.exec(text);

	if(!call) {
		return null;
	}

	const name = call[1].replace(/a$/, "");
	const [main, slash, ...extra] = call[2].split("/");

	if(extra.length > 0) {
		return null;
	}

	const parts = main.split(/[\s,]+/).filter(Boolean);
	/* color() names its space first, and takes alpha only after a slash. */
	const count = name === "color" ? 4 : 3;
	/* Alpha follows a slash, or is the fourth value of the comma syntax. */
	const alphaToken = slash !== undefined ? slash.trim() : (name === "color" ? undefined : parts[3]);

	if(parts.length !== count && !(name !== "color" && parts.length === 4 && slash === undefined)) {
		return null;
	}

	const alpha = alphaToken === undefined ? 1 : readNumber(alphaToken, 1);
	const found = readChannels(name, parts.slice(0, count));

	if(alpha === null || !found) {
		return null;
	}

	if(found.channels.some((channel) => !Number.isFinite(channel))) {
		return null;
	}

	const hueIndex = found.space === "oklch" ? 2 : 0;
	const channels = found.space === "rgb"
		? found.channels
		: found.channels.map((channel, index) => (index === hueIndex ? wrapHue(channel) : channel));

	return { space: found.space, channels, alpha: clamp(alpha, 0, 1) };
};

const CSS_WIDE = /^(inherit|initial|unset|revert|revert-layer|currentcolor)$/;

/* Whatever else the browser paints (color-mix(), relative colors,
   light-dark(), system colors), resolved by its computed style. Two parents
   of different colors expose anything that inherits. Only typing reaches
   this, never a render. */
const parseWithBrowser = (text) => {
	if(typeof document === "undefined" || typeof CSS === "undefined" || CSS_WIDE.test(text.toLowerCase()) || !CSS.supports || !CSS.supports("color", text)) {
		return null;
	}

	const parent = document.createElement("div");
	const probe = document.createElement("div");

	parent.style.display = "none";
	probe.style.color = text;
	parent.append(probe);
	document.body.append(parent);
	parent.style.color = "rgb(1, 2, 3)";
	const first = getComputedStyle(probe).color;

	parent.style.color = "rgb(4, 5, 6)";
	const second = getComputedStyle(probe).color;

	parent.remove();

	return first === second ? parseColor(first) : null;
};

/**
 * Writes a color in a format. HEX gains a fourth byte and the others a
 * `/ alpha` only when the color is translucent; OKLCH keeps channels outside
 * sRGB, every other format maps the color into sRGB the way CSS does.
 *
 * @param {object} color a parsed color
 * @param {("hex"|"rgb"|"hsl"|"hsb"|"oklch")} format
 * @returns {string}
 */
export const formatColor = (color, format) => {
	const alpha = clamp(color.alpha, 0, 1);
	/* Decided on the rounded alpha, so 0.996 writes no "/ 1" tail. */
	const tail = fixed(alpha, 2) !== "1" ? ` / ${fixed(alpha, 2)}` : "";

	if(format === "hex" || format === "rgb") {
		const rgb = toRgb(color).map((channel) => Math.round(clamp(channel, 0, 255)));

		if(format === "rgb") {
			return `rgb(${rgb.join(" ")}${tail})`;
		}

		const opacity = Math.round(alpha * 255);
		const bytes = opacity < 255 ? [...rgb, opacity] : rgb;

		return `#${bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
	}

	if(format === "oklch") {
		const [l, c, h] = toSpace(color, "oklch");
		/* Chroma is never below 0, and a hue that rounds to 360 is 0. */
		const hue = fixed(wrapHue(Number(h.toFixed(3))), 3);

		return `oklch(${fixed(l, 2)}% ${fixed(Math.max(0, c), 5)} ${hue}${tail})`;
	}

	const [h, s, third] = toSpace(color, format === "hsl" ? "hsl" : "hsv");

	return `${format}(${fixed(h, 1)} ${fixed(s, 1)}% ${fixed(third, 1)}%${tail})`;
};

/* What CSS paints: OKLCH as itself, so a wide-gamut screen shows it. */
const toCss = (color) => formatColor(color, color.space === "oklch" ? "oklch" : "rgb");

const luminance = (rgb) => {
	const [r, g, b] = rgb.map(toLinear);

	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/* A translucent color composited onto an opaque one. */
const over = (top, bottom) => toRgb(top).map((channel, index) => channel * top.alpha + bottom[index] * (1 - top.alpha));

const asColor = (value) => (typeof value === "string" ? parseColor(value) : value);

/**
 * The WCAG 2 contrast ratio, 1 to 21. A translucent foreground is laid over
 * the background, and a translucent background over white.
 *
 * @param {string|object} foreground
 * @param {string|object} background
 * @returns {number|null} null when either color does not parse
 */
export const getContrastRatio = (foreground, background) => {
	const front = asColor(foreground);
	const back = asColor(background);

	if(!front || !back) {
		return null;
	}

	const base = over(back, [255, 255, 255]);
	const a = luminance(over(front, base));
	const b = luminance(base);

	return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

/* The relative luminance where light and dark text read about equally well. */
const FOREGROUND_SWITCH = 0.36;

/**
 * The text color that reads better on a background: `light` on a dark one,
 * `dark` on a light one. Light text also has to reach 3:1 by WCAG 2.
 *
 * @param {string|object} background
 * @param {object} [options]
 * @param {string} [options.light] default "#ffffff"
 * @param {string} [options.dark] default "#0a0a0a"
 * @returns {string|null} null when the background does not parse
 */
export const getForegroundColor = (background, options = {}) => {
	const light = options.light === undefined ? "#ffffff" : options.light;
	const dark = options.dark === undefined ? "#0a0a0a" : options.dark;
	const color = asColor(background);

	if(!color) {
		return null;
	}

	const contrast = getContrastRatio(light, color);

	return luminance(over(color, [255, 255, 255])) < FOREGROUND_SWITCH && (contrast === null ? 0 : contrast) >= 3 ? light : dark;
};

/* OKLCH hue boundaries, each the upper end of its name. */
const HUE_NAMES = [
	[15, "pink"],
	[45, "red"],
	[80, "orange"],
	[120, "yellow"],
	[135, "lime"],
	[165, "green"],
	[205, "cyan"],
	[250, "sky blue"],
	[280, "blue"],
	[300, "violet"],
	[320, "purple"],
	[345, "magenta"],
	[360, "pink"]
];

const grayName = (l) => {
	if(l < 0.2) {
		return "black";
	}

	if(l < 0.45) {
		return "dark gray";
	}

	if(l < 0.75) {
		return "gray";
	}

	return l < 0.95 ? "light gray" : "white";
};

const hueName = (l, hue) => {
	if(l < 0.6 && hue >= 40 && hue < 100) {
		return "brown";
	}

	if(l < 0.6 && hue >= 100 && hue < 135) {
		return "olive";
	}

	const found = HUE_NAMES.find(([end]) => hue < end);

	return found ? found[1] : "pink";
};

/* A rough English name: "dark vibrant blue", "light gray". */
const nameColor = (color) => {
	const [lightness, chroma, hue] = toSpace(color, "oklch");
	const l = lightness / 100;

	if(chroma < 0.025) {
		return grayName(l);
	}

	const tone = chroma < 0.07 ? "grayish " : (chroma > 0.2 ? "vibrant " : "");
	const shade = l < 0.45 ? "dark " : (l > 0.82 ? "light " : "");

	return `${shade}${tone}${hueName(l, hue)}`;
};

export const DEFAULT_COLOR_PICKER_I18N = Object.freeze({
	labels: Object.freeze({
		placeholder: "Select color",
		panelLabel: "Choose color",
		openPicker: "Open color picker",
		area: "Color",
		hue: "Hue",
		saturation: "Saturation",
		brightness: "Brightness",
		lightness: "Lightness",
		chroma: "Chroma",
		red: "Red",
		green: "Green",
		blue: "Blue",
		alpha: "Opacity",
		hex: "Hex",
		format: "Color format",
		eyeDropper: "Pick a color from the screen",
		copy: "Copy color",
		copied: "Copied",
		clear: "Clear",
		swatches: "Swatches"
	}),
	functions: Object.freeze({ getColorName: nameColor })
});

/**
 * Merges per section, so an override can carry one key without restating the rest.
 *
 * @param {{ labels?: object, functions?: object }} [overrides]
 * @returns {{ labels: object, functions: object }}
 */
export const mergeColorPickerI18n = (overrides) => {
	if(!overrides || (!overrides.labels && !overrides.functions)) {
		return DEFAULT_COLOR_PICKER_I18N;
	}

	return Object.freeze({
		labels: Object.freeze(Object.assign({}, DEFAULT_COLOR_PICKER_I18N.labels, overrides.labels)),
		functions: Object.freeze(Object.assign({}, DEFAULT_COLOR_PICKER_I18N.functions, overrides.functions))
	});
};

/* -------------------------------------------------------------------------- */
/*                                  Channels                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_SPACE = {
	hue: "hsv",
	saturation: "hsv",
	brightness: "hsv",
	lightness: "hsl",
	chroma: "oklch",
	red: "rgb",
	green: "rgb",
	blue: "rgb",
	alpha: "rgb"
};

/* A space that has no such channel falls back to the channel's own. */
const resolveSpace = (channel, space) => (channel !== "alpha" && space && SPACE_CHANNELS[space].includes(channel) ? space : DEFAULT_SPACE[channel]);

const channelRange = (space, channel) => {
	if(channel === "alpha") {
		return { max: 1, step: 0.01 };
	}

	if(channel === "hue") {
		return { max: 360, step: 1 };
	}

	if(channel === "chroma") {
		return { max: 0.4, step: 0.004 };
	}

	return { max: space === "rgb" ? 255 : 100, step: 1 };
};

const readChannel = (color, space, channel) => {
	if(channel === "alpha") {
		return color.alpha;
	}

	return toSpace(color, space)[SPACE_CHANNELS[space].indexOf(channel)];
};

const withChannel = (color, space, channel, value) => {
	if(channel === "alpha") {
		return Object.assign({}, color, { alpha: clamp(value, 0, 1) });
	}

	const index = SPACE_CHANNELS[space].indexOf(channel);
	const channels = toSpace(color, space).map((current, at) => (at === index ? value : current));

	return { space, channels, alpha: color.alpha };
};

/* Screen reader text for one channel: "210°, blue", "50%", "128". */
const channelValueText = (color, space, channel, i18n) => {
	const value = readChannel(color, space, channel);

	if(channel === "alpha") {
		return `${Math.round(value * 100)}%`;
	}

	if(channel === "chroma") {
		return fixed(value, 3);
	}

	if(channel === "hue") {
		return `${Math.round(value)}°, ${i18n.functions.getColorName(color)}`;
	}

	return space === "rgb" ? String(Math.round(value)) : `${Math.round(value)}%`;
};

const stopCount = (space, channel) => {
	if(channel === "hue" || space === "oklch") {
		return 13;
	}

	return space === "hsl" && channel === "lightness" ? 3 : 2;
};

/* The colors a track runs through: the full spectrum for hue, so a gray
   still shows where it would go, and sampled stops elsewhere. */
const trackStops = (color, space, channel) => {
	const opaque = Object.assign({}, color, { alpha: 1 });

	if(channel === "alpha") {
		return ["transparent", toCss(opaque)];
	}

	const hueBase = () => (space === "oklch"
		? withChannel(opaque, "oklch", "chroma", Math.max(readChannel(opaque, "oklch", "chroma"), 0.12))
		: { space: "hsv", channels: [0, 100, 100], alpha: 1 });
	const base = channel === "hue" ? hueBase() : opaque;
	const count = stopCount(space, channel);
	const { max } = channelRange(space, channel);
	const target = channel === "hue" && space !== "oklch" ? "hsv" : space;

	return Array.from({ length: count }, (_, index) => formatColor(withChannel(base, target, channel, (max * index) / (count - 1)), "rgb"));
};

/* The transparency grid behind translucent colors, in theme tokens. */
const CHECKER = "repeating-conic-gradient(var(--color-muted) 0 25%, var(--color-background) 0 50%) 50% / 8px 8px";

/* What the controls show while the value is empty: white, hue 0. */
const EMPTY_COLOR = Object.freeze({ space: "hsv", channels: Object.freeze([0, 0, 100]), alpha: 1 });

const freezeColor = (color) => (color ? Object.freeze({ space: color.space, channels: Object.freeze([...color.channels]), alpha: color.alpha }) : null);

/* -------------------------------------------------------------------------- */
/*                                   Context                                  */
/* -------------------------------------------------------------------------- */

/** The picker controller every part reads. */
const ColorPickerContext = createContext(null);

/** "inline" unless a part renders inside `ColorPickerContent`. */
const SurfaceContext = createContext("inline");

/** The swatch group (shape, active option) a `ColorPickerSwatchItem` joins. */
const SwatchesContext = createContext(null);

/* The picker a part is built for when the picker builds it itself (default
   children), so it never waits for a context lookup. */
const building = { ctx: null };

const withBuilding = (ctx, fn) => {
	const previous = building.ctx;

	building.ctx = ctx;

	try {
		return fn();
	} finally {
		building.ctx = previous;
	}
};

/**
 * A part's handle on its picker: null until a ColorPicker above it provides
 * one (children are built before their parent). `map(fn)` is a thunk for a
 * reactive prop that reads the picker once it is there.
 */
const pickerLink = () => {
	const box = state({ ctx: building.ctx });
	const ready = [];
	const settle = (ctx) => {
		ready.splice(0).forEach((fn) => fn(ctx));
	};

	return {
		ctx: () => box.ctx,
		map: (fn, fallback = null) => () => {
			const ctx = box.ctx;

			return ctx ? fn(ctx) : fallback;
		},
		/** Called once with the picker, at once if it is already known. */
		whenReady: (fn) => {
			if(box.ctx) {
				fn(box.ctx);
			} else {
				ready.push(fn);
			}
		},
		attach: (node) => {
			if(box.ctx) {
				return node;
			}

			return ColorPickerContext.watch(node, (ctx) => {
				if(ctx && !box.ctx) {
					box.ctx = ctx;
					settle(ctx);
				}
			});
		}
	};
};

/** Puts the value attribute in step with the property, as React's controlled inputs do. */
const syncValue = (input, text) => {
	effect(() => {
		const value = text();

		if(input.value !== value) {
			input.value = value;
		}

		input.setAttribute("value", value);
	});

	return input;
};

/* Cmd+C or Ctrl+C on a control with nothing selected copies the value in the
   format on screen. A selection in a field keeps the browser's own copy. */
const copyOnShortcut = (event, ctx) => {
	if(!ctx || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "c" || !ctx.color()) {
		return false;
	}

	const target = event.target;
	const selection = event.currentTarget.ownerDocument.getSelection ? event.currentTarget.ownerDocument.getSelection() : null;
	const selected = target instanceof HTMLInputElement
		? target.selectionStart !== target.selectionEnd
		: Boolean(selection && selection.toString());

	if(selected) {
		return false;
	}

	event.preventDefault();
	ctx.copy();

	return true;
};

/* While a field holds an edit, Escape puts the value back and stops there.
   Popovers close on a document listener, so this listens on the window first. */
const escapeRevert = (input, editing, revert) => {
	const view = typeof window === "undefined" ? null : window;

	if(!view) {
		return;
	}

	const onKeyDown = (event) => {
		if(event.key !== "Escape" || event.target !== input || !editing()) {
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		revert();
	};

	view.addEventListener("keydown", onKeyDown, true);
	onDispose(() => view.removeEventListener("keydown", onKeyDown, true));
};

/* -------------------------------------------------------------------------- */
/*                                    Root                                    */
/* -------------------------------------------------------------------------- */

const ROOT_KEYS = ["class", "value", "defaultValue", "onValueChange", "onValueCommit", "format", "alpha", "swatches", "open", "defaultOpen", "onOpenChange", "disabled", "readOnly", "invalid", "name", "form", "required", "inputRef", "id", "aria-label", "aria-labelledby", "aria-describedby", "i18n", "placeholder"];

const FIELD_CLASS = "pointer-events-none absolute size-px max-w-px opacity-0";

/**
 * The picker root. Renders no element of its own: its children (or a trigger
 * and a popover), a status region for "Copied", and a hidden form field
 * when `name` or `required` is set.
 *
 * @param {object} [props]
 * @param {string|Function|Array} [props.value] color, thunk, or [state, key]; null is empty
 * @param {string} [props.defaultValue]
 * @param {Function} [props.onValueChange] (value|null) => void, on every change
 * @param {Function} [props.onValueCommit] (value|null) => void, once an interaction ends
 * @param {("hex"|"rgb"|"hsl"|"hsb"|"oklch")} [props.format] how the value is written (default hex)
 * @param {boolean} [props.alpha] adds opacity and lets the value carry alpha
 * @param {string[]|Function} [props.swatches] presets under the default panel
 * @param {boolean|Function|Array} [props.open]
 * @param {boolean} [props.defaultOpen]
 * @param {Function} [props.onOpenChange]
 * @param {boolean|Function} [props.disabled]
 * @param {boolean|Function} [props.readOnly]
 * @param {boolean|Function} [props.invalid]
 * @param {string} [props.name] submits the value with a native form
 * @param {string} [props.form]
 * @param {boolean} [props.required]
 * @param {Function} [props.inputRef] (input) => void, the hidden form field
 * @param {string} [props.id] lands on the trigger or the input
 * @param {object} [props.i18n] `{ labels?, functions? }` overrides
 * @param {string} [props.placeholder] default trigger's placeholder
 * @returns {DocumentFragment}
 */
export const ColorPicker = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ROOT_KEYS);
	const id = own.id || uid("color-picker");
	const format = own.format || "hex";
	const alpha = Boolean(own.alpha);
	const i18n = mergeColorPickerI18n(own.i18n);
	const initialValue = own.defaultValue === undefined ? null : own.defaultValue;
	const value = controllable(own.value === undefined ? initialValue : own.value, null, own.onValueChange);
	const open = controllable(own.open, Boolean(own.defaultOpen), own.onOpenChange);
	const raw = () => value.get() || null;
	const st = state({
		held: Object.freeze({ value: raw(), color: freezeColor(parseColor(raw())) }),
		fieldsFormat: null,
		copied: null
	});
	const focusTarget = { node: null };
	const interaction = { from: null, active: false, latest: null };
	const timers = { copied: 0, reset: 0 };

	/* The channels behind the value, kept in the space they were edited in. A
	   value from outside is parsed afresh; one this picker emitted keeps its
	   channels, so the hue of a gray and an OKLCH chroma survive. */
	const current = derive(() => {
		const text = raw();
		const held = st.held;
		const parsed = held.value === text ? held.color : freezeColor(parseColor(text));
		const color = parsed && !alpha && parsed.alpha !== 1 ? freezeColor(Object.assign({}, parsed, { alpha: 1 })) : parsed;

		return Object.freeze({ text, color });
	});

	const disabled = () => Boolean(read(own.disabled));
	const readOnly = () => Boolean(read(own.readOnly));
	const editable = () => !disabled() && !readOnly();
	const color = () => current.value.color;
	const display = () => color() || EMPTY_COLOR;

	const canonical = (text) => {
		const parsed = parseColor(text);

		if(!parsed) {
			return null;
		}

		return formatColor(alpha ? parsed : Object.assign({}, parsed, { alpha: 1 }), format);
	};

	const emit = (next) => {
		if(!editable()) {
			return;
		}

		const normalized = next && !alpha ? Object.assign({}, next, { alpha: 1 }) : next;
		const nextValue = normalized ? formatColor(normalized, format) : null;
		const previous = raw();
		/* The same color written another way keeps its string: no change is
		   emitted that nobody made. */
		const same = nextValue === previous || nextValue === canonical(previous);
		const kept = same ? previous : nextValue;

		interaction.latest = kept;
		st.held = Object.freeze({ value: kept, color: freezeColor(normalized) });

		if(!same) {
			value.set(nextValue);
		}
	};

	const startInteraction = () => {
		interaction.active = true;
		interaction.from = raw();
		interaction.latest = interaction.from;
	};

	const endInteraction = () => {
		if(!interaction.active) {
			return;
		}

		interaction.active = false;

		if(interaction.from !== interaction.latest && own.onValueCommit) {
			own.onValueCommit(interaction.latest);
		}
	};

	const change = (next) => {
		startInteraction();
		emit(next);
		endInteraction();
	};

	const shownFormat = () => st.fieldsFormat || format;

	const copy = (to) => {
		const target = to || shownFormat();
		const now = color();
		const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : null;

		if(!now || !clipboard || !clipboard.writeText) {
			return;
		}

		clipboard.writeText(formatColor(now, target)).then(() => {
			st.copied = target;
			clearTimeout(timers.copied);
			timers.copied = setTimeout(() => {
				st.copied = null;
			}, 1500);
		}, () => {
			/* No clipboard permission: nothing was copied, nothing to confirm. */
		});
	};

	const ctx = Object.freeze({
		id,
		format,
		alpha,
		i18n,
		label: own["aria-label"],
		labelledBy: own["aria-labelledby"],
		describedBy: own["aria-describedby"],
		required: Boolean(own.required),
		swatches: () => read(own.swatches),
		disabled,
		readOnly,
		editable,
		invalid: () => Boolean(read(own.invalid)),
		value: () => current.value.text,
		color,
		display,
		text: () => {
			const now = color();

			if(!now) {
				return null;
			}

			return format === "hex" ? formatColor(now, format).toUpperCase() : formatColor(now, format);
		},
		open: () => Boolean(open.get()),
		setOpen: (next) => {
			if(next && disabled()) {
				return;
			}

			open.set(next);
		},
		getColor: display,
		emit,
		startInteraction,
		endInteraction,
		change,
		registerFocusTarget: (node) => {
			if(node) {
				focusTarget.node = node;
			}
		},
		shownFormat,
		setFieldsFormat: (next) => {
			st.fieldsFormat = next;
		},
		copy,
		copied: () => st.copied
	});

	const fragment = withBuilding(ctx, () => fragmentOf(children.length
		? children
		: [ColorPickerTrigger({ class: own.class, placeholder: own.placeholder }), ColorPickerContent()]));
	const content = fragment.querySelector("[data-slot=popover-content]");

	/* The popover content may sit anywhere among the children (beside a
	   swatch row, say); Popover takes it at the top level. */
	if(content) {
		content.remove();
	}

	const body = content
		? Popover({ open: () => ctx.open(), onOpenChange: (next) => ctx.setOpen(next) }, fragment, content)
		: fragment;

	[...body.children].concat(content ? [content] : []).forEach((node) => ColorPickerContext.provide(node, ctx));

	const status = el("span", { role: "status", class: "sr-only" }, () => (st.copied ? i18n.labels.copied : ""));
	const field = own.name || own.required ? hiddenField(own, ctx, focusTarget, () => change(parseColor(initialValue)), timers) : null;

	onDispose(() => {
		clearTimeout(timers.copied);
		clearTimeout(timers.reset);
	});

	const out = document.createDocumentFragment();

	out.append(body, status);

	if(field) {
		out.append(field);
	}

	return out;
};

/* The native form field: submits the value, takes a failed `required`
   check's focus and hands it to the control, and restores the default on a
   form reset (a task later, like a native reset, so a listener may cancel). */
const hiddenField = (own, ctx, focusTarget, reset, timers) => {
	const input = el("input", {
		type: "text",
		name: own.name,
		form: own.form,
		required: () => ctx.required && !ctx.readOnly(),
		disabled: () => ctx.disabled(),
		tabindex: "-1",
		"aria-hidden": "true",
		"data-slot": "color-picker-field",
		class: FIELD_CLASS,
		onfocus: (event) => {
			const target = (focusTarget.node && focusTarget.node.isConnected ? focusTarget.node : null) ||
				event.currentTarget.ownerDocument.getElementById(`${ctx.id}-area`);

			if(target) {
				target.focus();
			} else {
				event.currentTarget.blur();
			}
		}
	});

	syncValue(input, () => {
		const now = ctx.color();

		return now ? formatColor(now, ctx.format) : "";
	});

	if(typeof own.inputRef === "function") {
		own.inputRef(input);
	}

	const onReset = (event) => {
		if(!input.form || event.target !== input.form) {
			return;
		}

		timers.reset = setTimeout(() => {
			if(!event.defaultPrevented) {
				reset();
			}
		});
	};

	document.addEventListener("reset", onReset, true);
	onDispose(() => document.removeEventListener("reset", onReset, true));

	return input;
};

/**
 * The picker's state for custom parts. Call `bind(node)` on an element inside
 * the picker; until then (and outside a picker) the getters read empty.
 *
 * @returns {object} `{ value, color, format, open, setOpen, setValue, clear, bind }`
 */
export const useColorPicker = () => {
	const link = pickerLink();
	const call = (fn) => {
		const ctx = link.ctx();

		return ctx ? fn(ctx) : undefined;
	};

	return {
		get value() {
			const ctx = link.ctx();

			return ctx ? ctx.value() : null;
		},
		get color() {
			const ctx = link.ctx();

			return ctx ? ctx.color() : null;
		},
		get format() {
			const ctx = link.ctx();

			return ctx ? ctx.format : "hex";
		},
		get open() {
			const ctx = link.ctx();

			return ctx ? ctx.open() : false;
		},
		setOpen: (next) => call((ctx) => ctx.setOpen(next)),
		setValue: (next) => call((ctx) => {
			if(!next) {
				ctx.change(null);
				return;
			}

			const parsed = parseColor(next);

			if(parsed) {
				ctx.change(parsed);
			}
		}),
		clear: () => call((ctx) => ctx.change(null)),
		bind: (node) => link.attach(node)
	};
};

/* -------------------------------------------------------------------------- */
/*                                   Swatch                                   */
/* -------------------------------------------------------------------------- */

/* The inset ring keeps a white swatch visible on a white surface. */
const SWATCH_CLASS = "forced-color-adjust-none relative inline-flex size-4 shrink-0 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-foreground/10";

/* A small square chip takes the shadcn Checkbox's radius in each style. */
const SWATCH_SQUARE = "rounded-[4px]";

/* A slash through an empty swatch, the convention for "no color". */
const EMPTY_SWATCH = "linear-gradient(to top right, transparent calc(50% - 0.75px), var(--color-destructive) calc(50% - 0.75px) calc(50% + 0.75px), transparent calc(50% + 0.75px))";

const swatchBackground = (color) => {
	if(!color) {
		return EMPTY_SWATCH;
	}

	const css = toCss(color);

	return color.alpha < 1 ? `linear-gradient(${css}, ${css}), ${CHECKER}` : css;
};

/**
 * A color chip: the value in a trigger, or any color in a table or a legend.
 * `color` (string or thunk) defaults to the picker's value; `shape:
 * "square" | "circle"`.
 */
export const ColorPickerSwatch = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "color", "shape", "style"]);
	const link = pickerLink();
	const labelled = Boolean(rest["aria-label"]) || Boolean(rest["aria-labelledby"]);
	const color = () => {
		if(own.color !== undefined) {
			return parseColor(read(own.color));
		}

		const ctx = link.ctx();

		return ctx ? ctx.color() : null;
	};

	const node = el("span", Object.assign({
		role: labelled ? "img" : null,
		"aria-hidden": labelled ? null : "true",
		"data-slot": "color-picker-swatch",
		"data-empty": () => (color() ? null : ""),
		class: cn(SWATCH_CLASS, own.shape === "circle" ? "rounded-full" : SWATCH_SQUARE, own.class),
		style: () => Object.assign({ background: swatchBackground(color()) }, read(own.style))
	}, rest));

	return own.color === undefined ? link.attach(node) : node;
};

/* -------------------------------------------------------------------------- */
/*                                  Triggers                                  */
/* -------------------------------------------------------------------------- */

/** The value as text, or the placeholder. For custom trigger content. */
export const ColorPickerValue = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "placeholder"]);
	const link = pickerLink();
	const node = el("span", Object.assign({
		"data-slot": "color-picker-value",
		"data-placeholder": link.map((ctx) => (ctx.color() ? null : ""), "")
	}, rest, {
		class: cn("truncate", own.class)
	}), link.map((ctx) => {
		const text = ctx.text();

		if(text !== null) {
			return text;
		}

		return own.placeholder === undefined ? ctx.i18n.labels.placeholder : own.placeholder;
	}, ""));

	return link.attach(node);
};

/* `normal-case` and `tracking-normal` undo uppercase button styles: the
   trigger reads as a field, not an action. */
const TRIGGER_CLASS = "font-normal normal-case tracking-normal tabular-nums data-placeholder:text-muted-foreground";

const markTrigger = (node) => {
	node.setAttribute("data-qs-role", "popover-trigger");

	return node;
};

/**
 * A Button that opens the picker. Children replace the swatch, value and
 * chevron. `variant` defaults to "outline".
 */
export const ColorPickerTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "placeholder", "aria-labelledby"]);
	const link = pickerLink();
	const content = children.length ? children : [
		ColorPickerSwatch({ "data-icon": "inline-start" }),
		ColorPickerValue({ placeholder: own.placeholder, class: "flex-1 text-start" }),
		el("span", { "data-icon": "inline-end", "aria-hidden": "true", class: "text-muted-foreground flex" }, ChevronDownIcon({ "aria-hidden": "true" }))
	];

	const node = Button(Object.assign({
		variant: own.variant || "outline",
		disabled: link.map((ctx) => ctx.disabled(), false),
		"aria-label": link.map((ctx) => ctx.label),
		"aria-describedby": link.map((ctx) => ctx.describedBy),
		"aria-invalid": link.map((ctx) => (ctx.invalid() ? "true" : null)),
		"data-invalid": link.map((ctx) => (ctx.invalid() ? "" : null))
	}, rest, {
		/* The label, then the button's own text: a label alone would replace
		   the value, or whatever custom children show. */
		"aria-labelledby": link.map((ctx) => {
			const by = own["aria-labelledby"] === undefined ? ctx.labelledBy : own["aria-labelledby"];

			return by ? `${by} ${ctx.id}` : null;
		}),
		id: link.map((ctx) => ctx.id),
		"data-slot": "color-picker-trigger",
		"data-placeholder": link.map((ctx) => (ctx.color() ? null : ""), ""),
		class: cn(TRIGGER_CLASS, !children.length && "justify-start", own.class)
	}), ...content);

	node.addEventListener("keydown", (event) => {
		if(!event.defaultPrevented) {
			copyOnShortcut(event, link.ctx());
		}
	});

	link.whenReady((ctx) => ctx.registerFocusTarget(node));

	return link.attach(markTrigger(node));
};

/**
 * A typable field with a swatch button that opens the picker. It reads any
 * CSS color the browser knows on blur and Enter; Escape restores the value
 * and Alt+ArrowDown opens the popover.
 */
export const ColorPickerInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "placeholder", "onblur", "onkeydown", "oninput"]);
	const link = pickerLink();
	const edit = state({ text: null });
	const currentText = () => {
		const ctx = link.ctx();
		const text = ctx ? ctx.text() : null;

		return text === null ? "" : text;
	};
	const shown = () => (edit.text === null ? currentText() : edit.text);

	const commit = () => {
		const ctx = link.ctx();
		const text = edit.text;

		if(text === null || !ctx) {
			return;
		}

		edit.text = null;

		if(text === currentText()) {
			return;
		}

		if(!text.trim()) {
			ctx.change(null);
			return;
		}

		const typed = parseColor(text) || parseWithBrowser(text.trim());

		if(typed) {
			ctx.change(typed);
		}
	};

	const button = markTrigger(InputGroupButton({
		size: "icon-xs",
		id: uid("color-picker-input-trigger"),
		disabled: link.map((ctx) => ctx.disabled(), false),
		"aria-label": link.map((ctx) => ctx.i18n.labels.openPicker),
		"data-slot": "color-picker-input-trigger"
	}, ColorPickerSwatch()));

	const input = InputGroupInput(Object.assign({
		placeholder: link.map((ctx) => (own.placeholder === undefined ? ctx.i18n.labels.placeholder : own.placeholder), own.placeholder),
		disabled: link.map((ctx) => ctx.disabled(), false),
		readonly: link.map((ctx) => ctx.readOnly(), false),
		required: link.map((ctx) => ctx.required, false),
		autocomplete: "off",
		autocorrect: "off",
		autocapitalize: "off",
		"aria-keyshortcuts": "Alt+ArrowDown",
		"aria-label": link.map((ctx) => ctx.label),
		"aria-labelledby": link.map((ctx) => ctx.labelledBy),
		"aria-describedby": link.map((ctx) => ctx.describedBy),
		"aria-invalid": link.map((ctx) => (ctx.invalid() ? "true" : null)),
		class: "tabular-nums"
	}, rest, {
		id: link.map((ctx) => ctx.id)
	}));

	input.setAttribute("spellcheck", "false");
	syncValue(input, shown);
	escapeRevert(input, () => edit.text !== null, () => {
		edit.text = null;
	});

	input.addEventListener("input", (event) => {
		if(own.oninput) {
			own.oninput(event);
		}

		edit.text = input.value;
	});

	input.addEventListener("blur", (event) => {
		if(own.onblur) {
			own.onblur(event);
		}

		commit();
	});

	input.addEventListener("keydown", (event) => {
		if(own.onkeydown) {
			own.onkeydown(event);
		}

		if(event.defaultPrevented || copyOnShortcut(event, link.ctx())) {
			return;
		}

		if(event.key === "Enter") {
			commit();
		} else if(event.altKey && event.key === "ArrowDown") {
			event.preventDefault();
			commit();

			if(link.ctx()) {
				/* Radix hands focus back to the popover's trigger on close, not to
				   the field it was opened from: the layer restores to what had
				   focus at open, so that is the swatch button. */
				button.focus({ preventScroll: true });
				link.ctx().setOpen(true);
			}
		}
	});

	link.whenReady((ctx) => ctx.registerFocusTarget(input));

	const node = InputGroup({
		"data-slot": "color-picker-input",
		"data-disabled": link.map((ctx) => (ctx.disabled() ? "" : null)),
		class: own.class
	}, InputGroupAddon({ align: "inline-start" }, button), input);

	return link.attach(node);
};

/* -------------------------------------------------------------------------- */
/*                                    Panel                                   */
/* -------------------------------------------------------------------------- */

const TABBABLE = "button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex=\"-1\"])";

const CONTENT_WIDTH_ALPHA = "[--color-picker-content-width:--spacing(96)] md:[--color-picker-content-width:--spacing(84)]";
const CONTENT_WIDTH = "[--color-picker-content-width:--spacing(72)]";

/* Tab cycles inside the popover, as in a date picker dialog. */
const cycleTab = (event) => {
	if(event.defaultPrevented || event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
		return;
	}

	const items = [...event.currentTarget.querySelectorAll(TABBABLE)];
	const active = event.currentTarget.ownerDocument.activeElement;
	const first = items[0];
	const last = items[items.length - 1];

	if(!event.shiftKey && active === last) {
		event.preventDefault();

		if(first) {
			first.focus();
		}
	} else if(event.shiftKey && active === first) {
		event.preventDefault();

		if(last) {
			last.focus();
		}
	}
};

/**
 * The popover: the default panel unless given children. `align` defaults to
 * "start".
 */
export const ColorPickerContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "align"]);
	const link = pickerLink();
	const fallback = () => {
		const ctx = link.ctx();

		return ctx ? withBuilding(ctx, () => buildPanel({}, {}, [], pickerLink(), () => "popup")) : null;
	};

	const node = PopoverContent(Object.assign({
		align: own.align || "start",
		tabindex: "-1",
		"aria-labelledby": link.map((ctx) => ctx.labelledBy || null),
		"aria-label": link.map((ctx) => (ctx.labelledBy ? null : (ctx.label === undefined ? ctx.i18n.labels.panelLabel : ctx.label)))
	}, rest, {
		/* OKLCH with opacity needs the extra width for its four fields. */
		class: cn("w-(--color-picker-content-width) max-w-[calc(100vw-1rem)]", link.map((ctx) => (ctx.alpha ? CONTENT_WIDTH_ALPHA : CONTENT_WIDTH), CONTENT_WIDTH), own.class)
	}), ...(children.length ? children : [fallback]));

	node.addEventListener("keydown", cycleTab);
	SurfaceContext.provide(node, "popup");

	return link.attach(node);
};

/* Bespoke spacing, a step tighter than each style's popover gap. */
const PANEL_CLASS = "flex w-full min-w-0 flex-col gap-3";

const defaultPanel = (ctx) => [
	ColorPickerArea(),
	el("div", { class: "flex items-center gap-3" },
		ColorPickerEyeDropper(),
		el("div", { class: "flex min-w-0 flex-1 flex-col gap-2.5" },
			ColorPickerSlider({ channel: "hue" }),
			ctx.alpha ? ColorPickerSlider({ channel: "alpha" }) : null),
		ColorPickerCopy()),
	ColorPickerFields(),
	when(() => (ctx.swatches() || []).length > 0, () => withBuilding(ctx, () => ColorPickerSwatches({ colors: () => ctx.swatches() })))
];

const buildPanel = (own, rest, children, link, surface) => {
	const inline = () => surface() === "inline";
	const node = el("div", Object.assign({
		role: () => (inline() ? "group" : null),
		"aria-labelledby": link.map((ctx) => (inline() ? ctx.labelledBy : null)),
		"aria-label": link.map((ctx) => (inline() && !ctx.labelledBy ? (ctx.label === undefined ? ctx.i18n.labels.panelLabel : ctx.label) : null)),
		"data-slot": "color-picker-panel",
		"data-disabled": link.map((ctx) => (ctx.disabled() ? "" : null))
	}, rest, {
		class: cn(PANEL_CLASS, own.class)
	}), ...(children.length ? children : [() => {
		const ctx = link.ctx();

		return ctx ? withBuilding(ctx, () => defaultPanel(ctx)) : null;
	}]));

	return link.attach(node);
};

/**
 * The area, the sliders, the fields and any `swatches`, rendered in place:
 * put it straight inside a `ColorPicker` for an always-open picker.
 */
export const ColorPickerPanel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const surface = state({ value: "inline" });
	const node = buildPanel(own, rest, children, pickerLink(), () => surface.value);

	return SurfaceContext.watch(node, (value) => {
		surface.value = value;
	});
};

/* -------------------------------------------------------------------------- */
/*                                  Controls                                  */
/* -------------------------------------------------------------------------- */

/* Thumbs copy the shadcn Slider thumb: round, with its keyboard ring drawn
   while its control has focus. */
const THUMB_CLASS = "pointer-events-none absolute size-(--color-picker-thumb-size) -translate-x-1/2 -translate-y-1/2 border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_1px_3px_rgb(0_0_0/0.3)] transition-[box-shadow] rounded-full ring-ring/50 group-focus-visible/color-picker-control:ring-4 forced-colors:outline-2 forced-colors:outline-solid";

/* A hairline inside the edge, so the white corner of the area and the light
   end of a track stay visible on a white surface. */
const EDGE_CLASS = "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-foreground/10";

const CONTROL_CLASS = "group/color-picker-control relative outline-none [--color-picker-thumb-size:calc(var(--spacing)*4)] select-none aria-disabled:pointer-events-none aria-disabled:opacity-50 data-dragging:cursor-grabbing";

/* Where the pointer sits, 0 to 1 each way, over a travel `inset` pixels
   shorter than the element: a slider thumb stays inside its track. */
const pointerRatio = (event, element, inset = 0) => {
	const rect = element.getBoundingClientRect();
	const ratio = (offset, size) => (size > inset ? clamp((offset - inset / 2) / (size - inset), 0, 1) : 0);

	return {
		x: ratio(event.clientX - rect.left, rect.width),
		y: ratio(event.clientY - rect.top, rect.height)
	};
};

/* A point along a slider's travel, inset by half a thumb at each end. */
const travel = (fraction) => `calc(var(--color-picker-thumb-size) / 2 + (100% - var(--color-picker-thumb-size)) * ${fraction})`;

/* Pointer drags shared by the area, the sliders and the wheel. The pointer is
   captured, so a drag carries on outside the control. */
const dragHandlers = (link, update) => {
	const drag = state({ on: false });
	const pointer = { id: null };
	const end = (event) => {
		if(pointer.id !== event.pointerId) {
			return;
		}

		pointer.id = null;
		drag.on = false;

		if(link.ctx()) {
			link.ctx().endInteraction();
		}
	};

	return {
		dragging: () => (drag.on ? "" : null),
		onpointerdown: (event) => {
			const ctx = link.ctx();

			if(!ctx || event.button !== 0 || !ctx.editable()) {
				return;
			}

			pointer.id = event.pointerId;

			try {
				event.currentTarget.setPointerCapture(event.pointerId);
			} catch {
				/* No active pointer to capture (a synthetic event). */
			}

			drag.on = true;
			ctx.startInteraction();
			update(event, event.currentTarget, ctx);
		},
		onpointermove: (event) => {
			if(pointer.id === event.pointerId && link.ctx()) {
				update(event, event.currentTarget, link.ctx());
			}
		},
		onpointerup: end,
		onpointercancel: end
	};
};

/* Arrows move a step, ten with Shift; Page keys ten; Home and End the ends. */
const keyDelta = (event, step) => {
	const size = event.shiftKey ? step * 10 : step;
	const deltas = {
		ArrowUp: size,
		ArrowRight: size,
		ArrowDown: -size,
		ArrowLeft: -size,
		PageUp: step * 10,
		PageDown: -step * 10,
		Home: -Infinity,
		End: Infinity
	};

	return deltas[event.key] === undefined ? null : deltas[event.key];
};

const snap = (value, step) => Number((Math.round(value / step) * step).toFixed(4));

/* A keyboard step on a control: copy shortcut, then the move as one commit. */
const keyStep = (link, own, step, move) => (event) => {
	if(own.onkeydown) {
		own.onkeydown(event);
	}

	const ctx = link.ctx();

	if(!ctx || event.defaultPrevented || copyOnShortcut(event, ctx) || !ctx.editable()) {
		return;
	}

	const delta = keyDelta(event, step);

	if(delta === null) {
		return;
	}

	event.preventDefault();
	ctx.startInteraction();
	move(ctx, delta, event);
	ctx.endInteraction();
};

const controlAttributes = (link) => ({
	tabindex: link.map((ctx) => (ctx.disabled() ? "-1" : "0"), "0"),
	"aria-disabled": link.map((ctx) => (ctx.disabled() ? "true" : null)),
	"aria-readonly": link.map((ctx) => (ctx.readOnly() ? "true" : null))
});

/* Both ends of the area run 0 to 100: saturation across, brightness up. */
const AREA_CLASS = "forced-color-adjust-none h-40 w-full touch-none bg-[linear-gradient(to_top,#000,transparent),linear-gradient(to_right,#fff,transparent)] rounded-sm";

/**
 * The saturation and brightness square, at the current hue. A single slider
 * to assistive tech. Arrows move it, Shift by ten, Page keys move brightness.
 */
export const ColorPickerArea = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "style", "onkeydown"]);
	const link = pickerLink();
	const hsv = (ctx) => toSpace(ctx.display(), "hsv");
	const set = (ctx, s, v) => {
		const [h] = toSpace(ctx.getColor(), "hsv");

		ctx.emit({ space: "hsv", channels: [h, clamp(s, 0, 100), clamp(v, 0, 100)], alpha: ctx.getColor().alpha });
	};
	const drag = dragHandlers(link, (event, element, ctx) => {
		const { x, y } = pointerRatio(event, element);

		set(ctx, x * 100, (1 - y) * 100);
	});

	const thumb = el("div", {
		"data-slot": "color-picker-area-thumb",
		class: THUMB_CLASS,
		style: link.map((ctx) => {
			const [, s, v] = hsv(ctx);

			return { left: `${s}%`, top: `${100 - v}%` };
		}, {})
	});

	const node = el("div", Object.assign({
		id: link.map((ctx) => `${ctx.id}-area`),
		role: "slider",
		"aria-label": link.map((ctx) => ctx.i18n.labels.area),
		"aria-valuemin": "0",
		"aria-valuemax": "100",
		"aria-valuenow": link.map((ctx) => String(Math.round(hsv(ctx)[1]))),
		"aria-valuetext": link.map((ctx) => {
			const [, s, v] = hsv(ctx);
			const labels = ctx.i18n.labels;

			return `${labels.saturation} ${Math.round(s)}%, ${labels.brightness} ${Math.round(v)}%, ${ctx.i18n.functions.getColorName(ctx.display())}`;
		}),
		dir: "ltr",
		"data-slot": "color-picker-area",
		"data-dragging": drag.dragging,
		style: link.map((ctx) => Object.assign({ backgroundColor: `hsl(${hsv(ctx)[0]} 100% 50%)` }, own.style), own.style || {}),
		onkeydown: keyStep(link, own, 1, (ctx, delta, event) => {
			const [, s, v] = hsv(ctx);
			const vertical = event.key === "ArrowUp" || event.key === "ArrowDown" || event.key.startsWith("Page");

			/* Only the channel that moves is rounded to the step. */
			if(vertical) {
				set(ctx, s, Math.round(v) + delta);
			} else {
				set(ctx, Math.round(s) + delta, v);
			}
		}),
		onpointerdown: drag.onpointerdown,
		onpointermove: drag.onpointermove,
		onpointerup: drag.onpointerup,
		onpointercancel: drag.onpointercancel
	}, controlAttributes(link), rest, {
		class: cn(CONTROL_CLASS, EDGE_CLASS, AREA_CLASS, own.class)
	}), thumb);

	return link.attach(node);
};

/* A horizontal track fills its row; a vertical one never shrinks. Every
   color surface opts out of forced colors: the color is the content. */
const SLIDER_CLASS = "forced-color-adjust-none data-[orientation=horizontal]:h-3 data-[orientation=horizontal]:min-h-3 data-[orientation=horizontal]:w-full data-[orientation=horizontal]:min-w-0 data-[orientation=horizontal]:touch-pan-y data-[orientation=vertical]:h-40 data-[orientation=vertical]:shrink-0 data-[orientation=vertical]:w-3 data-[orientation=vertical]:touch-pan-x rounded-full";

/**
 * One channel as a gradient track. Vertical tracks run bottom to top.
 * `channel`, `colorSpace` (defaults: HSB for hue/saturation/brightness, HSL
 * for lightness, OKLCH for chroma, RGB for red/green/blue), `orientation`.
 */
export const ColorPickerSlider = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "style", "onkeydown", "channel", "colorSpace", "orientation"]);
	const channel = own.channel;
	const orientation = own.orientation || "horizontal";
	const vertical = orientation === "vertical";
	const space = resolveSpace(channel, own.colorSpace);
	const { max, step } = channelRange(space, channel);
	const precision = channel === "chroma" ? 0.001 : step;
	const scale = channel === "alpha" ? 100 : 1;
	const link = pickerLink();
	const valueOf = (ctx) => readChannel(ctx.display(), space, channel);
	const set = (ctx, next) => ctx.emit(withChannel(ctx.getColor(), space, channel, clamp(snap(next, precision), 0, max)));
	const drag = dragHandlers(link, (event, element, ctx) => {
		const thumb = element.lastElementChild;
		const inset = thumb ? (vertical ? thumb.offsetHeight : thumb.offsetWidth) : 0;
		const { x, y } = pointerRatio(event, element, inset);

		set(ctx, (vertical ? 1 - y : x) * max);
	});
	const fraction = (ctx) => clamp(valueOf(ctx), 0, max) / max;

	/* Stops follow the thumb's travel, so the color under its center is the
	   value's own. */
	const background = (ctx) => {
		const colors = trackStops(ctx.display(), space, channel);
		const stops = colors.map((color, index) => `${color} ${travel(index / (colors.length - 1))}`);
		const gradient = `linear-gradient(${vertical ? "to top" : "to right"}, ${stops.join(", ")})`;

		return channel === "alpha" ? `${gradient}, ${CHECKER}` : gradient;
	};

	const thumb = el("div", {
		"data-slot": "color-picker-slider-thumb",
		class: THUMB_CLASS,
		style: link.map((ctx) => (vertical
			? { left: "50%", top: travel(1 - fraction(ctx)) }
			: { left: travel(fraction(ctx)), top: "50%" }), {})
	});

	const node = el("div", Object.assign({
		role: "slider",
		"aria-label": link.map((ctx) => ctx.i18n.labels[channel]),
		"aria-orientation": orientation,
		"aria-valuemin": "0",
		"aria-valuemax": String(max * scale),
		"aria-valuenow": link.map((ctx) => String(Number((valueOf(ctx) * scale).toFixed(3)))),
		"aria-valuetext": link.map((ctx) => channelValueText(ctx.display(), space, channel, ctx.i18n)),
		dir: "ltr",
		"data-slot": "color-picker-slider",
		"data-channel": channel,
		"data-orientation": orientation,
		"data-dragging": drag.dragging,
		style: link.map((ctx) => Object.assign({ background: background(ctx) }, own.style), own.style || {}),
		onkeydown: keyStep(link, own, step, (ctx, delta) => set(ctx, snap(valueOf(ctx), step) + delta)),
		onpointerdown: drag.onpointerdown,
		onpointermove: drag.onpointermove,
		onpointerup: drag.onpointerup,
		onpointercancel: drag.onpointercancel
	}, controlAttributes(link), rest, {
		class: cn(CONTROL_CLASS, EDGE_CLASS, SLIDER_CLASS, own.class)
	}), thumb);

	return link.attach(node);
};

/* Hue 0 at the top, increasing clockwise, as a conic gradient starts. The
   ring is a masked layer of its own, so the thumb and its focus ring are
   never masked with it. */
const WHEEL_RING_CLASS = "forced-color-adjust-none pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)] mask-[radial-gradient(farthest-side,transparent_calc(100%-var(--color-picker-wheel-thickness)),#000_calc(100%-var(--color-picker-wheel-thickness)+1px))]";

const WHEEL_HOLE_CLASS = "absolute inset-[calc(50%-(50%-var(--color-picker-wheel-thickness))*0.7071+var(--spacing)*1.5)] flex items-center justify-center";

/**
 * A hue ring. Children fill the square inscribed in its hole: an area there
 * gives the classic ring-and-square picker. `--color-picker-wheel-thickness`
 * sets the ring's width.
 */
export const ColorPickerWheel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "onkeydown"]);
	const link = pickerLink();
	const hueOf = (ctx) => toSpace(ctx.display(), "hsv")[0];
	const set = (ctx, next) => ctx.emit(withChannel(ctx.getColor(), "hsv", "hue", wrapHue(Math.round(next))));
	const drag = dragHandlers(link, (event, element, ctx) => {
		const rect = element.getBoundingClientRect();
		const x = event.clientX - rect.left - rect.width / 2;
		const y = event.clientY - rect.top - rect.height / 2;

		set(ctx, (Math.atan2(x, -y) * 180) / Math.PI);
	});
	const radius = "(50% - var(--color-picker-wheel-thickness) / 2)";

	/* Only the ring starts a drag. The thumb rides the ring's middle, so the
	   hole's edge is that radius times two, less the outer radius. */
	const onPointerDown = (event) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const thumbNode = event.currentTarget.querySelector("[data-slot=color-picker-wheel-thumb]");
		const thumb = thumbNode ? thumbNode.getBoundingClientRect() : null;

		if(thumb) {
			const centerX = rect.left + rect.width / 2;
			const centerY = rect.top + rect.height / 2;
			const middle = Math.hypot(thumb.left + thumb.width / 2 - centerX, thumb.top + thumb.height / 2 - centerY);
			const inner = 2 * middle - rect.width / 2;
			const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);

			if(distance < inner - 2) {
				return;
			}
		}

		drag.onpointerdown(event);
	};

	const thumb = el("div", {
		"data-slot": "color-picker-wheel-thumb",
		class: THUMB_CLASS,
		style: link.map((ctx) => {
			const angle = (hueOf(ctx) * Math.PI) / 180;

			return {
				left: `calc(50% + ${radius} * ${Math.sin(angle)})`,
				top: `calc(50% - ${radius} * ${Math.cos(angle)})`
			};
		}, {})
	});

	const track = el("div", Object.assign({
		role: "slider",
		"aria-label": link.map((ctx) => ctx.i18n.labels.hue),
		"aria-valuemin": "0",
		"aria-valuemax": "360",
		"aria-valuenow": link.map((ctx) => String(Math.round(hueOf(ctx)))),
		"aria-valuetext": link.map((ctx) => channelValueText(ctx.display(), "hsv", "hue", ctx.i18n)),
		"data-slot": "color-picker-wheel-track",
		"data-dragging": drag.dragging,
		class: cn(CONTROL_CLASS, "absolute inset-0 touch-none rounded-full"),
		onkeydown: keyStep(link, own, 1, (ctx, delta) => {
			const hue = hueOf(ctx);

			if(Number.isFinite(delta)) {
				set(ctx, Math.round(hue) + delta);
			} else {
				set(ctx, delta > 0 ? 359 : 0);
			}
		}),
		onpointerdown: onPointerDown,
		onpointermove: drag.onpointermove,
		onpointerup: drag.onpointerup,
		onpointercancel: drag.onpointercancel
	}, controlAttributes(link)), el("div", { class: WHEEL_RING_CLASS }), thumb);

	const node = el("div", Object.assign({ "data-slot": "color-picker-wheel" }, rest, {
		class: cn("relative size-48 shrink-0 [--color-picker-wheel-thickness:calc(var(--spacing)*5)]", own.class)
	}), track, children.length ? el("div", { class: WHEEL_HOLE_CLASS }, ...children) : null);

	return link.attach(node);
};

/* -------------------------------------------------------------------------- */
/*                                   Actions                                  */
/* -------------------------------------------------------------------------- */

const eyeDropperApi = () => (typeof window === "undefined" ? undefined : window.EyeDropper);

const actionButton = (args, defaults, setup) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["variant", "size", "onclick"]);
	const link = pickerLink();
	const extra = setup(link, own);
	const node = Button(Object.assign({
		type: "button",
		variant: own.variant || defaults.variant,
		size: own.size || defaults.size
	}, extra.attributes, rest), ...(children.length ? children : [extra.content]));

	node.addEventListener("click", (event) => {
		if(own.onclick) {
			own.onclick(event);
		}

		if(!event.defaultPrevented && link.ctx()) {
			extra.onClick(link.ctx(), event);
		}
	});

	return link.attach(node);
};

/**
 * Samples a color from anywhere on screen, keeping the current opacity.
 * Renders nothing where the browser has no EyeDropper (Firefox, Safari).
 */
export const ColorPickerEyeDropper = (...args) => {
	if(!eyeDropperApi()) {
		return null;
	}

	return actionButton(args, { variant: "ghost", size: "icon-sm" }, (link) => ({
		attributes: {
			disabled: link.map((ctx) => !ctx.editable(), false),
			"aria-label": link.map((ctx) => ctx.i18n.labels.eyeDropper),
			"data-slot": "color-picker-eye-dropper"
		},
		content: PipetteIcon({ "aria-hidden": "true" }),
		onClick: (ctx) => {
			const EyeDropper = eyeDropperApi();

			if(!EyeDropper) {
				return;
			}

			new EyeDropper().open().then(({ sRGBHex }) => {
				const picked = parseColor(sRGBHex);

				if(picked) {
					ctx.change(Object.assign({}, picked, { alpha: ctx.getColor().alpha }));
				}
			}, () => {
				/* Escape cancels the sampler with an AbortError. */
			});
		}
	}));
};

/**
 * Copies the value and confirms for a moment, in `format` or, by default,
 * the format on screen: what the fields show, else the picker's.
 */
export const ColorPickerCopy = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["format"]);
	const target = (ctx) => own.format || ctx.shownFormat();
	const copied = (ctx) => ctx.copied() === target(ctx);

	return actionButton([rest, ...children], { variant: "ghost", size: "icon-sm" }, (link) => ({
		attributes: {
			disabled: link.map((ctx) => ctx.disabled() || !ctx.color(), false),
			"aria-label": link.map((ctx) => (copied(ctx) ? ctx.i18n.labels.copied : ctx.i18n.labels.copy)),
			"aria-keyshortcuts": "Control+C Meta+C",
			"data-slot": "color-picker-copy",
			"data-copied": link.map((ctx) => (copied(ctx) ? "" : null))
		},
		content: () => (link.ctx() && copied(link.ctx()) ? CheckIcon({ "aria-hidden": "true" }) : CopyIcon({ "aria-hidden": "true" })),
		onClick: (ctx) => ctx.copy(target(ctx))
	}));
};

/**
 * Empties the value, for an optional color. It stays enabled while empty:
 * disabling itself on click would drop keyboard focus to the page.
 */
export const ColorPickerClear = (...args) => actionButton(args, { variant: "ghost", size: "sm" }, (link) => ({
	attributes: {
		disabled: link.map((ctx) => !ctx.editable(), false),
		"data-slot": "color-picker-clear"
	},
	content: link.map((ctx) => ctx.i18n.labels.clear, ""),
	onClick: (ctx) => ctx.change(null)
}));

/* -------------------------------------------------------------------------- */
/*                                   Fields                                   */
/* -------------------------------------------------------------------------- */

const FORMAT_FIELDS = {
	hex: { space: "rgb", channels: ["hex"] },
	rgb: { space: "rgb", channels: ["red", "green", "blue"] },
	hsl: { space: "hsl", channels: ["hue", "saturation", "lightness"] },
	hsb: { space: "hsv", channels: ["hue", "saturation", "brightness"] },
	oklch: { space: "oklch", channels: ["lightness", "chroma", "hue"] }
};

const channelText = (color, space, channel) => {
	if(channel === "hex") {
		return formatColor(Object.assign({}, color, { alpha: 1 }), "hex").slice(1).toUpperCase();
	}

	if(channel === "alpha") {
		return `${Math.round(color.alpha * 100)}%`;
	}

	const value = readChannel(color, space, channel);

	if(channel === "chroma") {
		return fixed(value, 3);
	}

	return space === "oklch" ? fixed(value, 1) : String(Math.round(value));
};

const FIELD_NUMBER = /^([+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+))\s*(%|°|deg|grad|rad|turn)?$/;

const ANGLE_UNITS = {
	rad: (value) => (value * 180) / Math.PI,
	grad: (value) => value * 0.9,
	turn: (value) => value * 360
};

const readHexText = (text, color) => {
	const digits = text.trim().replace(/^#/, "");
	const parsed = /^[\da-f]+$/i.test(digits) ? parseColor(digits) : null;

	if(!parsed) {
		return null;
	}

	return digits.length === 4 || digits.length === 8 ? parsed : Object.assign({}, parsed, { alpha: color.alpha });
};

/* A typed channel. Hex keeps the current opacity unless it carries its own.
   A number takes a comma decimal; % is a share of the channel's range, and a
   hue takes an angle unit and wraps, so -30 is 330. Anything else is null. */
const readChannelText = (text, color, space, channel) => {
	if(channel === "hex") {
		return readHexText(text, color);
	}

	const match = FIELD_NUMBER.exec(text.trim().toLowerCase());

	if(!match) {
		return null;
	}

	const value = Number(match[1].replace(",", "."));
	const unit = match[2];

	if(!Number.isFinite(value)) {
		return null;
	}

	if(channel === "hue") {
		if(unit === "%") {
			return null;
		}

		const degrees = ANGLE_UNITS[unit] ? ANGLE_UNITS[unit](value) : value;

		return withChannel(color, space, channel, wrapHue(degrees));
	}

	if(unit && unit !== "%") {
		return null;
	}

	if(channel === "alpha") {
		return Object.assign({}, color, { alpha: clamp(value / 100, 0, 1) });
	}

	const { max } = channelRange(space, channel);
	const scaled = unit === "%" ? (value * max) / 100 : value;

	return withChannel(color, space, channel, clamp(scaled, 0, max));
};

/* Arrows step a field, ten with Shift; Page keys always ten. A hue wraps. */
const STEP_KEYS = {
	ArrowUp: 1,
	ArrowDown: -1,
	PageUp: 10,
	PageDown: -10
};

/* Each field starts at its widest value plus padding, in ch. */
const fieldWidth = (channel, space) => {
	if(channel === "hex") {
		return "flex-[1_1_calc(5.8ch+0.75rem)] uppercase";
	}

	if(channel === "alpha") {
		return "flex-[1_1_calc(4.8ch+0.75rem)]";
	}

	if(space !== "oklch") {
		return "flex-[1_1_calc(3.25ch+0.75rem)]";
	}

	return channel === "lightness" ? "flex-[1_1_calc(3.7ch+0.75rem)]" : "flex-[1_1_calc(4.7ch+0.75rem)]";
};

/**
 * One channel as a borderless field for an `InputGroup`. Text is read on
 * blur and Enter; ArrowUp and ArrowDown step it, Shift by ten.
 * `channel` (a channel, or "hex" for the six hex digits), `colorSpace`.
 */
export const ColorPickerChannelInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "channel", "colorSpace", "onblur", "onkeydown", "oninput"]);
	const channel = own.channel;
	const space = channel === "hex" ? "rgb" : resolveSpace(channel, own.colorSpace);
	const { max } = channelRange(space, channel === "hex" ? "red" : channel);
	const link = pickerLink();
	const edit = state({ text: null });
	const currentText = () => {
		const ctx = link.ctx();

		return ctx ? channelText(ctx.display(), space, channel) : "";
	};
	const shown = () => (edit.text === null ? currentText() : edit.text);

	/* A number field is a spin button: a screen reader hears its range. */
	const spin = channel === "hex" ? {} : {
		role: "spinbutton",
		"aria-valuemin": "0",
		"aria-valuemax": String(channel === "alpha" ? 100 : max),
		"aria-valuenow": link.map((ctx) => String(channel === "alpha" ? Math.round(ctx.display().alpha * 100) : Number(channelText(ctx.display(), space, channel)))),
		"aria-valuetext": () => shown()
	};

	const commit = () => {
		const ctx = link.ctx();
		const text = edit.text;

		if(text === null || !ctx) {
			return;
		}

		edit.text = null;

		if(text === currentText()) {
			return;
		}

		const next = readChannelText(text, ctx.display(), space, channel);

		if(next) {
			ctx.change(next);
		}
	};

	const stepBy = (ctx, step, event) => {
		event.preventDefault();
		const from = readChannelText(shown(), ctx.display(), space, channel);

		if(!from) {
			return;
		}

		const unit = channel === "alpha" ? 0.01 : (channel === "chroma" ? 0.001 : 1);
		const delta = step * unit * (event.shiftKey ? 10 : 1);
		const top = channelRange(space, channel).max;
		const next = snap(readChannel(from, space, channel) + delta, unit);

		edit.text = null;
		ctx.change(withChannel(from, space, channel, channel === "hue" ? wrapHue(next) : clamp(next, 0, top)));
	};

	const input = InputGroupInput(Object.assign({
		id: uid("color-picker-channel"),
		inputmode: channel === "hex" ? "text" : "decimal",
		maxlength: channel === "hex" ? "9" : "8",
		disabled: link.map((ctx) => ctx.disabled(), false),
		readonly: link.map((ctx) => ctx.readOnly(), false),
		autocomplete: "off",
		autocorrect: "off",
		autocapitalize: "off",
		"aria-label": link.map((ctx) => ctx.i18n.labels[channel])
	}, spin, {
		"data-channel": channel,
		class: cn("h-auto min-w-0 self-stretch pr-1 pl-2 tabular-nums", fieldWidth(channel, space), own.class)
	}, rest));

	input.setAttribute("spellcheck", "false");
	syncValue(input, shown);
	escapeRevert(input, () => edit.text !== null, () => {
		edit.text = null;
	});

	input.addEventListener("input", (event) => {
		if(own.oninput) {
			own.oninput(event);
		}

		edit.text = input.value;
	});

	input.addEventListener("blur", (event) => {
		if(own.onblur) {
			own.onblur(event);
		}

		commit();
	});

	input.addEventListener("keydown", (event) => {
		if(own.onkeydown) {
			own.onkeydown(event);
		}

		const ctx = link.ctx();

		if(!ctx || event.defaultPrevented || copyOnShortcut(event, ctx)) {
			return;
		}

		const step = STEP_KEYS[event.key];

		if(event.key === "Enter") {
			commit();
		} else if(step && channel !== "hex" && ctx.editable()) {
			stepBy(ctx, step, event);
		}
	});

	return link.attach(input);
};

/* Full height, so the fields read as cells of one control. */
const divider = () => Separator({ orientation: "vertical", "aria-hidden": "true" });

/* The inline-start addon insets its button on the left only; this repeats
   the inset on the right. */
const FORMAT_ADDON_CLASS = "pr-1";

const formatMenu = (link, formats, shown, setFormat) => DropdownMenu(
	DropdownMenuTrigger(InputGroupButton({
		size: "xs",
		id: uid("color-picker-format"),
		disabled: link.map((ctx) => ctx.disabled(), false),
		"aria-label": link.map((ctx) => `${ctx.i18n.labels.format}, ${FORMAT_LABELS[shown()]}`),
		"data-slot": "color-picker-format-trigger",
		class: "gap-1 text-xs font-medium"
	}, () => FORMAT_LABELS[shown()], ChevronDownIcon({ "aria-hidden": "true" }))),
	DropdownMenuContent({ align: "start", class: "w-auto min-w-56" },
		DropdownMenuRadioGroup({ value: () => shown(), onValueChange: setFormat },
			...formats.map((item) => DropdownMenuRadioItem({ value: item },
				el("span", { class: "w-12 shrink-0 font-medium" }, FORMAT_LABELS[item]),
				el("span", { class: "text-muted-foreground truncate text-xs tabular-nums" },
					link.map((ctx) => formatColor(ctx.display(), item).replace(/^\w+\(|\)$/g, ""), ""))))))
);

/**
 * A format menu and the value's channels as joined fields: one hex field,
 * or three channels, plus opacity when the picker takes alpha. `format`
 * (controlled), `defaultFormat`, `onFormatChange`, `formats` (one hides the
 * menu). The shown format never changes what `onValueChange` emits.
 */
export const ColorPickerFields = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "format", "defaultFormat", "onFormatChange", "formats"]);
	const formats = own.formats || COLOR_PICKER_FORMATS;
	const menu = formats.length > 1;
	const link = pickerLink();
	const local = state({ format: null });
	const shown = () => {
		const controlled = read(own.format);

		if(controlled) {
			return controlled;
		}

		if(local.format) {
			return local.format;
		}

		const ctx = link.ctx();

		return own.defaultFormat || (ctx ? ctx.format : "hex");
	};
	const setFormat = (next) => {
		if(own.format === undefined) {
			local.format = next;
		}

		if(own.onFormatChange) {
			own.onFormatChange(next);
		}
	};

	/* The fields report the format they show, so a copy takes what is seen. */
	effect(() => {
		const ctx = link.ctx();

		if(ctx) {
			ctx.setFieldsFormat(shown());
		}
	});

	onDispose(() => {
		if(link.ctx()) {
			link.ctx().setFieldsFormat(null);
		}
	});

	const channels = () => {
		const ctx = link.ctx();

		if(!ctx) {
			return null;
		}

		const fields = FORMAT_FIELDS[shown()];

		return withBuilding(ctx, () => fields.channels.map((channel, index) => [
			menu || index > 0 ? divider() : null,
			ColorPickerChannelInput({ channel, colorSpace: fields.space })
		]));
	};

	/* Opacity keeps its own width at the end. */
	const opacity = () => {
		const ctx = link.ctx();

		if(!ctx || !ctx.alpha) {
			return null;
		}

		return withBuilding(ctx, () => [divider(), ColorPickerChannelInput({ channel: "alpha", class: "w-[calc(4.8ch+0.75rem)] flex-none" })]);
	};

	const node = InputGroup(Object.assign({
		dir: "ltr",
		"data-slot": "color-picker-fields",
		"data-disabled": link.map((ctx) => (ctx.disabled() ? "" : null))
	}, rest, {
		class: own.class
	}),
	menu ? InputGroupAddon({ align: "inline-start", class: FORMAT_ADDON_CLASS }, formatMenu(link, formats, shown, setFormat)) : null,
	el("div", { class: "flex min-w-0 flex-1 self-stretch" }, channels, opacity));

	return link.attach(node);
};

/* -------------------------------------------------------------------------- */
/*                                  Swatches                                  */
/* -------------------------------------------------------------------------- */

const OPTION_SELECTOR = "[data-slot=\"color-picker-swatch-item\"]:not([aria-disabled=\"true\"])";

const NAV_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];

/* Arrows move to the previous or next swatch in order, mirrored right to
   left, and Home and End to the ends: the listbox model, row or wrapped. */
const neighbor = (options, current, key, rtl) => {
	if(key === "Home") {
		return options[0];
	}

	if(key === "End") {
		return options[options.length - 1];
	}

	if(!current) {
		return options[0];
	}

	const forward = key === "ArrowDown" || key === (rtl ? "ArrowLeft" : "ArrowRight");

	return options[options.indexOf(current) + (forward ? 1 : -1)];
};

const SWATCHES_CLASS = "group/color-picker-swatches data-empty:focus-visible:outline-ring grid grid-cols-[repeat(auto-fill,var(--color-picker-swatch-size))] justify-between gap-x-1 gap-y-1.5 outline-none [--color-picker-swatch-size:calc(var(--spacing)*6)] aria-disabled:opacity-50 data-empty:focus-visible:outline-2 data-empty:focus-visible:outline-offset-2";

/* A 24px chip; the keyboard ring is an offset outline, so it never sits on
   the color. */
const SWATCH_ITEM_SQUARE = "rounded-sm";

const SWATCH_ITEM_CLASS = "forced-color-adjust-none relative flex size-(--color-picker-swatch-size) shrink-0 cursor-default items-center justify-center outline-offset-2 transition-[scale] duration-150 after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-foreground/10 not-aria-disabled:hover:scale-110 aria-disabled:opacity-40 motion-reduce:transition-none group-focus-visible/color-picker-swatches:data-active:outline-2 group-focus-visible/color-picker-swatches:data-active:outline-ring [&_svg]:size-3.5";

/* One preset, for a group (shape, active option) and a picker link. */
const buildSwatchItem = (props, group, link) => {
	const [own, rest] = pick(props, ["class", "style", "value", "label", "disabled", "onclick"]);
	const id = uid("color-picker-swatch");
	const parsed = parseColor(own.value);
	const colorOf = (ctx) => (parsed && !ctx.alpha ? Object.assign({}, parsed, { alpha: 1 }) : parsed);
	const selected = (ctx) => {
		const color = colorOf(ctx);
		const now = ctx.color();

		return Boolean(color) && Boolean(now) && formatColor(color, "hex") === formatColor(now, "hex");
	};
	const inactive = Boolean(own.disabled) || !parsed;
	/* The check reads like text on the swatch: one rule for both. */
	const check = (color) => (color && getForegroundColor(color, { light: "#fff", dark: "#000" })) || "#000";

	const node = el("div", Object.assign({
		id,
		role: "option",
		"aria-selected": link.map((ctx) => String(selected(ctx)), "false"),
		"aria-disabled": inactive ? "true" : null,
		"aria-label": link.map((ctx) => {
			if(own.label !== undefined) {
				return own.label;
			}

			return parsed ? ctx.i18n.functions.getColorName(colorOf(ctx)) : own.value;
		}),
		"data-slot": "color-picker-swatch-item",
		"data-active": () => (group() && group().activeId() === id ? "" : null),
		"data-selected": link.map((ctx) => (selected(ctx) ? "" : null)),
		class: () => cn(SWATCH_ITEM_CLASS, group() && group().shape === "circle" ? "rounded-full" : SWATCH_ITEM_SQUARE, own.class),
		style: link.map((ctx) => {
			const color = colorOf(ctx);

			return Object.assign({ background: swatchBackground(color), color: check(color) }, own.style);
		}, {}),
		onclick: (event) => {
			if(own.onclick) {
				own.onclick(event);
			}

			const ctx = link.ctx();

			if(event.defaultPrevented || inactive || !ctx || !ctx.editable()) {
				return;
			}

			if(group()) {
				group().setActiveId(id);
			}

			ctx.change(colorOf(ctx));
		}
	}, rest), when(() => Boolean(link.ctx()) && selected(link.ctx()), () => CheckIcon({ "aria-hidden": "true" })));

	return node;
};

/**
 * Preset colors as a listbox: one tab stop, arrow keys move through them in
 * order, Enter or Space picks. `colors` (strings or `{ value, label }`, or a
 * thunk), `shape: "square" | "circle"`; `--color-picker-swatch-size` sets the
 * chip size. Children (`ColorPickerSwatchItem`s) replace `colors`.
 */
export const ColorPickerSwatches = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "colors", "shape", "onkeydown", "onfocus"]);
	const link = pickerLink();
	const active = state({ id: null });
	const group = Object.freeze({
		shape: own.shape || "square",
		activeId: () => active.id,
		setActiveId: (id) => {
			active.id = id;
		}
	});
	const entries = () => (read(own.colors) || []).map((item) => (typeof item === "string" ? { value: item } : { value: item.value, label: item.label }));
	const items = children.length
		? children
		: [list(entries, (item, index) => `${index}-${item.value}`, (item) => buildSwatchItem({ value: item.value, label: item.label }, () => group, link))];

	const options = (node) => [...node.querySelectorAll(OPTION_SELECTOR)];
	const activate = (option) => {
		if(!option) {
			return;
		}

		active.id = option.id;

		if(option.scrollIntoView) {
			option.scrollIntoView({ block: "nearest" });
		}
	};

	const node = el("div", Object.assign({
		role: "listbox",
		tabindex: link.map((ctx) => (ctx.disabled() ? "-1" : "0"), "0"),
		"aria-label": link.map((ctx) => ctx.i18n.labels.swatches),
		"aria-activedescendant": () => active.id,
		"aria-disabled": link.map((ctx) => (ctx.disabled() ? "true" : null)),
		"aria-readonly": link.map((ctx) => (ctx.readOnly() ? "true" : null)),
		"data-slot": "color-picker-swatches",
		"data-empty": () => (active.id ? null : ""),
		onfocus: (event) => {
			if(own.onfocus) {
				own.onfocus(event);
			}

			if(event.target !== event.currentTarget) {
				return;
			}

			const found = active.id ? event.currentTarget.ownerDocument.getElementById(active.id) : null;

			if(!found) {
				const selected = event.currentTarget.querySelector(`${OPTION_SELECTOR}[aria-selected="true"]`);

				active.id = selected ? selected.id : null;
			}
		},
		onkeydown: (event) => {
			if(own.onkeydown) {
				own.onkeydown(event);
			}

			const ctx = link.ctx();

			if(!ctx || event.defaultPrevented || copyOnShortcut(event, ctx) || ctx.disabled()) {
				return;
			}

			const all = options(event.currentTarget);
			const current = all.find((option) => option.id === active.id);

			if(event.key === "Enter" || event.key === " ") {
				event.preventDefault();

				if(current) {
					current.click();
				}

				return;
			}

			if(!NAV_KEYS.includes(event.key)) {
				return;
			}

			event.preventDefault();
			const rtl = getComputedStyle(event.currentTarget).direction === "rtl";

			activate(neighbor(all, current, event.key, rtl) || current);
		}
	}, rest, {
		class: cn(SWATCHES_CLASS, own.class)
	}), ...items);

	SwatchesContext.provide(node, group);

	return link.attach(node);
};

/**
 * One preset inside `ColorPickerSwatches`. Selected while the picker's value
 * is this color. `value` (any color `parseColor` reads), `label`, `disabled`.
 */
export const ColorPickerSwatchItem = (...args) => {
	const { props } = parseArgs(args);
	const link = pickerLink();
	const box = state({ group: null });
	const node = buildSwatchItem(props, () => box.group, link);

	SwatchesContext.watch(node, (group) => {
		box.group = group;
	});

	return link.attach(node);
};
