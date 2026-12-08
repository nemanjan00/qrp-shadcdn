// Ported from ReUI's c-time-picker-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { uid, Field, FieldGroup, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { TimePicker, formatTimeValue, parseTimeValue } from "@nemanjan00/qrp-shadcdn/reui/time-picker";
/* The range cannot cross midnight: the start stops at 23:30, so the shortest
   meeting still ends by 23:45, the last 15-minute slot of the day. */
const STEP = 15;
const LATEST_END = 23 * 60 + 45;

/* Minutes since midnight, both ways, through the picker's own value format. */
function toMinutes(value) {
	const time = parseTimeValue(value);
	return time ? time.hour * 60 + time.minute : 0;
}
function fromMinutes(minutes) {
	return formatTimeValue({
		hour: Math.floor(minutes / 60),
		minute: minutes % 60,
		second: 0
	});
}

/* Plain text rather than Intl, so the server and the browser agree. */
function formatDuration(minutes) {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (hours === 0) return `${rest} min`;
	return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
export default function Pattern() {
	const id = uid("meeting");
	const s = state({
		start: "09:00",
		end: "10:00"
	});
	const changeStart = next => {
		/* React's setStart lands after this handler, so it reads the old start. */
		const start = s.start;
		s.start = next;
		if (!next || !s.end) return;
		/* The end moves by the same amount, so the meeting keeps its length.
       After a Clear there is no old start to shift from, so the end is only
       pushed past the new start when it would otherwise sit before it. */
		const shift = start ? toMinutes(next) - toMinutes(start) : 0;
		const shifted = Math.max(toMinutes(s.end) + shift, toMinutes(next) + STEP);
		s.end = fromMinutes(Math.min(shifted, LATEST_END));
	};
	return el("div", {
		class: "flex w-full max-w-sm flex-col gap-3"
	}, FieldGroup({
		class: "grid grid-cols-2"
	}, Field(FieldLabel({
		id: `${id}-start-label`,
		for: `${id}-start`
	}, "Start"), TimePicker({
		id: `${id}-start`,
		minuteStep: STEP,
		max: "23:30",
		value: () => s.start,
		onValueChange: changeStart,
		"aria-labelledby": `${id}-start-label`
	})), Field(FieldLabel({
		id: `${id}-end-label`,
		for: `${id}-end`
	}, "End"), TimePicker({
		id: `${id}-end`,
		minuteStep: STEP,
		min: () => s.start ? fromMinutes(toMinutes(s.start) + STEP) : undefined,
		value: () => s.end,
		onValueChange: value => {
			s.end = value;
		},
		"aria-labelledby": `${id}-end-label`
	}))), el("p", {
		role: "status",
		class: "text-muted-foreground text-sm"
	}, () => s.start && s.end ? `Duration: ${formatDuration(toMinutes(s.end) - toMinutes(s.start))}` : "Pick a start and an end time"));
}
