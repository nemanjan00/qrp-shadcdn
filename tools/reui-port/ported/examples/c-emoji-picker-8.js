// Ported from ReUI's c-emoji-picker-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardAction, CardDescription, CardHeader, CardTitle, NativeSelect, NativeSelectOption, uid } from "@nemanjan00/qrp-shadcdn";
import { EmojiPicker, EmojiPickerCategories, EmojiPickerFooter, EmojiPickerList, EmojiPickerPanel, EmojiPickerPreview, EmojiPickerSearch, EmojiPickerSkinTone } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
/* Emoji names, keywords and category labels come from each locale's data.
   These are the picker's own strings and the copy around it. No `panel`
   label: the card title names the panel instead. English needs no
   overrides, the picker's defaults are English. */
const LOCALES = {
	en: {
		name: "English",
		language: "Language",
		title: "Status emoji",
		description: "Shown next to your name."
	},
	de: {
		name: "Deutsch",
		language: "Sprache",
		title: "Status-Emoji",
		description: "Wird neben deinem Namen angezeigt.",
		i18n: {
			labels: {
				search: "Emoji suchen",
				clearSearch: "Suche löschen",
				list: "Emojis",
				categories: "Emoji-Kategorien",
				frequent: "Häufig verwendet",
				searchResults: "Suchergebnisse",
				skinTone: "Hautfarbe",
				skinTones: ["Standard", "Hell", "Mittelhell", "Mittel", "Mitteldunkel", "Dunkel"],
				empty: "Keine Emojis gefunden",
				emptyHint: "Versuche ein anderes Wort",
				loading: "Emojis werden geladen",
				error: "Emojis konnten nicht geladen werden",
				retry: "Erneut versuchen",
				preview: "Wähle ein Emoji"
			},
			functions: {
				formatResultCount: count => count === 1 ? "1 Emoji gefunden" : `${count} Emojis gefunden`,
				formatSelected: label => `${label} ausgewählt`
			}
		}
	},
	fr: {
		name: "Français",
		language: "Langue",
		title: "Emoji de statut",
		description: "Affiché à côté de votre nom.",
		i18n: {
			labels: {
				search: "Rechercher un emoji",
				clearSearch: "Effacer la recherche",
				list: "Emojis",
				categories: "Catégories d'emojis",
				frequent: "Fréquemment utilisés",
				searchResults: "Résultats",
				skinTone: "Teint",
				skinTones: ["Par défaut", "Clair", "Moyennement clair", "Moyen", "Moyennement foncé", "Foncé"],
				empty: "Aucun emoji trouvé",
				emptyHint: "Essayez un autre mot",
				loading: "Chargement des emojis",
				error: "Impossible de charger les emojis",
				retry: "Réessayer",
				preview: "Choisissez un emoji"
			},
			functions: {
				// French plurals start at 2; 0 and 1 stay singular.
				formatResultCount: count => count > 1 ? `${count} emojis trouvés` : `${count} emoji trouvé`,
				// "Sélection" agrees with any label, where "sélectionné" would
				// need the emoji name's gender.
				formatSelected: label => `Sélection : ${label}`
			}
		}
	},
	ja: {
		name: "日本語",
		language: "言語",
		title: "ステータスの絵文字",
		description: "名前の横に表示されます。",
		i18n: {
			labels: {
				search: "絵文字を検索",
				clearSearch: "検索をクリア",
				list: "絵文字",
				categories: "絵文字のカテゴリ",
				frequent: "よく使う絵文字",
				searchResults: "検索結果",
				skinTone: "肌の色",
				skinTones: ["標準", "明るい", "やや明るい", "中間", "やや暗い", "暗い"],
				empty: "絵文字が見つかりません",
				emptyHint: "別の言葉で検索してください",
				loading: "絵文字を読み込み中",
				error: "絵文字を読み込めませんでした",
				retry: "再試行",
				preview: "絵文字を選択"
			},
			functions: {
				formatResultCount: count => `${count}件の絵文字`,
				formatSelected: label => `${label}を選択しました`
			}
		}
	}
};
const LOCALE_KEYS = Object.keys(LOCALES);
export default function Pattern() {
	// Boots in German: the localized state is the point, not English.
	const s = state({
		locale: "de",
		query: ""
	});
	// Controlled so a language switch can clear it: a French word searched
	// against Japanese data finds nothing.

	const titleId = uid("title");
	// Read per locale, so a language switch re-renders each string.
	const copy = key => () => LOCALES[s.locale][key];
	return (// `lang` switches the screen reader's voice and gives Japanese a
	// Japanese font. `pb-0` lets the picker's own footer close the card.
		// The stock Card has no `size`: these classes give it the sm card's
		// --card-spacing, which the panel's insets below are set from.
		Card({
			size: "sm",
			class: "w-full max-w-sm [--card-spacing:--spacing(4)] gap-(--card-spacing) py-(--card-spacing) pb-0",
			lang: () => s.locale
		}, CardHeader({
			class: "gap-1 px-(--card-spacing)"
		}, CardTitle({
			id: titleId,
			class: "text-sm leading-normal font-medium"
		}, copy("title")), CardDescription(copy("description")), CardAction({
			// utils/merge.js folds row-span into row-start, so the stock
			// CardAction loses its row-span-2; restored here.
			class: "[grid-row:1/span_2]"
		}, NativeSelect({
			"aria-label": copy("language"),
			value: () => s.locale,
			onchange: event => {
				s.locale = event.target.value;
				s.query = "";
			}
		}, LOCALE_KEYS.map(key => NativeSelectOption({
			value: key,
			lang: key
		}, LOCALES[key].name))))), EmojiPicker({
			defaultValue: null,
			locale: () => s.locale,
			columns: "auto",
			i18n: copy("i18n"),
			query: () => s.query,
			onQueryChange: value => {
				s.query = value;
			},
			"aria-labelledby": titleId
		}, EmojiPickerPanel({
			style: {
				"--emoji-picker-padding": "var(--card-spacing)",
				"--emoji-picker-gutter": "calc(var(--card-spacing) - (var(--emoji-picker-cell) - var(--emoji-picker-emoji)) / 2)"
			}
		}, el("div", {
			class: "px-(--emoji-picker-padding) pb-2"
		}, EmojiPickerSearch()), EmojiPickerCategories(), EmojiPickerList(), EmojiPickerFooter(EmojiPickerPreview(), EmojiPickerSkinTone()))))
	);
}
