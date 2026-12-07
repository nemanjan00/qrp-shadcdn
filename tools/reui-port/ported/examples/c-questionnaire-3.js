// Ported from ReUI's c-questionnaire-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Label, Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoices, QuestionnaireDescription, QuestionnaireError, QuestionnaireInput, QuestionnaireItem, QuestionnaireNext, QuestionnairePrevious, QuestionnaireProgress, QuestionnaireSubmit, QuestionnaireTitle } from "@nemanjan00/qrp-shadcdn";
const SOURCES = [{
	value: "colleague",
	label: "A colleague mentioned it"
}, {
	value: "talk",
	label: "A conference talk"
}, {
	value: "search",
	label: "Search"
}, {
	value: "newsletter",
	label: "A newsletter"
}];
const REPLACING = [{
	value: "spreadsheet",
	label: "A spreadsheet and a group chat"
}, {
	value: "legacy",
	label: "A tool we have outgrown"
}, {
	value: "nothing",
	label: "Nothing, this is new for us"
}];
const TIMELINES = [{
	value: "month",
	label: "Inside a month"
}, {
	value: "quarter",
	label: "This quarter"
}, {
	value: "exploring",
	label: "Still exploring"
}];

// No choices listed on these entries, because choices in items exist to hand
// out the single-key shortcuts and this flow does not use them. Names and the
// required flags still have to mirror the rendered tree or the root warns.
const ITEMS = [{
	name: "source",
	required: true
}, {
	name: "replacing",
	required: true
}, {
	name: "timeline",
	required: true
}];
// An unrecognised entry is the typed answer, so it is returned verbatim rather
// than mapped. That is the only place the free-text value can surface, because
// the input and the radios share one field name.
//
// The engine hands that name to whichever control currently holds the answer
// and detaches the other with an empty form attribute, so typing clears the
// selected radio and one question never submits two values.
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
	const titleId = "c-questionnaire-3-id";

	// The free-text row is a visible Label plus the input rather than a
	// placeholder: a placeholder is not an accessible name and vanishes on the
	// first keystroke. The id passed in wins over the generated one, which is
	// what lets htmlFor find the input at all.
	//
	// It sits inside the choices group for the per-style gap, not for the
	// wiring. Answer controls register against the item, so the input counts as
	// an answer anywhere inside the fieldset.
	const otherId = "c-questionnaire-3-id";
	const s = state({
		answers: null
	});
	function handleSubmit(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		s.answers = {
			source: answerLabel(SOURCES, formData.get("source")),
			replacing: answerLabel(REPLACING, formData.get("replacing")),
			timeline: answerLabel(TIMELINES, formData.get("timeline"))
		};
	}
	const finished = () => {
		return Card({
			class: "mx-auto w-full max-w-md"
		}, CardHeader(CardTitle("Thanks, that helps"), CardDescription("Your answers are attached to the account, so nobody has to ask again on the onboarding call.")), CardContent(el("dl", {
			class: "grid gap-3"
		}, el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Heard about us"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.answers.source)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Replacing"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.answers.replacing)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Live by"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.answers.timeline)))), CardFooter(Button({
			size: "sm",
			variant: "outline",
			onclick: () => s.answers = null
		}, "Answer again")));
	};
	const flow = () => (// shortcuts stays off here on purpose: single-key answer shortcuts and a
	// text field inside the same question would compete for every keystroke.
	//
	// The root ships noValidate on by default, so the browser never takes the
	// question over. What gates Next is the primitive's own rule, which counts
	// an item satisfied only once it is answered and not flagged invalid.
		Questionnaire({
			class: "mx-auto w-full max-w-md",
			defaultItem: "source",
			items: ITEMS,
			onsubmit: handleSubmit
		}, Card(QuestionnaireItem({
			"aria-labelledby": `${titleId}-source`,
			name: "source",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-source`,
			render: CardTitle()
		}, "How did you first hear about us?"), QuestionnaireDescription({
			render: CardDescription()
		}, "Pick the closest match, or write in what actually happened."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(SOURCES.map(source => QuestionnaireChoice({
			value: source.value
		}, source.label)), el("div", {
			class: "grid gap-1.5"
		}, Label({
			for: otherId
		}, "Somewhere else"), QuestionnaireInput({
			id: otherId,
			placeholder: "Tell us where"
		}))), QuestionnaireError())), QuestionnaireItem({
			"aria-labelledby": `${titleId}-replacing`,
			name: "replacing",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-replacing`,
			render: CardTitle()
		}, "What are you replacing?"), QuestionnaireDescription({
			render: CardDescription()
		}, "It changes which import we offer you first."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(REPLACING.map(option => QuestionnaireChoice({
			value: option.value
		}, option.label))), QuestionnaireError())), QuestionnaireItem({
			"aria-labelledby": `${titleId}-timeline`,
			name: "timeline",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-timeline`,
			render: CardTitle()
		}, "When do you want to be live?"), QuestionnaireDescription({
			render: CardDescription()
		}, "An honest answer is more useful than an ambitious one."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(TIMELINES.map(option => QuestionnaireChoice({
			value: option.value
		}, option.label))), QuestionnaireError())), CardFooter(QuestionnaireActions({
			class: "w-full"
		}, QuestionnairePrevious(), QuestionnaireNext("Next"), QuestionnaireSubmit("Send answers")))))
	);
	return when(() => s.answers, finished, flow);
}
