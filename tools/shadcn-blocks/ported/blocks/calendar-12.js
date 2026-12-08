// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-12: calendar-12/calendar-12.tsx.
import { state, when } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent, CardDescription, CardHeader, CardTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
// react-day-picker's locale objects are date-fns locales plus aria `labels`;
// qrp-shadcdn's Calendar takes the BCP 47 tag (Intl does the names), the same
// `labels` (react-day-picker's Spanish ones, below) and the week start.
// react-day-picker captions read "LLLL y" ("septiembre 2025"), where Intl's
// long month-and-year has "de" in Spanish, so the caption is formatted here.
const caption = (tag) => (month) => `${month.toLocaleDateString(tag, { month: "long" })} ${month.getFullYear()}`;
const fullDate = (tag) => (date) => date.toLocaleDateString(tag, { dateStyle: "full" });
const SPANISH_LABELS = {
	labelNav: "Barra de navegación",
	labelPrevious: "Ir al mes anterior",
	labelNext: "Ir al mes siguiente",
	labelGrid: caption("es"),
	labelDayButton: (date, modifiers) => `${modifiers.today ? "Hoy, " : ""}${fullDate("es")(date)}${modifiers.selected ? ", seleccionado" : ""}`,
	labelGridcell: (date, modifiers) => `${modifiers.today ? "Hoy, " : ""}${fullDate("es")(date)}`,
	labelWeekNumber: (weekNumber) => `Semana ${weekNumber}`,
	labelWeekNumberHeader: "Número de semana",
	labelMonthDropdown: "Elegir el mes",
	labelYearDropdown: "Elegir el año"
};
const LOCALES = {
	en: { locale: "en-US", weekStartsOn: 0, formatters: { formatCaption: caption("en-US") } },
	es: { locale: { code: "es", labels: SPANISH_LABELS }, weekStartsOn: 1, formatters: { formatCaption: caption("es") } }
};
const localizedStrings = {
	en: {
		title: "Book an appointment",
		description: "Select the dates for your appointment"
	},
	es: {
		title: "Reserva una cita",
		description: "Selecciona las fechas para tu cita"
	}
};
export default function Calendar12() {
	const s = state({
		locale: "es",
		dateRange: {
			from: new Date(2025, 8, 9),
			to: new Date(2025, 8, 17)
		}
	});
	return Card(CardHeader({
		class: "relative border-b"
	}, CardTitle(() => localizedStrings[s.locale].title), CardDescription(() => localizedStrings[s.locale].description), Select({
		value: [s, "locale"]
	}, SelectTrigger({
		class: "absolute right-4 top-4 w-[100px]"
	}, SelectValue({
		placeholder: "Language"
	})), SelectContent({
		position: "item-aligned",
		align: "end"
	}, SelectItem({
		value: "es"
	}, "Español"), SelectItem({
		value: "en"
	}, "English")))), CardContent({
		class: "pt-4"
	}, when(() => s.locale, (locale) => Calendar({
		mode: "range",
		selected: [s, "dateRange"],
		defaultMonth: s.dateRange?.from,
		numberOfMonths: 2,
		...LOCALES[locale],
		class: "bg-transparent p-0",
		buttonVariant: "outline"
	}))));
}
