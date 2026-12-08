// Ported from ReUI's c-calendar-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		date: new Date()
	});
	// The Calendar's year control reports a change event; a Select gives a
	// value, so hand it over as one.
	const handleCalendarChange = (value, onChange) => onChange({ target: { value: String(value) } });
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		captionLayout: "dropdown-years",
		classNames: {
			nav: "flex items-center w-full absolute top-0 inset-x-0 justify-between pointer-events-none [&>button]:pointer-events-auto"
		},
		components: {
			DropdownNav: (props) => {
				return el("div", {
					class: "flex w-full items-center justify-center gap-3 [&>span]:text-sm [&>span]:font-medium"
				}, props.children);
			},
			YearsDropdown: (props) => {
				return Select({
					onValueChange: (value) => {
						if(value == null || !props.onChange) {
							return;
						}
						handleCalendarChange(value, props.onChange);
					},
					value: String(props.value)
				}, SelectTrigger(SelectValue()), SelectContent(props.options?.map((option) => SelectItem({
					disabled: option.disabled,
					value: String(option.value)
				}, option.label))));
			}
		},
		defaultMonth: new Date(),
		mode: "single",
		onSelect: (value) => {
			s.date = value;
		},
		selected: () => s.date,
		startMonth: new Date(1980, 6)
	})));
}
