// Ported from ReUI's c-emoji-picker-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Card } from "@nemanjan00/qrp-shadcdn";
import { EmojiPicker, EmojiPickerPanel } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
export default function Pattern() {
	// Controlled, as an inline picker usually feeds a form. Nothing echoes it:
	// the footer preview falls back to it and the panel announces each pick.
	const s = state({
		value: null
	});
	return (// Card has no flush size, so `py-0` keeps its padding off the panel's own
	// insets; `w-fit` hugs the panel when the parent is not a flex row.
		Card({
			class: "w-fit py-0"
		}, EmojiPicker({
			value: () => s.value,
			onValueChange: value => {
				s.value = value;
			}
		}, EmojiPickerPanel()))
	);
}
