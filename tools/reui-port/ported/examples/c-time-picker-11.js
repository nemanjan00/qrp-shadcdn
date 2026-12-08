// Ported from ReUI's c-time-picker-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { TimePicker, TimePickerPanel } from "@nemanjan00/qrp-shadcdn/reui/time-picker";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/* Module scope keeps each `i18n` object stable, so the picker merges it
   with the English defaults once, not on every render. English is the
   default config, so it passes none. */
const LOCALES = [{
	lang: "en",
	name: "English",
	dir: "ltr",
	hourCycle: 12
}, {
	lang: "de",
	name: "Deutsch",
	dir: "ltr",
	/* A 24-hour clock has no period column, so `period`, `am` and `pm` are
     left out. */
	hourCycle: 24,
	i18n: {
		labels: {
			placeholder: "Uhrzeit wählen",
			hour: "Stunde",
			minute: "Minute",
			second: "Sekunde",
			now: "Jetzt",
			clear: "Löschen",
			confirm: "OK",
			panelLabel: "Uhrzeit wählen",
			openPicker: "Zeitauswahl öffnen"
		}
	}
}, {
	lang: "zh",
	name: "中文",
	dir: "ltr",
	hourCycle: 12,
	/* 上午 and 下午 come before the time, so the period column leads. */
	periodPosition: "start",
	i18n: {
		labels: {
			placeholder: "选择时间",
			hour: "时",
			minute: "分",
			second: "秒",
			period: "上午/下午",
			am: "上午",
			pm: "下午",
			now: "现在",
			clear: "清除",
			confirm: "确定",
			panelLabel: "选择时间",
			openPicker: "打开时间选择器"
		}
	}
}, {
	lang: "ar",
	name: "العربية",
	dir: "rtl",
	hourCycle: 12,
	i18n: {
		labels: {
			placeholder: "اختر الوقت",
			hour: "الساعة",
			minute: "الدقيقة",
			second: "الثانية",
			period: "ص/م",
			am: "ص",
			pm: "م",
			now: "الآن",
			clear: "مسح",
			confirm: "تم",
			panelLabel: "اختر الوقت",
			openPicker: "فتح منتقي الوقت"
		},
		functions: {
			/* A string map rather than Intl, so the server and the browser print
         the same digits. Column typeahead accepts both digit sets. */
			formatSegment: value => String(value).padStart(2, "0").replace(/\d/g, digit => ARABIC_DIGITS[Number(digit)])
		}
	}
}];
export default function Pattern() {
	/* One value for every tab: the language changes the labels and the
     clock, never the stored `HH:mm`. */
	const s = state({
		value: "14:30"
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-sm flex-col gap-3"
	}, Tabs({
		defaultValue: "en"
	}, TabsList(LOCALES.map(locale => TabsTrigger({
		value: locale.lang,
		lang: locale.lang
	}, locale.name))), LOCALES.map(locale => TabsContent({
		value: locale.lang
	}, el("div", {
		dir: locale.dir,
		lang: locale.lang
	}, Card({
		class: "w-fit py-0"
	}, TimePicker({
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		},
		hourCycle: locale.hourCycle,
		periodPosition: locale.periodPosition,
		i18n: locale.i18n
	}, TimePickerPanel())))))), el("p", {
		role: "status",
		class: "text-muted-foreground text-sm"
	}, () => s.value ? `Stored as ${s.value} in every language` : "No time stored"));
}
