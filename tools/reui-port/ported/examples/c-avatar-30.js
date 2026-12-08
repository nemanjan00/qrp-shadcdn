// Ported from ReUI's c-avatar-30 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when, onDispose } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Spinner } from "@nemanjan00/qrp-shadcdn";

const TOGGLE_MS = 2000;

export default function Pattern() {
	const s = state({
		loading: true
	});
	// Toggle the loading state every 2 seconds.
	const interval = setInterval(() => {
		s.loading = !s.loading;
	}, TOGGLE_MS);

	onDispose(() => clearInterval(interval));

	return el("div", {
		class: "relative"
	}, Avatar(AvatarImage({
		src: "https://github.com/shadcn.png",
		alt: "@shadcn"
	}), AvatarFallback("CN")), when(() => s.loading, () => el("div", {
		class: "bg-background/60 absolute inset-0 flex items-center justify-center rounded-full"
	}, Spinner({
		class: "text-primary"
	}))));
}
