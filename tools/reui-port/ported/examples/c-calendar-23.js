// Ported from ReUI's c-calendar-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state, when } from "@nemanjan00/qrp";
import { Calendar, Card, CardAction, CardContent, CardHeader, CardTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";

// react-day-picker's date-fns locales; qrp-shadcdn's Calendar formats through
// Intl, so a locale is its BCP 47 tag (an object with a `code` works too).
const enUS = { code: "en-US" };
const zhCN = { code: "zh-CN" };
const localizedStrings = {
	en: {
		title: "Schedule a meeting",
		description: "Choose your preferred dates"
	},
	zh: {
		title: "安排会议",
		description: "选择您偏好的日期"
	}
};
export default function Pattern() {
	const s = state({
		locale: "en",
		dateRange: {
			from: new Date(2026, 1, 9),
			to: new Date(2026, 1, 17)
		},
		month: new Date(2026, 1, 9)
	});
	return Card(CardHeader({
		class: "flex items-center justify-between"
	}, CardTitle(() => localizedStrings[s.locale].title), CardAction(Select({
		value: () => s.locale,
		onValueChange: (value) => {
			s.locale = value;
		}
	}, SelectTrigger({
		class: "w-[60px]",
		"aria-label": "Select language"
	}, SelectValue({
		placeholder: "Language"
	})), SelectContent({
		align: "start",
		alignItemWithTrigger: false
	}, SelectItem({
		value: "zh"
	}, "Chinese"), SelectItem({
		value: "en"
	}, "English"))))), CardContent({
		class: "border-t pt-3"
	}, when(() => s.locale, (locale) => Calendar({
		mode: "range",
		selected: () => s.dateRange,
		onSelect: (value) => {
			s.dateRange = value;
		},
		// The displayed month lives here so a locale switch (which rebuilds
		// the Calendar) keeps it, as React keeps DayPicker's month state.
		month: [s, "month"],
		locale: locale === "zh" ? zhCN : enUS,
		numerals: "latn",
		class: "w-full bg-transparent p-0",
		buttonVariant: "ghost"
	}))));
}
