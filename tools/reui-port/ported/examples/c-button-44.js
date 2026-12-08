// Ported from ReUI's c-button-44 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state, effect, onDispose } from "@nemanjan00/qrp";
import { Button, Spinner } from "@nemanjan00/qrp-shadcdn";
import { Check } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const SAVE_TAKES = 900;
const SAVED_FOR = 2000;

export default function Pattern() {
	const s = state({
		status: "idle"
	});
	const timers = new Set();
	const later = (ms, run) => {
		const timer = setTimeout(() => {
			timers.delete(timer);
			run();
		}, ms);

		timers.add(timer);
	};

	onDispose(() => timers.forEach(clearTimeout));

	// "Saved" falls back to idle after a while.
	effect(() => {
		if(s.status === "success") {
			later(SAVED_FOR, () => {
				s.status = "idle";
			});
		}
	});

	return Button({
		onclick: () => {
			if(s.status !== "idle") {
				return;
			}

			s.status = "loading";
			later(SAVE_TAKES, () => {
				s.status = "success";
			});
		},
		disabled: () => s.status === "loading",
		"aria-busy": () => String(s.status === "loading"),
		"aria-live": "polite",
		class: "min-w-32"
	}, () => {
		if(s.status === "loading") {
			return [Spinner({ "aria-hidden": "true" }), "Saving…"];
		}

		if(s.status === "success") {
			return [lucideIcon("check", Check, { "aria-hidden": "true" }), "Saved"];
		}

		return "Save changes";
	});
}
