import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mount, state } from "../index.js";
import {
	Questionnaire, QuestionnaireItem, QuestionnaireTitle, QuestionnaireChoices, QuestionnaireChoice,
	QuestionnaireError, QuestionnaireProgress, QuestionnaireActions, QuestionnairePrevious,
	QuestionnaireSkip, QuestionnaireNext, QuestionnaireSubmit, QuestionnaireInput
} from "../index.js";

const QUESTIONS = [
	{ name: "usage", choices: ["product", "clients", "research"] },
	{ name: "size", choices: ["solo", "small", "mid"] },
	{ name: "first", choices: ["board", "report"] }
];

const build = (props = {}, required = true) => {
	const host = document.createElement("div");
	document.body.append(host);
	mount(host, () => Questionnaire(Object.assign({
		items: QUESTIONS.map((question) => ({ name: question.name, required, choices: question.choices.map((value) => ({ value })) }))
	}, props),
	QuestionnaireProgress(),
	QUESTIONS.map((question) => QuestionnaireItem({ name: question.name, required },
		QuestionnaireTitle(question.name),
		QuestionnaireChoices(question.choices.map((value) => QuestionnaireChoice({ value }, value))),
		QuestionnaireError())),
	QuestionnaireActions(QuestionnairePrevious(), QuestionnaireSkip(), QuestionnaireNext(), QuestionnaireSubmit())));
	return host;
};

const active = (host) => host.querySelector("fieldset[data-active]");
const slot = (host, name) => host.querySelector(`[data-slot=${name}]`);
const choices = (host) => Array.from(active(host).querySelectorAll("input"));

test("Questionnaire shows one item at a time and reports progress", () => {
	const host = build({ defaultItem: "usage" });
	const sets = Array.from(host.querySelectorAll("fieldset"));

	assert.equal(host.firstElementChild.tagName, "FORM");
	assert.equal(sets.length, 3);
	assert.ok(active(host) === sets[0]);
	assert.equal(sets[1].hidden, true);
	assert.equal(slot(host, "questionnaire-progress").getAttribute("aria-valuetext"), "Question 1 of 3");
	assert.equal(slot(host, "questionnaire-previous").hidden, true, "no Previous on the first item");
	assert.equal(slot(host, "questionnaire-submit").hidden, true, "no Submit before the last item");
	assert.equal(choices(host)[0].type, "radio");
	assert.equal(choices(host)[0].name, "usage");
});

test("Next on a required, unanswered item shows the error instead of moving", () => {
	const host = build();
	const error = active(host).querySelector("[data-slot=questionnaire-error]");

	assert.equal(error.hidden, true);
	slot(host, "questionnaire-next").click();
	assert.equal(choices(host)[0].name, "usage");
	assert.equal(error.hidden, false);
	assert.equal(error.getAttribute("role"), "alert");

	choices(host)[1].click();
	assert.ok(choices(host)[1].checked);
	assert.equal(error.hidden, true, "answering clears the error");
	slot(host, "questionnaire-next").click();
	assert.equal(choices(host)[0].name, "size");
	assert.equal(slot(host, "questionnaire-progress").getAttribute("aria-valuenow"), "2");

	slot(host, "questionnaire-previous").click();
	assert.equal(choices(host)[0].name, "usage");
	assert.ok(choices(host)[1].checked, "the answer survives going back");
});

test("a controlled item follows [state, key] and letter shortcuts pick choices", () => {
	const s = state({ item: "size" });
	const host = build({ item: [s, "item"], shortcuts: "letters" });

	assert.equal(choices(host)[0].name, "size");
	s.item = "first";
	assert.equal(choices(host)[0].name, "first");

	const shortcut = active(host).querySelectorAll("[data-slot=questionnaire-choice-shortcut]")[1];
	assert.equal(shortcut.textContent, "B");
	choices(host)[0].dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
	assert.ok(choices(host)[1].checked);
});

test("Skip is offered on optional items and marks them skipped", async () => {
	const statuses = [];
	const host = document.createElement("div");
	document.body.append(host);
	mount(host, () => Questionnaire(
		QuestionnaireItem({ name: "a", onStatusChange: (status) => statuses.push(status) },
			QuestionnaireChoices(QuestionnaireChoice({ value: "x" }, "x")),
			QuestionnaireInput({ placeholder: "other" })),
		QuestionnaireItem({ name: "b", required: true }, QuestionnaireChoices(QuestionnaireChoice({ value: "y" }, "y"))),
		QuestionnaireActions(QuestionnaireSkip(), QuestionnaireNext())));

	const skip = slot(host, "questionnaire-skip");
	assert.equal(skip.hidden, false);
	skip.click();
	// Status changes are reported after the update settles.
	await new Promise((resolve) => setTimeout(resolve, 0));
	assert.deepEqual(statuses, ["skipped"]);
	assert.equal(active(host).querySelector("input").name, "b");
	assert.equal(slot(host, "questionnaire-skip").hidden, true, "a required item can't be skipped");
});
