// Ported from ReUI's c-questionnaire-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoices, QuestionnaireError, QuestionnaireItem, QuestionnaireNext, QuestionnairePrevious, QuestionnaireProgress, QuestionnaireSubmit, QuestionnaireTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Four questions of three choices each, none of them carrying a description,
// so every step is the same height. Inactive fieldsets are hidden and have no
// box at all, so uneven steps would make the card jump on each Next.
const QUESTIONS = [{
	name: "source",
	step: "Source",
	title: "Where does the data come from?",
	choices: [{
		value: "warehouse",
		label: "A warehouse table"
	}, {
		value: "stream",
		label: "An event stream"
	}, {
		value: "uploads",
		label: "Files uploaded by hand"
	}]
}, {
	name: "volume",
	step: "Volume",
	title: "How much arrives in a day?",
	choices: [{
		value: "small",
		label: "Under 1M rows"
	}, {
		value: "medium",
		label: "1M to 50M rows"
	}, {
		value: "large",
		label: "More than 50M rows"
	}]
}, {
	name: "alerting",
	step: "Alerting",
	title: "Who should be alerted when it stalls?",
	choices: [{
		value: "oncall",
		label: "The on-call rota"
	}, {
		value: "data",
		label: "The data team channel"
	}, {
		value: "none",
		label: "Nobody yet"
	}]
}, {
	name: "owner",
	step: "Owner",
	title: "Who owns the pipeline?",
	choices: [{
		value: "me",
		label: "Me"
	}, {
		value: "teammate",
		label: "A teammate"
	}, {
		value: "undecided",
		label: "Still deciding"
	}]
}];
const ITEMS = QUESTIONS.map(question => ({
	name: question.name,
	required: true
}));
export default function Pattern() {
	const s = state({
		created: null
	});
	function handleSubmit(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		const source = QUESTIONS[0].choices.find(choice => choice.value === formData.get("source"));
		s.created = source?.label.toLowerCase() ?? "the chosen source";
	}
	const finished = () => {
		return (// Empty, not a Card, for the ending. The flow itself runs bare, so a
		// panel appearing only at the finish would introduce a frame the visitor
		// had not been looking at for the previous four steps.
			Empty({
				class: "mx-auto w-full max-w-md"
			}, EmptyHeader(EmptyMedia({
				variant: "icon"
			}, lucideIcon("circle-check", CircleCheck, {
				"aria-hidden": "true"
			})), EmptyTitle("Pipeline queued"), EmptyDescription("We are provisioning a pipeline from ", () => s.created, ". The first run starts as soon as the connection is verified.")), EmptyContent(Button({
				size: "sm",
				variant: "outline",
				onclick: () => s.created = null
			}, "Set up another")))
		);
	};
	const flow = () => Questionnaire({
		class: "mx-auto w-full max-w-md",
		defaultItem: "source",
		items: ITEMS,
		onsubmit: handleSubmit
	}, QuestionnaireProgress({
		class: "w-full",
		render: (props, state) => {
			// w-full above is not optional: the primitive ships w-fit with a
			// min-width sized for the default "Question N of M" string, and a
			// custom bar left inside that box stops well short of the questions.
			//
			// One string for both readings. aria-valuetext goes on after the
			// spread because the props carry the primitive's own "Question N of
			// M", and for a progressbar that value text is what gets announced.
			const step = QUESTIONS[state.current - 1]?.step;
			const label = `Step ${state.current} of ${state.total} - ${step}`;
			return el("div", {
				...props,
				"aria-valuetext": label
			}, el("div", {
				"aria-hidden": "true",
				class: "mb-2 flex gap-1.5"
			}, Array.from({
				length: state.total
			}, (_, index) => // Hidden from assistive tech because the wrapper already
			// carries role="progressbar" with aria-valuenow, so exposing
			// the segments would announce the position a second time.
			//
			// state.current is 1-based, hence the strict less-than, and
			// state.total counts the enabled items rather than the
			// rendered ones, so disabling a question drops a segment.
				el("span", {
					class: cn("h-1.5 flex-1 rounded-full", index < state.current ? "bg-primary" : "bg-muted")
				}))), el("span", {}, label));
		}
	}), QUESTIONS.map(question => // The title renders as the fieldset's own legend with nothing between
	// the two, so the group is named without any aria-labelledby pairing.
	// A card header in between would break that and need one.
		QuestionnaireItem({
			name: question.name,
			required: true
		}, QuestionnaireTitle(question.title), QuestionnaireChoices(question.choices.map(choice => QuestionnaireChoice({
			value: choice.value
		}, choice.label))), QuestionnaireError())), QuestionnaireActions(QuestionnairePrevious(), QuestionnaireNext("Next"), QuestionnaireSubmit("Create the pipeline")));
	return when(() => s.created, finished, flow);
}
