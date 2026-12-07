// Ported from ReUI's c-questionnaire-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, el, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoices, QuestionnaireDescription, QuestionnaireError, QuestionnaireItem, QuestionnaireNext, QuestionnairePrevious, QuestionnaireProgress, QuestionnaireSubmit, QuestionnaireTitle } from "@nemanjan00/qrp-shadcdn";
const REGIONS = [{
	value: "us",
	label: "United States"
}, {
	value: "eu",
	label: "European Union"
}, {
	value: "self-managed",
	label: "A region you manage"
}];
const PLANS = [{
	value: "starter",
	label: "Starter"
}, {
	value: "growth",
	label: "Growth"
}, {
	value: "enterprise",
	label: "Enterprise"
}];
const SIGNERS = [{
	value: "me",
	label: "I sign it myself"
}, {
	value: "legal",
	label: "Our legal team"
}, {
	value: "admin",
	label: "A named administrator"
}];
const ITEMS = [{
	name: "region",
	required: true
}, {
	name: "plan",
	required: true
}, {
	name: "signer",
	required: true
}];

// The one cross-question rule in this flow, written out once. No schema
// library is involved and none is missing: a single rule over two FormData
// reads costs less than a resolver, and the per-question required checks a
// schema would carry are already the primitive's job.
const PLAN_CONFLICT = "A region you manage is available on Enterprise. Pick another plan, or change the region.";
function labelOf(options, value) {
	return options.find(option => option.value === value)?.label ?? "Not answered";
}
export default function Pattern() {
	// CardHeader sits between each fieldset and its legend, which stops the
	// legend naming the group. Pairing these ids with aria-labelledby on each
	// item puts that name back.
	const titleId = "c-questionnaire-6-id";

	// Controlled navigation is what makes the walk-back possible at all: item
	// and onItemChange hand the flow's position to this component, so writing to
	// it moves the visitor, and the root focuses whichever question it lands on.
	const s = state({
		item: "region",
		planError: null,
		summary: null
	});
	// Each question is already gated by the built-in required check, so nothing
	// here re-implements that. This rule spans two answers and cannot be judged
	// until both exist, which is why it runs on submit and moves item by hand.
	//
	// Rejected: noValidate={false} switches on native constraint validation, but
	// the browser judges one control at a time and answers with its own bubble,
	// so it can never express a rule that reads across two questions.
	//
	// The root re-checks every enabled item before this handler is reached, so
	// all three answers are known to exist by the time it runs and the only
	// thing left to judge is the combination.
	function handleSubmit(event) {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		const region = formData.get("region");
		const plan = formData.get("plan");
		if (region === "self-managed" && plan === "starter") {
			batch(() => {
				s.planError = PLAN_CONFLICT;
				s.item = "plan";
			});
			return;
		}
		s.summary = {
			region: labelOf(REGIONS, region),
			plan: labelOf(PLANS, plan),
			signer: labelOf(SIGNERS, formData.get("signer"))
		};
	}
	function startOver() {
		// React batches these; so does qrp's batch().
		batch(() => {
			s.summary = null;
			s.planError = null;
			s.item = "region";
		});
	}
	const finished = () => {
		return Card({
			class: "mx-auto w-full max-w-md"
		}, CardHeader(CardTitle("Agreement on its way"), CardDescription("The data agreement has been drafted against these three answers and sent for signature.")), CardContent(el("dl", {
			class: "grid gap-3"
		}, el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Data residency"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.region)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Plan"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.plan)), el("div", {
			class: "grid min-w-0 gap-0.5"
		}, el("dt", {
			class: "text-muted-foreground text-sm"
		}, "Signed by"), el("dd", {
			class: "text-sm font-medium"
		}, () => s.summary.signer)))), CardFooter(Button({
			size: "sm",
			variant: "outline",
			onclick: startOver
		}, "Start over")));
	};
	const flow = () => Questionnaire({
		class: "mx-auto w-full max-w-md",
		item: () => s.item,
		items: ITEMS,
		onItemChange: value => {
			s.item = value;
		},
		onsubmit: handleSubmit
	}, Card(QuestionnaireItem({
		"aria-labelledby": `${titleId}-region`,
		name: "region",
		required: true
	}, CardHeader(QuestionnaireTitle({
		id: `${titleId}-region`,
		render: CardTitle()
	}, "Where should your data live?"), QuestionnaireDescription({
		render: CardDescription()
	}, "Residency is fixed once the workspace is created."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(REGIONS.map(region => QuestionnaireChoice({
		value: region.value,
		onchange: () => s.planError = null
	}, region.label))), QuestionnaireError())), QuestionnaireItem({
		"aria-labelledby": `${titleId}-plan`,
		name: "plan",
		required: true,
		invalid: () => s.planError !== null
	}, CardHeader(QuestionnaireTitle({
		id: `${titleId}-plan`,
		render: CardTitle()
	}, "Which plan are you on?"), QuestionnaireDescription({
		render: CardDescription()
	}, "Not every region is offered on every plan."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(PLANS.map(plan => QuestionnaireChoice({
		value: plan.value,
		onchange: () => s.planError = null
	}, plan.label))), QuestionnaireError(() => s.planError))), QuestionnaireItem({
		"aria-labelledby": `${titleId}-signer`,
		name: "signer",
		required: true
	}, CardHeader(QuestionnaireTitle({
		id: `${titleId}-signer`,
		render: CardTitle()
	}, "Who signs the data agreement?"), QuestionnaireDescription({
		render: CardDescription()
	}, "We send it for signature as soon as this flow is finished."), CardAction(QuestionnaireProgress())), CardContent(QuestionnaireChoices(SIGNERS.map(signer => QuestionnaireChoice({
		value: signer.value
	}, signer.label))), QuestionnaireError())), CardFooter(QuestionnaireActions({
		class: "w-full"
	}, QuestionnairePrevious(), QuestionnaireNext("Next"), QuestionnaireSubmit("Request the agreement")))));
	return when(() => s.summary, finished, flow);
}
