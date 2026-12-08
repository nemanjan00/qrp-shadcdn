// Ported from ReUI's c-date-selector-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when, effect, untracked } from "@nemanjan00/qrp";
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { DateSelector, DEFAULT_DATE_SELECTOR_I18N, formatDateValue } from "@nemanjan00/qrp-shadcdn/reui/date-selector";
import { Calendar, ChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Helper function to create i18n config from translations
const createI18nConfig = (translations) => ({ ...DEFAULT_DATE_SELECTOR_I18N, ...translations });

// Language-specific translations
const translations = {
	es: {
		selectDate: "Seleccionar fecha",
		apply: "Aplicar",
		cancel: "Cancelar",
		clear: "Limpiar",
		today: "Hoy",
		filterTypes: {
			is: "es",
			before: "antes de",
			after: "después de",
			between: "entre",
		},
		periodTypes: {
			day: "Día",
			month: "Mes",
			quarter: "Trimestre",
			halfYear: "Semestre",
			year: "Año",
		},
		months: [
			"Enero",
			"Febrero",
			"Marzo",
			"Abril",
			"Mayo",
			"Junio",
			"Julio",
			"Agosto",
			"Septiembre",
			"Octubre",
			"Noviembre",
			"Diciembre",
		],
		monthsShort: [
			"Ene",
			"Feb",
			"Mar",
			"Abr",
			"May",
			"Jun",
			"Jul",
			"Ago",
			"Sep",
			"Oct",
			"Nov",
			"Dic",
		],
		quarters: ["T1", "T2", "T3", "T4"],
		halfYears: ["S1", "S2"],
		weekdays: [
			"Domingo",
			"Lunes",
			"Martes",
			"Miércoles",
			"Jueves",
			"Viernes",
			"Sábado",
		],
		weekdaysShort: ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"],
		placeholder: "Seleccionar fecha...",
		rangePlaceholder: "Seleccionar rango de fechas...",
	},
	fr: {
		selectDate: "Sélectionner une date",
		apply: "Appliquer",
		cancel: "Annuler",
		clear: "Effacer",
		today: "Aujourd'hui",
		filterTypes: {
			is: "est",
			before: "avant",
			after: "après",
			between: "entre",
		},
		periodTypes: {
			day: "Jour",
			month: "Mois",
			quarter: "Trimestre",
			halfYear: "Semestre",
			year: "Année",
		},
		months: [
			"Janvier",
			"Février",
			"Mars",
			"Avril",
			"Mai",
			"Juin",
			"Juillet",
			"Août",
			"Septembre",
			"Octobre",
			"Novembre",
			"Décembre",
		],
		monthsShort: [
			"Jan",
			"Fév",
			"Mar",
			"Avr",
			"Mai",
			"Juin",
			"Juil",
			"Aoû",
			"Sep",
			"Oct",
			"Nov",
			"Déc",
		],
		quarters: ["T1", "T2", "T3", "T4"],
		halfYears: ["S1", "S2"],
		weekdays: [
			"Dimanche",
			"Lundi",
			"Mardi",
			"Mercredi",
			"Jeudi",
			"Vendredi",
			"Samedi",
		],
		weekdaysShort: ["Di", "Lu", "Ma", "Me", "Je", "Ve", "Sa"],
		placeholder: "Sélectionner une date...",
		rangePlaceholder: "Sélectionner une plage de dates...",
	},
	de: {
		selectDate: "Datum auswählen",
		apply: "Anwenden",
		cancel: "Abbrechen",
		clear: "Löschen",
		today: "Heute",
		filterTypes: {
			is: "ist",
			before: "vor",
			after: "nach",
			between: "zwischen",
		},
		periodTypes: {
			day: "Tag",
			month: "Monat",
			quarter: "Quartal",
			halfYear: "Halbjahr",
			year: "Jahr",
		},
		months: [
			"Januar",
			"Februar",
			"März",
			"April",
			"Mai",
			"Juni",
			"Juli",
			"August",
			"September",
			"Oktober",
			"November",
			"Dezember",
		],
		monthsShort: [
			"Jan",
			"Feb",
			"Mär",
			"Apr",
			"Mai",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Okt",
			"Nov",
			"Dez",
		],
		quarters: ["Q1", "Q2", "Q3", "Q4"],
		halfYears: ["H1", "H2"],
		weekdays: [
			"Sonntag",
			"Montag",
			"Dienstag",
			"Mittwoch",
			"Donnerstag",
			"Freitag",
			"Samstag",
		],
		weekdaysShort: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
		placeholder: "Datum auswählen...",
		rangePlaceholder: "Datumsbereich auswählen...",
	},
};

// Internationalization configurations
const i18nConfigs = {
	en: DEFAULT_DATE_SELECTOR_I18N,
	es: createI18nConfig(translations.es),
	fr: createI18nConfig(translations.fr),
	de: createI18nConfig(translations.de),
};

// Language metadata
const languageMetadata = {
	en: {
		label: "English",
		flag: "🇺🇸",
		dateFormat: "MM/dd/yyyy",
		weekStartsOn: 0,
		ui: {
			label: "Due date",
			hint: "Try: 2025, Q4, 05/10/2025",
			placeholder: "Select a date",
		},
	},
	es: {
		label: "Español",
		flag: "🇪🇸",
		dateFormat: "dd/MM/yyyy",
		weekStartsOn: 1,
		ui: {
			label: "Fecha de vencimiento",
			hint: "Prueba: 2025, T4, 05/10/2025",
			placeholder: "Seleccionar una fecha",
		},
	},
	fr: {
		label: "Français",
		flag: "🇫🇷",
		dateFormat: "dd/MM/yyyy",
		weekStartsOn: 1,
		ui: {
			label: "Date d'échéance",
			hint: "Essayez: 2025, T4, 05/10/2025",
			placeholder: "Sélectionner une date",
		},
	},
	de: {
		label: "Deutsch",
		flag: "🇩🇪",
		dateFormat: "dd.MM.yyyy",
		weekStartsOn: 1,
		ui: {
			label: "Fälligkeitsdatum",
			hint: "Versuchen Sie: 2025, Q4, 05.10.2025",
			placeholder: "Datum auswählen",
		},
	},
};

// Language options for the selector
const languageOptions = Object.entries(languageMetadata).map(([value, meta]) => ({
	value,
	label: meta.label,
	flag: meta.flag
}));

export default function Pattern() {
	const s = state({
		value: undefined,
		open: false,
		internalValue: undefined,
		currentLanguage: "fr"
	});

	// Get current language metadata and i18n config
	const currentMeta = () => languageMetadata[s.currentLanguage] || languageMetadata.en;
	const currentI18n = () => i18nConfigs[s.currentLanguage] || i18nConfigs.en;

	// useEffect([open, value]): reopening starts from the applied value.
	effect(() => {
		const open = s.open;
		const value = s.value;
		untracked(() => {
			if (open) {
				s.internalValue = value;
			}
		});
	});

	const formattedValue = () => (s.value ? formatDateValue(s.value, currentI18n(), currentMeta().dateFormat) : "");
	const displayText = () => formattedValue() || currentMeta().ui.placeholder;

	const handleApply = () => {
		s.value = s.internalValue;
		s.open = false;
	};
	const handleCancel = () => {
		s.internalValue = s.value;
		s.open = false;
	};

	return el("div", {
		class: "flex h-full w-full grow flex-col items-stretch gap-4"
	}, el("div", {
		class: "flex w-full justify-end"
	}, DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		class: "flex items-center gap-2"
	}, el("span", {}, () => currentMeta().flag), el("span", {}, () => currentMeta().label), lucideIcon("chevron-down", ChevronDown, {}))), DropdownMenuContent({
		align: "start"
	}, ...languageOptions.map(lang => DropdownMenuItem({
		onclick: () => {
			s.currentLanguage = lang.value;
		},
		class: "flex items-center gap-2"
	}, el("span", {}, lang.flag), el("span", {}, lang.label)))))), el("div", {
		class: "flex grow items-center justify-center"
	}, Dialog({
		open: [s, "open"]
	}, DialogTrigger({
		"data-slot": "dialog-trigger"
	}, Button({
		variant: "outline",
		class: "w-56 justify-start"
	}, lucideIcon("calendar", Calendar, {}), displayText)), DialogContent({
		class: "sm:max-w-lg",
		showCloseButton: false
	}, DialogHeader(DialogTitle(() => currentMeta().ui.label)),
	// The popup unmounts when closed: a fresh DateSelector per open.
	when(() => s.open, () => DateSelector({
		value: () => s.internalValue,
		onValueChange: value => {
			s.internalValue = value;
		},
		showInput: true,
		i18n: currentI18n,
		dayDateFormat: () => currentMeta().dateFormat,
		weekStartsOn: () => currentMeta().weekStartsOn
	})), DialogFooter(DialogClose({
		"data-slot": "dialog-close"
	}, Button({
		variant: "outline",
		onclick: handleCancel
	}, () => currentI18n().cancel)), Button({
		onclick: handleApply
	}, () => currentI18n().apply))))));
}
