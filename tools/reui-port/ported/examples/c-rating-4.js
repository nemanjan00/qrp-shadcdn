// Ported from ReUI's c-rating-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { toast } from "@nemanjan00/qrp-shadcdn";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
export default function Pattern() {
	const s = state({
		productRating: 0
	});
	const handleRatingChange = rating => {
		s.productRating = rating;
		toast.success("Rated {rating} out of 5", {
			description: `Rated ${rating} out of 5`
		});
	};
	return el("div", {
		class: "space-y-8"
	}, Rating({
		value: () => s.productRating,
		editable: true,
		onValueChange: handleRatingChange,
		showValue: true
	}));
}
