// Ported from ReUI's c-questionnaire-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoiceDescription, QuestionnaireChoices, QuestionnaireDescription, QuestionnaireError, QuestionnaireItem, QuestionnaireNext, QuestionnairePrevious, QuestionnaireProgress, QuestionnaireSubmit, QuestionnaireTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { RotateCcw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const USAGE = [{
	value: "solo",
	label: "Just me"
}, {
	value: "team",
	label: "A team inside one company"
}, {
	value: "agency",
	label: "Client work across several companies"
}];

// A fixed 96px square at dpr 2 is the crop every avatar in this registry asks
// for, so these four reuse a size the CDN has already cut rather than adding a
// per-example variant of the same four photos.
const OWNERS = [{
	value: "amara",
	name: "Amara Boateng",
	role: "Operations lead",
	initials: "AB",
	photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80"
}, {
	value: "ines",
	name: "Ines Roca",
	role: "Delivery manager",
	initials: "IR",
	photo: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80"
}, {
	value: "theo",
	name: "Theo Lindqvist",
	role: "Engineering manager",
	initials: "TL",
	photo: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80"
}, {
	value: "daniel",
	name: "Daniel Okafor",
	role: "Finance partner",
	initials: "DO",
	photo: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80"
}];

// Both tail questions share one shape, so they come from an array instead of
// being written out twice. The controlled question and the branch stay
// explicit below, because each needs props the other two do not.
const TAIL = [{
	name: "import",
	title: "What should we import first?",
	description: "The rest follows once the first import has been checked.",
	choices: [{
		value: "projects",
		label: "Projects and their tasks"
	}, {
		value: "people",
		label: "People and their roles"
	}, {
		value: "files",
		label: "Files and attachments"
	}]
}, {
	name: "start",
	title: "When do you want to start?",
	description: "Nothing reaches your team until you say so.",
	choices: [{
		value: "now",
		label: "Right away"
	}, {
		value: "week",
		label: "Later this week"
	}, {
		value: "later",
		label: "After the team is briefed"
	}]
}];
function labelOf(options, value) {
	return options.find(option => option.value === value)?.label ?? "Not answered";
}
export default function Pattern() {
	// CardHeader sits between each fieldset and its legend, which stops the
	// legend naming the group. Pairing these ids with aria-labelledby on each
	// item puts that name back.
	const titleId = "c-questionnaire-7-id";
	const s = state({
		usage: "",
		summary: null
	});
	// The root warns in development when items and the rendered tree disagree on
	// a name, a required flag or a disabled flag, so both sides of the branch
	// read from this one derived value and the tail reads from one array.
	//
	// Nothing is preselected, which is also what keeps the branch shut on the
	// first paint: usage is empty until an answer arrives, so needsOwner starts
	// false and the counter starts at three.
	//
	// The counter then reads "Question 1 of 4", because it is computed from the
	// enabled items. That number is the visible proof the branch is in the flow.
	const needsOwner = () => s.usage === "team" || s.usage === "agency";
	const items = () => [{
		name: "usage",
		required: true
	}, {
		disabled: !needsOwner(),
		name: "owner",
		required: true
	}, ...TAIL.map(question => ({
		name: question.name,
		required: true
	}))];

	// A disabled fieldset drops its controls from the submission, so owner comes
	// back as null rather than an empty string. Keeping that null is what lets
	// the summary print "Not applicable" where a name would otherwise sit.
	function handleSubmit(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		const owner = OWNERS.find(person => person.value === formData.get("owner"));
		s.summary = {
			usage: labelOf(USAGE, formData.get("usage")),
			owner: owner?.name ?? null,
			first: labelOf(TAIL[0].choices, formData.get("import")),
			start: labelOf(TAIL[1].choices, formData.get("start"))
		};
	}
	const finished = () => {
		return Card({
			class: "mx-auto w-full max-w-md"
		}, CardHeader(CardTitle("Workspace created"), CardDescription("The import runs in the background. You can start using the workspace before it finishes.")), CardContent(el("dl", {
			class: "grid gap-3"
		}, el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Used for"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.usage)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Owner"), el("dd", {
			class: () => cn("text-sm font-medium", s.summary.owner === null && "text-muted-foreground")
		}, () => s.summary.owner ?? "Not applicable")), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Importing"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.first)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Starting"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.start)))), CardFooter(Button({
			size: "sm",
			variant: "outline",
			onclick: () => s.summary = null
		}, "Create another")));
	};
	const flow = () => (// Progress is repeated in every card header rather than written once above
	// the card. Only the active fieldset has a layout box, so a counter placed
	// inside one question would disappear along with it on the next step.
		Questionnaire({
			class: "mx-auto w-full max-w-md",
			items: items,
			onReset: () => s.usage = "",
			onsubmit: handleSubmit
		}, Card(QuestionnaireItem({
			"aria-labelledby": `${titleId}-usage`,
			name: "usage",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-usage`,
			render: CardTitle()
		}, "How will your team use this?"), QuestionnaireDescription({
			render: CardDescription()
		}, "Shared workspaces add a question about who owns them."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(USAGE.map(option => QuestionnaireChoice({
			checked: () => s.usage === option.value,
			value: option.value,
			onchange: () => s.usage = option.value
		}, option.label))), QuestionnaireError())), QuestionnaireItem({
			"aria-labelledby": `${titleId}-owner`,
			disabled: () => !needsOwner(),
			name: "owner",
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-owner`,
			render: CardTitle()
		}, "Who should own the workspace?"), QuestionnaireDescription({
			render: CardDescription()
		}, "The owner manages billing and can invite everyone else."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(OWNERS.map(person => QuestionnaireChoice({
			value: person.value
		}, el("span", {
			class: "flex min-w-0 items-center gap-2.5"
		}, Avatar({
			size: "sm"
		}, AvatarImage({
			src: person.photo,
			alt: ""
		}), AvatarFallback(person.initials)), el("span", {
			class: "truncate"
		}, person.name)), QuestionnaireChoiceDescription(person.role)))), QuestionnaireError())), TAIL.map(question => QuestionnaireItem({
			"aria-labelledby": `${titleId}-${question.name}`,
			name: question.name,
			required: true
		}, CardHeader(QuestionnaireTitle({
			id: `${titleId}-${question.name}`,
			render: CardTitle()
		}, question.title), QuestionnaireDescription({
			render: CardDescription()
		}, question.description), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(question.choices.map(choice => QuestionnaireChoice({
			value: choice.value
		}, choice.label))), QuestionnaireError()))), CardFooter(QuestionnaireActions({
			class: "w-full"
		}, QuestionnairePrevious(), QuestionnaireNext("Next"), QuestionnaireSubmit("Create the workspace")))), el("div", {
			class: "flex justify-end"
		}, Button({
			type: "reset",
			size: "sm",
			variant: "outline"
		}, lucideIcon("rotate-ccw", RotateCcw, {
			"data-icon": "inline-start",
			"aria-hidden": "true"
		}), "Start over")))
	);
	return when(() => s.summary, finished, flow);
}
