/**
 * reui/rating.js — Rating: read-only or clickable stars, partial stars for
 * decimal scores. `rating` (number, thunk, or `[state, "key"]`), `maxRating`,
 * `size: "sm" | "default" | "lg"`, `showValue`, `starClassName` (styles the
 * value), `editable`, `onRatingChange`.
 * Ported from ReUI (https://reui.io/docs/components/rating, MIT, Keenthemes).
 */

import { el, state, list } from "@nemanjan00/qrp";
import { parseArgs, pick, variants, cn, read } from "../utils/index.js";
import { StarIcon } from "../icons/index.js";

export const ratingVariants = variants("flex items-center", {
	variants: {
		size: {
			sm: "gap-2",
			default: "gap-2.5",
			lg: "gap-3"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

export const ratingStarVariants = variants("", {
	variants: {
		size: {
			sm: "w-4 h-4",
			default: "w-5 h-5",
			lg: "w-6 h-6"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

export const ratingValueVariants = variants("text-muted-foreground w-5", {
	variants: {
		size: {
			sm: "text-xs",
			default: "text-sm",
			lg: "text-base"
		}
	},
	defaultVariants: {
		size: "default"
	}
});

/**
 * @param {object} props
 * @param {number|Function|Array} props.rating score, thunk, or [state, key]; decimals draw partial stars
 * @param {number} [props.maxRating] number of stars (default 5)
 * @param {("sm"|"default"|"lg")} [props.size]
 * @param {boolean} [props.showValue] show the score as a number
 * @param {string} [props.starClassName] classes for the value span
 * @param {boolean} [props.editable] stars take clicks and preview on hover
 * @param {Function} [props.onRatingChange] (rating) => void, whole numbers 1..maxRating
 */
export const Rating = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "rating", "maxRating", "size", "showValue", "starClassName", "editable", "onRatingChange"]);
	const maxRating = own.maxRating === undefined ? 5 : own.maxRating;
	const hover = state({ rating: null });
	const rating = () => {
		const value = own.rating;

		if(Array.isArray(value)) {
			return value[0][value[1]];
		}

		return read(value);
	};
	const display = () => (own.editable && hover.rating !== null ? hover.rating : rating());
	const choose = (value) => {
		if(!own.editable) {
			return;
		}
		if(Array.isArray(own.rating)) {
			own.rating[0][own.rating[1]] = value;
		}
		if(own.onRatingChange) {
			own.onRatingChange(value);
		}
	};
	const starClass = ratingStarVariants({ size: own.size });
	const star = (index) => el("div", {
		class: cn("relative", own.editable && "cursor-pointer"),
		onclick: () => choose(index),
		onmouseenter: () => {
			if(own.editable) {
				hover.rating = index;
			}
		},
		onmouseleave: () => {
			if(own.editable) {
				hover.rating = null;
			}
		}
	},
	StarIcon({ "data-slot": "rating-star-empty", class: cn(starClass, "text-muted-foreground/30") }),
	el("div", {
		class: "absolute inset-0 overflow-hidden",
		style: () => {
			const value = display();
			const filled = value >= index;
			const partial = value > index - 1 && value < index;

			return { width: filled ? "100%" : `${partial ? (value - (index - 1)) * 100 : 0}%` };
		}
	}, StarIcon({ "data-slot": "rating-star-filled", class: cn(starClass, "fill-yellow-400 text-yellow-400") })));

	return el("div", Object.assign({ "data-slot": "rating" }, rest, {
		class: ratingVariants({ size: own.size, class: own.class })
	}),
	el("div", { class: "flex items-center" },
		list(() => Array.from({ length: maxRating }, (_, i) => i + 1), (index) => index, star)),
	own.showValue
		? el("span", {
			"data-slot": "rating-value",
			class: cn(ratingValueVariants({ size: own.size }), own.starClassName)
		}, () => Number(display()).toFixed(1))
		: null);
};
