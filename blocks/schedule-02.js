/**
 * @block schedule-02
 * @title Weekly availability editor
 * @description Set working hours per weekday: a switch per day, start/end selects for enabled days, and a copy-to-all shortcut.
 * @categories schedule, settings, booking
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Label, NativeSelect, NativeSelectOption, Switch } from "@nemanjan00/qrp-shadcdn";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const HOURS = Array.from({ length: 15 }, (_, index) => `${String(index + 7).padStart(2, "0")}:00`);

export default function Schedule02() {
	const s = state({ week: DAYS.map((day, index) => ({ day, on: index < 5, from: "09:00", to: "17:00" })) });
	const set = (index, patch) => {
		s.week = s.week.map((entry, position) => (position === index ? { ...entry, ...patch } : entry));
	};
	const hourSelect = (index, key, label) => NativeSelect({ "aria-label": label, value: () => s.week[index][key], onchange: (event) => set(index, { [key]: event.target.value }) },
		HOURS.map((hour) => NativeSelectOption({ value: hour }, hour)));
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-2xl" },
			CardHeader(CardTitle("Weekly hours"), CardDescription("When people can book time with you.")),
			CardContent({ class: "flex flex-col divide-y" }, DAYS.map((day, index) => el("div", { class: "flex flex-wrap items-center gap-3 py-3" },
				el("div", { class: "flex w-36 items-center gap-3" },
					Switch({ id: `schedule-02-${index}`, checked: () => s.week[index].on, onCheckedChange: (on) => set(index, { on }) }),
					Label({ for: `schedule-02-${index}` }, day)),
				when(() => s.week[index].on,
					() => el("div", { class: "flex items-center gap-2" }, hourSelect(index, "from", `${day} start`), el("span", { class: "text-muted-foreground" }, "–"), hourSelect(index, "to", `${day} end`)),
					() => el("span", { class: "text-sm text-muted-foreground" }, "Unavailable")),
				index === 0 ? Button({ variant: "ghost", size: "sm", class: "ml-auto", onclick: () => {
					s.week = s.week.map((entry) => (entry.on ? { ...entry, from: s.week[0].from, to: s.week[0].to } : entry));
				} }, "Copy to all") : null)))));
}
