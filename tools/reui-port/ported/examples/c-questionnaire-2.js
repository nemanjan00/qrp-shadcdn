// Ported from ReUI's c-questionnaire-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoiceDescription, QuestionnaireChoices, QuestionnaireError, QuestionnaireItem, QuestionnaireNext, QuestionnairePrevious, QuestionnaireProgress, QuestionnaireSubmit, QuestionnaireTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
const WORKFLOWS = [{
	value: "digest",
	label: "Daily digest",
	hint: "One summary of yesterday, sent at 08:00"
}, {
	value: "releases",
	label: "Release notes",
	hint: "Posted to the channel whenever a version ships"
}, {
	value: "incidents",
	label: "Incident alerts",
	hint: "Raised the moment a service starts degrading"
}, {
	value: "rollup",
	label: "Weekly roll-up",
	hint: "Team activity, every Friday afternoon"
}, {
	value: "billing",
	label: "Billing reminders",
	hint: "Three working days before an invoice falls due"
}, {
	value: "access",
	label: "Access reviews",
	hint: "A quarterly check on who can see what"
}];
const REVIEWERS = [{
	value: "author",
	label: "Whoever wrote the change"
}, {
	value: "lead",
	label: "A named team lead"
}, {
	value: "rota",
	label: "The reviewer on rota that week"
}];
const CADENCES = [{
	value: "daily",
	label: "Every weekday morning"
}, {
	value: "weekly",
	label: "Once a week"
}, {
	value: "monthly",
	label: "Once a month"
}];

// Every entry spells out its choice values because the letter shortcuts are
// handed out from this list. An items entry without choices leaves each
// shortcut badge unrendered even while shortcuts is set on the root.
//
// required on a multiple item means at least one box, not all of them. The
// primitive keeps the attribute off the individual inputs in that case, since
// a native required checkbox would insist on that one box in particular.
const ITEMS = [{
	choices: WORKFLOWS.map(option => ({
		value: option.value
	})),
	name: "workflows",
	required: true
}, {
	choices: REVIEWERS.map(option => ({
		value: option.value
	})),
	name: "reviewer",
	required: true
}, {
	choices: CADENCES.map(option => ({
		value: option.value
	})),
	name: "cadence",
	required: true
}];
function labelOf(options, value) {
	return options.find(option => option.value === value)?.label ?? "Not answered";
}
export default function Pattern() {
	// The running count lives in host state because item status only reports
	// answered, unanswered or skipped. Nothing the primitive exposes counts how
	// many answers are currently ticked.
	const s = state({
		selected: [],
		result: null
	});
	// getAll is the counterpart to get. A multiple item writes one FormData
	// entry per checked value, so the answer stays a real string array instead
	// of arriving as one joined string that would have to be split back apart.
	//
	// Submit re-checks every enabled item, not only the last one, and jumps back
	// to the first that fails, so this handler is only reached once all three
	// questions hold an answer.
	function handleSubmit(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		const values = formData.getAll("workflows");
		s.result = {
			workflows: WORKFLOWS.filter(workflow => values.includes(workflow.value)).map(workflow => workflow.label),
			reviewer: labelOf(REVIEWERS, formData.get("reviewer")),
			cadence: labelOf(CADENCES, formData.get("cadence"))
		};
	}

	// The flow unmounts while the summary is on screen, so the running count has
	// to be cleared alongside it. Leaving it would reopen an empty question
	// under a badge still claiming three workflows were picked.
	function startOver() {
		// React batches these; so does qrp's batch().
		batch(() => {
			s.result = null;
			s.selected = [];
		});
	}
	const finished = () => {
		return Card({
			class: "mx-auto w-full max-w-md"
		}, CardHeader(CardTitle("Notifications switched on"), CardDescription(() => s.result.workflows.length, " of ", WORKFLOWS.length, " workflows will start sending from tomorrow.")), CardContent(el("div", {
			class: "grid gap-3"
		}, el("div", {
			class: "flex flex-wrap gap-1.5"
		}, () => s.result.workflows.map(workflow => Badge({
			variant: "secondary"
		}, workflow))), el("p", {
			class: "text-muted-foreground text-sm"
		}, "Reviewed by ", () => s.result.reviewer.toLowerCase(), ", delivered", " ", () => s.result.cadence.toLowerCase(), "."))), CardFooter(Button({
			size: "sm",
			variant: "outline",
			onclick: startOver
		}, "Change answers")));
	};
	const flow = () => (// No Card on this one: the root already lays its children out in a column
	// with a gap, and a bare flow reads as a different surface to its
	// neighbours.
	//
	// The progress line below carries role="progressbar" and announces itself
	// politely on each step, so the badge beside it needs no live region.
		Questionnaire({
			class: "mx-auto w-full max-w-md",
			defaultItem: "workflows",
			items: ITEMS,
			shortcuts: "letters",
			onsubmit: handleSubmit
		}, el("div", {
			class: "flex items-center justify-between gap-2"
		}, QuestionnaireProgress(), Badge({
			variant: "primary-light"
		}, () => s.selected.length, " of ", WORKFLOWS.length, " selected")), QuestionnaireItem({
			name: "workflows",
			multiple: true,
			required: true
		}, QuestionnaireTitle("Which workflows should we switch on?"), QuestionnaireChoices(WORKFLOWS.map(workflow => // multiple on the item is the entire switch for checkboxes. The
		// indicator swaps on the choice's own data-type attribute, so this
		// markup is byte for byte what a single-answer question uses.
			QuestionnaireChoice({
				value: workflow.value,
				onchange: event => s.selected = (current => event.target.checked ? [...current, workflow.value] : current.filter(value => value !== workflow.value))(s.selected)
			}, workflow.label, QuestionnaireChoiceDescription(workflow.hint)))), QuestionnaireError()), QuestionnaireItem({
			name: "reviewer",
			required: true
		}, QuestionnaireTitle("Who reviews changes before they ship?"), QuestionnaireChoices(REVIEWERS.map(reviewer => QuestionnaireChoice({
			value: reviewer.value
		}, reviewer.label))), QuestionnaireError()), QuestionnaireItem({
			name: "cadence",
			required: true
		}, QuestionnaireTitle("How often should the digest arrive?"), QuestionnaireChoices(CADENCES.map(cadence => QuestionnaireChoice({
			value: cadence.value
		}, cadence.label))), QuestionnaireError()), QuestionnaireActions(QuestionnairePrevious(), QuestionnaireNext("Next"), QuestionnaireSubmit("Turn these on")))
	);
	return when(() => s.result, finished, flow);
}
