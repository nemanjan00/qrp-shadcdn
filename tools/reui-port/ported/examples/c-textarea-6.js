// Ported from ReUI's c-textarea-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Textarea } from "@nemanjan00/qrp-shadcdn";

const MAX_CHARS = 280;

const counterClass = (length) => {
	const remaining = MAX_CHARS - length;

	if(remaining === 0) {
		return "text-destructive font-semibold";
	}

	return remaining <= 20 ? "text-warning" : "text-muted-foreground";
};

export default function Pattern() {
	const s = state({
		value: ""
	});

	// A controlled textarea: input past the limit is rolled back to the last
	// accepted value, and the box grows to fit its content.
	const handleInput = (event) => {
		const textarea = event.target;

		if(textarea.value.length <= MAX_CHARS) {
			s.value = textarea.value;
		} else {
			textarea.value = s.value;
		}

		textarea.style.height = "auto";
		textarea.style.height = `${textarea.scrollHeight}px`;
	};

	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, Field({
		class: "w-full"
	}, el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "auto-resize-textarea"
	}, "Bio"), el("span", {
		class: () => `text-xs tabular-nums ${counterClass(s.value.length)}`
	}, () => s.value.length, "/", MAX_CHARS)), Textarea({
		id: "auto-resize-textarea",
		value: () => s.value,
		oninput: handleInput,
		placeholder: "Tell us about yourself...",
		rows: 2,
		class: "resize-none overflow-hidden"
	})));
}
