// Ported from ReUI's c-calendar-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";

export default function Pattern() {
	const s = state({
		date: new Date()
	});

	// The Calendar's month/year controls report a change event; a Select gives
	// a value, so hand it over as one.
	const handleCalendarChange = (value, onChange) => onChange({ target: { value: String(value) } });

	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		captionLayout: "dropdown",
		classNames: {
			month_caption: "mx-0"
		},
		components: {
			Dropdown: (props) => Select({
				onValueChange: (value) => {
					if(props.onChange && value !== null) {
						handleCalendarChange(value, props.onChange);
					}
				},
				value: String(props.value)
			}, SelectTrigger({
				class: "first:grow"
			}, SelectValue(props.options?.find((option) => option.value === props.value)?.label)), SelectContent({
				align: "start"
			}, props.options?.map((option) => SelectItem({
				disabled: option.disabled,
				value: String(option.value)
			}, option.label)))),
			DropdownNav: (props) => el("div", {
				class: "flex w-full items-center gap-2"
			}, props.children)
		},
		defaultMonth: new Date(),
		hideNavigation: true,
		mode: "single",
		onSelect: (value) => {
			s.date = value;
		},
		selected: () => s.date,
		startMonth: new Date(1980, 6)
	})));
}
