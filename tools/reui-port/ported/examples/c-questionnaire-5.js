// Ported from ReUI's c-questionnaire-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoices, QuestionnaireDescription, QuestionnaireError, QuestionnaireInput, QuestionnaireItem, QuestionnaireNext, QuestionnairePrevious, QuestionnaireProgress, QuestionnaireSkip, QuestionnaireSubmit, QuestionnaireTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
const CURRENT = [{
	value: "sheets",
	label: "Spreadsheets on a shared drive"
}, {
	value: "legacy",
	label: "An in-house tool"
}, {
	value: "vendor",
	label: "Another vendor"
}];
const WATCH = [{
	value: "fields",
	label: "Custom fields we cannot lose"
}, {
	value: "exports",
	label: "Historical exports"
}, {
	value: "sso",
	label: "Single sign-on"
}];
const WINDOWS = [{
	value: "weekend",
	label: "A weekend"
}, {
	value: "evening",
	label: "A weekday evening"
}, {
	value: "anytime",
	label: "Any time, we can take downtime"
}];

// Omitting required from this one entry is the whole switch. Skip renders only
// while the active item is optional, so it appears on the middle question and
// on neither of its neighbours.
//
// Optional does not mean passable. An item counts as satisfied when it is
// answered, skipped or disabled, so the visitor still has to declare one way
// or the other before Next will move off the middle question.
const ITEMS = [{
	name: "from",
	required: true
}, {
	name: "watch"
}, {
	name: "window",
	required: true
}];
const WATCH_BADGE = {
	answered: {
		label: "Optional - answered",
		variant: "primary-light"
	},
	skipped: {
		label: "Optional - skipped",
		variant: "outline"
	},
	unanswered: {
		label: "Optional - not answered",
		variant: "secondary"
	}
};
// The optional question takes a written note as well as three choices, and
// either of them marks it answered. An entry matching no choice is that note,
// so it comes back as typed rather than mapped.
function answerLabel(options, value) {
	if (typeof value !== "string" || value.trim() === "") {
		return "Not answered";
	}
	return options.find(option => option.value === value)?.label ?? value;
}
export default function Pattern() {
	// CardHeader sits between each fieldset and its legend, which stops the
	// legend naming the group. Pairing these ids with aria-labelledby on each
	// item puts that name back.
	const titleId = "c-questionnaire-5-id";

	// Skip clears whatever was ticked before it marks the item skipped, so a
	// half-answer can never ride along with a declined question. Answering
	// afterwards flips the status back, which is why the two cannot both hold.
	const s = state({
		watchStatus: "unanswered",
		summary: null
	});
	// Skipping is not the same as leaving a question blank, and FormData cannot
	// tell them apart: both arrive as nothing. onStatusChange is the only place
	// that distinction survives, which is what the middle row below reports.
	function handleSubmit(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		s.summary = {
			from: answerLabel(CURRENT, formData.get("from")),
			watch: s.watchStatus === "skipped" ? "Skipped" : answerLabel(WATCH, formData.get("watch")),
			window: answerLabel(WINDOWS, formData.get("window"))
		};
	}

	// The flow unmounts while the summary is on screen, so the mirrored status
	// has to be cleared alongside it. Leaving it would reopen an untouched
	// question under a badge still reporting it as skipped.
	function startOver() {
		// React batches these; so does qrp's batch().
		batch(() => {
			s.summary = null;
			s.watchStatus = "unanswered";
		});
	}
	const finished = () => {
		return Card({
			class: "mx-auto w-full max-w-md"
		}, CardHeader(CardTitle("Migration booked"), CardDescription("An engineer will confirm the window by email within one working day.")), CardContent(el("dl", {
			class: "grid gap-3"
		}, el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Moving off"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.from)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Watch out for"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.watch)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Window"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.window)))), CardFooter(Button({
			size: "sm",
			variant: "outline",
			onclick: startOver
		}, "Start over")));
	};
	const flow = () => (// The header row below lives outside the card on purpose. Only the active
	// fieldset has a layout box, so anything inside the card moves with the
	// question, while the progress and the badge should stay put across all
	// three.
		Questionnaire({
			class: "mx-auto w-full max-w-md",
			defaultItem: "from",
			items: ITEMS,
			onsubmit: handleSubmit
		}, el("div", {
			class: "flex items-center justify-between gap-2"
		}, QuestionnaireProgress(), Badge({
			variant: () => WATCH_BADGE[s.watchStatus].variant
		}, () => WATCH_BADGE[s.watchStatus].label)), Card(QuestionnaireItem({
			"aria-labelledby": `${titleId}-from`,
			name: "from",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-from`,
			render: CardTitle()
		}, "What are you moving off?"), QuestionnaireDescription({
			render: CardDescription()
		}, "We have an importer for each of these.")), CardContent(QuestionnaireChoices(CURRENT.map(option => QuestionnaireChoice({
			value: option.value
		}, option.label))), QuestionnaireError())), QuestionnaireItem({
			"aria-labelledby": `${titleId}-watch`,
			name: "watch",
			onStatusChange: value => {
				s.watchStatus = value;
			}
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-watch`,
			render: CardTitle()
		}, "Anything we should watch out for?"), QuestionnaireDescription({
			render: CardDescription()
		}, "Skip this if nothing comes to mind. It changes the plan, not the price.")), CardContent(QuestionnaireChoices(WATCH.map(option => QuestionnaireChoice({
			value: option.value
		}, option.label)), QuestionnaireInput({
			"aria-label": "Something else to watch out for",
			placeholder: "Something else"
		})), QuestionnaireError())), QuestionnaireItem({
			"aria-labelledby": `${titleId}-window`,
			name: "window",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-window`,
			render: CardTitle()
		}, "When is your migration window?"), QuestionnaireDescription({
			render: CardDescription()
		}, "Expect roughly two hours of read-only access.")), CardContent(QuestionnaireChoices(WINDOWS.map(option => QuestionnaireChoice({
			value: option.value
		}, option.label))), QuestionnaireError())), CardFooter(QuestionnaireActions({
			class: "w-full"
		}, QuestionnairePrevious(), QuestionnaireSkip("Skip for now"), QuestionnaireNext("Next"), QuestionnaireSubmit("Book the migration")))))
	);
	return when(() => s.summary, finished, flow);
}
