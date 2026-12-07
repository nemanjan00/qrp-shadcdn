/**
 * components/questionnaire.js — Questionnaire: a one-question-at-a-time form.
 *
 *   Questionnaire({ defaultItem: "usage", items: ITEMS, shortcuts: "letters", onSubmit },
 *     QuestionnaireItem({ name: "usage", required: true },
 *       QuestionnaireTitle("What will you use it for?"),
 *       QuestionnaireChoices(
 *         QuestionnaireChoice({ value: "product" }, "Product work"),
 *         QuestionnaireChoice({ value: "research" }, "Research")),
 *       QuestionnaireError()),
 *     QuestionnaireActions(QuestionnairePrevious(), QuestionnaireNext(), QuestionnaireSubmit()))
 *
 * The root is a `<form>` that shows one `QuestionnaireItem` (a fieldset) at a
 * time; the others are `hidden` + `inert`. Each item is one form field: its
 * choices are radios (checkboxes with `multiple`) named after the item, and a
 * `QuestionnaireInput` inside it is a free-text answer that takes the name
 * over while it holds the answer.
 *
 * Root: `item` (controllable: value, thunk or `[state, "key"]`) / `defaultItem`
 * / `onItemChange`, `items` (definitions `{ name, required, disabled,
 * choices: [{ value, disabled }] }`, value or thunk — they size the flow and
 * hand out shortcuts), `shortcuts: "letters" | "numbers"`, `noValidate`
 * (default true), `onSubmit` (only reached once every enabled item is
 * satisfied), `onReset`.
 *
 * Item: `name`, `required`, `multiple`, `disabled` / `invalid` (value or
 * thunk), `onStatusChange(status)` with "unanswered" | "answered" | "skipped".
 *
 * Keyboard (on the form): Cmd/Ctrl+Enter advances or submits, Enter on an
 * answer does the same, ArrowUp/ArrowDown walk the answers, ArrowLeft/Right
 * walk the questions, letter/number keys pick the matching choice.
 *
 * Title, Description, Error and Progress take `render`: an element to merge
 * into (`render: CardTitle()`), or for Progress a function
 * `(props, { current, total, first, last }) => Element` re-run on each step.
 *
 * Port of shadcn/ui's Questionnaire (@shadcn/react/questionnaire + the
 * base-vega styles, as ReUI ships it). https://ui.shadcn.com
 */

import { el, state, effect, untracked, onDispose, batch, when } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, read, uid, controllable, watchTree } from "../utils/index.js";
import { buttonVariants } from "./button.js";
import { CheckIcon } from "../icons/index.js";

const ROLE = "data-qs-role";
const TEXT_TYPES = ["email", "password", "search", "tel", "text", "url"];
const NOT_TEXT = ["button", "checkbox", "radio", "reset", "submit"];

/** fieldset → item record, answer input → answer record, part → its local state. */
const itemRecords = new WeakMap();
const answerRecords = new WeakMap();
const progressStates = new WeakMap();
const errorStates = new WeakMap();
const navDisabled = new WeakMap();

const roleOf = (role) => `[${ROLE}="${role}"]`;
/** The nearest ancestor carrying `role` (a walk: happy-dom's closest() misses a parentless root). */
const closestRole = (node, role) => {
	const parent = node.parentElement;

	if(!parent) {
		return null;
	}

	return parent.getAttribute(ROLE) === role ? parent : closestRole(parent, role);
};

const setAttr = (node, name, value) => {
	if(value === null || value === undefined || value === false) {
		if(node.hasAttribute(name)) {
			node.removeAttribute(name);
		}

		return;
	}

	const next = value === true ? "" : String(value);

	if(node.getAttribute(name) !== next) {
		node.setAttribute(name, next);
	}
};

const hasText = (value) => {
	if(Array.isArray(value)) {
		return value.some((entry) => String(entry).trim().length > 0);
	}

	return value !== null && value !== undefined && String(value).trim().length > 0;
};

const shortcutKeys = (mode) => {
	if(mode === "letters") {
		return Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
	}

	if(mode === "numbers") {
		return Array.from({ length: 9 }, (_, index) => String(index + 1));
	}

	return [];
};

const shortcutFor = (key, mode) => {
	const normalized = mode === "letters" ? key.toUpperCase() : key;

	return shortcutKeys(mode).includes(normalized) ? normalized : null;
};

const keyshortcuts = (shortcut, enter) => [shortcut, enter ? "Enter" : null].filter(Boolean).join(" ") || null;

const isTextEditable = (node) => {
	if(typeof HTMLTextAreaElement !== "undefined" && (node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement)) {
		return true;
	}

	if(node instanceof HTMLInputElement) {
		return !NOT_TEXT.includes(node.type);
	}

	return node instanceof HTMLElement && node.isContentEditable;
};

const isRadio = (node) => node instanceof HTMLInputElement && node.type === "radio";

/**
 * The `render` prop: merge our props and children into a given element
 * (Base UI's `render={<CardTitle />}`), else build `tag`.
 */
const renderPart = (render, tag, props, children) => {
	if(!(render instanceof Element)) {
		return el(tag, props, ...children);
	}

	const [own, rest] = pick(props, ["class"]);

	Object.keys(rest).forEach((key) => {
		const value = rest[key];

		if(key.startsWith("on") && typeof value === "function") {
			render.addEventListener(key.slice(2).toLowerCase(), value);
		} else if(typeof value === "function") {
			effect(() => setAttr(render, key, value()));
		} else {
			setAttr(render, key, value);
		}
	});

	const classes = cn(render.getAttribute("class") || "", own.class);

	if(typeof classes === "function") {
		effect(() => render.setAttribute("class", classes()));
	} else {
		render.setAttribute("class", classes);
	}

	render.append(...el("div", {}, ...children).childNodes);

	return render;
};

const itemDefinitions = (items) => {
	if(items === undefined || items === null) {
		return null;
	}

	return {
		items,
		enabledItems: items.filter((item) => !item.disabled),
		byName: new Map(items.map((item) => [item.name, item]))
	};
};

const initialItem = (definition, defaultItem) => {
	if(!definition) {
		return defaultItem === undefined ? null : defaultItem;
	}

	const found = defaultItem === undefined ? undefined : definition.byName.get(defaultItem);

	if(found && !found.disabled) {
		return found.name;
	}

	return definition.enabledItems[0] ? definition.enabledItems[0].name : null;
};

const shortcutsFromDefinition = (definition, mode) => {
	const map = new Map();

	if(!definition || !mode) {
		return map;
	}

	const keys = shortcutKeys(mode);

	(definition.choices || []).filter((choice) => !choice.disabled).slice(0, keys.length).forEach((choice, index) => {
		map.set(choice.value, keys[index]);
	});

	return map;
};

/** Everything a sync pass needs to know about one item. */
const describeItem = (record, context) => {
	const disabled = Boolean(read(record.disabled));
	const answers = [...record.node.querySelectorAll(roleOf("questionnaire-answer"))]
		.filter((node) => closestRole(node, "questionnaire-item") === record.node)
		.map((node) => answerRecords.get(node))
		.filter(Boolean);
	const enabledAnswers = answers.filter((answer) => !disabled && !read(answer.disabled));
	const skipped = record.st.skipped;
	const selected = (answer) => {
		if(answer.kind === "choice" && answer.checked !== undefined) {
			return !skipped && Boolean(read(answer.checked));
		}

		return answer.st.selected;
	};
	const answered = enabledAnswers.some(selected);
	const status = skipped ? "skipped" : answered ? "answered" : "unanswered";
	const skippedOptional = status === "skipped" && !record.required;
	const satisfied = disabled || skippedOptional || (!read(record.invalid) && status === "answered");
	const invalid = !disabled && !skippedOptional && (Boolean(read(record.invalid)) || (record.st.attempted && !satisfied));
	const active = !disabled && context.active === record.name;
	const definition = context.definition ? context.definition.byName.get(record.name) : undefined;
	const byValue = context.definition ? shortcutsFromDefinition(definition, context.shortcuts) : null;
	const byAnswer = new Map();

	if(!byValue) {
		const keys = shortcutKeys(context.shortcuts);

		enabledAnswers.filter((answer) => answer.kind === "choice").slice(0, keys.length).forEach((answer, index) => {
			byAnswer.set(answer, keys[index]);
		});
	}

	const shortcutOf = (answer) => {
		if(byValue && byValue.has(answer.value)) {
			return byValue.get(answer.value);
		}

		return byAnswer.get(answer) || null;
	};

	return {
		record,
		name: record.name,
		required: record.required,
		disabled,
		answers,
		enabledAnswers,
		selected,
		status,
		satisfied,
		invalid,
		active,
		shortcutOf,
		hasInputAnswer: enabledAnswers.some((answer) => answer.kind === "input")
	};
};

/** Does this answer currently put a value into the form? */
const carriesValue = (answer) => {
	if(answer.kind === "choice") {
		return answer.node.checked;
	}

	return answer.node.hasAttribute("name") && hasText(answer.node.value);
};

const isEmptyTextAnswer = (answer) => Boolean(answer) && answer.kind === "input" &&
	TEXT_TYPES.includes(answer.node.type) && !hasText(answer.node.value);

/**
 * Questionnaire root: a `<form>` owning navigation, validation and keyboard.
 *
 * @param {object} [props]
 * @param {string|Function|Array} [props.item] active item name (controllable)
 * @param {string} [props.defaultItem] initial item when uncontrolled
 * @param {Function} [props.onItemChange] (name) => void
 * @param {Array|Function} [props.items] item definitions `{ name, required, disabled, choices }`
 * @param {("letters"|"numbers")} [props.shortcuts] single-key answer shortcuts
 * @param {boolean} [props.noValidate] skip native constraint validation (default true)
 * @param {Function} [props.onSubmit] (event) => void, once every enabled item is satisfied
 * @param {Function} [props.onReset] (event) => void, before the answers are reset
 */
export const Questionnaire = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "item", "defaultItem", "onItemChange", "items", "shortcuts", "noValidate", "onSubmit", "onsubmit", "onReset", "onreset"]);
	const shortcuts = own.shortcuts || null;
	const noValidate = own.noValidate === undefined ? true : Boolean(own.noValidate);
	const onSubmit = own.onSubmit || own.onsubmit;
	const onReset = own.onReset || own.onreset;
	const tick = state({ version: 0 });
	const controlled = own.item !== undefined;

	const form = el("form", Object.assign({ "data-slot": "questionnaire", [ROLE]: "questionnaire" }, rest, {
		class: cn("flex w-full min-w-0 flex-col gap-6", own.class),
		"data-shortcuts": shortcuts || null
	}), ...children);

	form.noValidate = noValidate;

	const ownedBy = (role) => [...form.querySelectorAll(roleOf(role))].filter((node) => closestRole(node, "questionnaire") === form);
	const renderedItems = () => ownedBy("questionnaire-item").map((node) => itemRecords.get(node)).filter(Boolean);

	const firstRendered = () => {
		const first = renderedItems().find((record) => !read(record.disabled));

		return first ? first.name : null;
	};

	const startItem = () => {
		const definition = itemDefinitions(read(own.items));
		const initial = initialItem(definition, own.defaultItem);

		return initial === null && !definition ? firstRendered() : initial;
	};

	const active = controllable(own.item, untracked(startItem), own.onItemChange);
	let pending = null;
	let previousActive = untracked(() => active.get());
	let view = null;
	let jumpQueued = false;

	const go = (name, target = "item") => {
		if(name !== active.get()) {
			pending = { name, target };
			active.set(name);
		}
	};

	const validateItem = (info) => {
		info.record.st.attempted = true;

		if(!info.satisfied) {
			return false;
		}

		if(noValidate) {
			return true;
		}

		const failing = info.enabledAnswers.find((answer) => carriesValue(answer) && answer.node.willValidate && !answer.node.validity.valid);

		if(failing) {
			failing.node.focus();
			failing.node.reportValidity();

			return false;
		}

		return true;
	};

	const focusInvalid = (info) => {
		const fieldset = info.record.node;
		const filled = fieldset.querySelector("input[data-filled][name]:not(:disabled)");
		const first = fieldset.querySelector("input:not([type=hidden]):not(:disabled), textarea:not(:disabled)");

		(filled || first || fieldset).focus();
	};

	const goPrevious = () => {
		if(view && view.index > 0) {
			go(view.order[view.index - 1].name);
		}
	};

	const goNext = () => {
		if(!view || !view.current || view.index >= view.total - 1) {
			return;
		}

		if(!validateItem(view.current)) {
			focusInvalid(view.current);
			return;
		}

		go(view.order[view.index + 1].name);
	};

	const advance = () => {
		if(!view || !view.current) {
			return;
		}

		if(!validateItem(view.current)) {
			focusInvalid(view.current);
			return;
		}

		if(view.last) {
			form.requestSubmit();
			return;
		}

		go(view.order[view.index + 1].name);
	};

	const skipCurrent = () => {
		if(!view || !view.current || view.current.required) {
			return;
		}

		const current = view.current;
		const wasLast = view.last;
		const next = wasLast ? null : view.order[view.index + 1].name;

		batch(() => {
			current.answers.forEach((answer) => {
				answer.st.selected = false;
			});
			current.record.st.skipped = true;
		});

		if(!wasLast) {
			go(next);
			return;
		}

		queueMicrotask(() => form.requestSubmit());
	};

	const resetItem = (record) => {
		const answers = [...record.node.querySelectorAll(roleOf("questionnaire-answer"))]
			.filter((node) => closestRole(node, "questionnaire-item") === record.node)
			.map((node) => answerRecords.get(node))
			.filter(Boolean);
		const defaults = answers.filter((answer) => answer.defaultSelected);
		const kept = record.multiple ? defaults : defaults.slice(0, 1);

		batch(() => {
			record.st.attempted = false;
			record.st.skipped = false;
			answers.forEach((answer) => {
				answer.st.selected = kept.includes(answer);
				answer.st.filled = answer.defaultSelected;
			});
		});
	};

	const moveAnswerFocus = (info, target, direction) => {
		const answers = info.enabledAnswers;
		const index = answers.findIndex((answer) => answer.node === target);
		const own = index < 0 ? null : answers[index];

		if(!answers.length || (isTextEditable(target) && !isEmptyTextAnswer(own)) || (index < 0 && target !== info.record.node)) {
			return false;
		}

		const next = index < 0
			? (answers.find(carriesValue) || (direction === "next" ? answers[0] : answers[answers.length - 1]))
			: answers[(index + (direction === "next" ? 1 : -1) + answers.length) % answers.length];

		if(!next || next.node === target || (index >= 0 && isRadio(target) && isRadio(next.node))) {
			return false;
		}

		next.node.focus();

		if(next.kind === "choice" && isRadio(next.node)) {
			next.node.click();
		}

		return true;
	};

	const sync = () => {
		tick.version;
		const definition = itemDefinitions(read(own.items));
		const name = active.get();
		const records = renderedItems();
		const context = { active: name, definition, shortcuts };
		const infos = records.map((record) => describeItem(record, context));
		const enabledInfos = infos.filter((info) => !info.disabled);
		const byName = new Map(enabledInfos.map((info) => [info.name, info]));
		const order = definition ? definition.enabledItems : enabledInfos;
		const index = order.findIndex((entry) => entry.name === name);
		const current = index < 0 || !name ? null : byName.get(name) || null;
		const total = order.length;
		const first = total > 0 && index === 0;
		const last = total > 0 && index === total - 1;
		const entry = name && definition ? definition.byName.get(name) : undefined;
		const activeRequired = index < 0 ? null : entry ? Boolean(entry.required) : current ? current.required : false;
		const activeStatus = index < 0 ? null : current ? current.status : name ? "unanswered" : null;
		const position = index < 0 ? 0 : index + 1;
		const flow = definition
			? definition.enabledItems.map((item) => byName.get(item.name)).filter(Boolean)
			: enabledInfos;

		view = { order, index, current, total, first, last, flow };

		// Every read below is tracked: a choice, a disabled thunk or a
		// controlled `checked` changing re-runs this pass.
		setAttr(form, "data-current", position);
		setAttr(form, "data-first", first);
		setAttr(form, "data-last", last);
		setAttr(form, "data-total", total);

		ownedBy("questionnaire-progress").forEach((node) => {
			const local = progressStates.get(node);

			if(local && (local.current !== position || local.total !== total || local.first !== first || local.last !== last)) {
				batch(() => {
					local.current = position;
					local.total = total;
					local.first = first;
					local.last = last;
				});
			}
		});

		infos.forEach((info) => writeItem(info, { first, last, shortcuts }));

		ownedBy("questionnaire-nav").forEach((node) => {
			const kind = node.getAttribute("data-qs-nav");
			const visible = {
				previous: total > 1 && !first,
				skip: activeRequired === false,
				next: total > 1 && !last,
				submit: total > 0 && last
			}[kind];
			const disabled = Boolean(read(navDisabled.get(node)));
			const shortcut = visible && !disabled && (kind === "next" || kind === "submit") ? "Enter" : null;

			setAttr(node, "aria-hidden", visible ? null : "true");
			setAttr(node, "aria-keyshortcuts", shortcut);
			setAttr(node, "hidden", !visible);
			setAttr(node, "inert", !visible);
			setAttr(node, "tabindex", visible ? null : "-1");
			node.disabled = disabled;
			setAttr(node, "data-disabled", disabled);
			setAttr(node, "data-shortcut", shortcut);
			setAttr(node, "data-status", activeStatus);
			setAttr(node, "data-visible", visible);
			setAttr(node, "data-hidden", !visible);
		});

		// Side effects run after the DOM is written: status callbacks, the
		// fallback to the first item, and focus for a finished navigation.
		infos.forEach((info) => {
			const record = info.record;

			if(record.lastStatus !== undefined && record.lastStatus !== info.status && record.onStatusChange) {
				const status = info.status;

				queueMicrotask(() => record.onStatusChange(status));
			}

			record.lastStatus = info.status;
		});

		if(total > 0 && index < 0) {
			if(!jumpQueued) {
				jumpQueued = true;
				queueMicrotask(() => {
					jumpQueued = false;

					if(view && view.total > 0 && view.index < 0) {
						go(view.order[0].name);
					}
				});
			}

			return;
		}

		const changed = previousActive !== name;

		previousActive = name;

		if(!pending || pending.name !== name) {
			if(controlled && changed && current) {
				pending = null;
				untracked(() => current.record.node.focus());
			}

			return;
		}

		if(current) {
			const target = pending.target;

			untracked(() => (target === "invalid" ? focusInvalid(current) : current.record.node.focus()));
		}

		pending = null;
	};

	const writeItem = (info, flow) => {
		const record = info.record;
		const node = record.node;
		const descriptions = [...node.querySelectorAll(roleOf("questionnaire-description"))]
			.filter((part) => closestRole(part, "questionnaire-item") === node)
			.map((part) => part.id);
		const errors = [...node.querySelectorAll(roleOf("questionnaire-error"))]
			.filter((part) => closestRole(part, "questionnaire-item") === node);
		const describedBy = [...descriptions, ...(info.invalid ? errors.map((part) => part.id) : []), record.describedBy]
			.filter(Boolean).join(" ") || null;
		const keys = [
			record.keyshortcuts,
			info.active ? "Meta+Enter Control+Enter" : null,
			info.active && info.enabledAnswers.length ? "ArrowUp ArrowDown" : null,
			info.active && !flow.first ? "ArrowLeft" : null,
			info.active && !flow.last && info.status !== "unanswered" ? "ArrowRight" : null
		].filter(Boolean).join(" ") || null;

		setAttr(node, "aria-describedby", describedBy);
		setAttr(node, "aria-invalid", info.invalid ? "true" : null);
		setAttr(node, "aria-keyshortcuts", keys);
		node.disabled = info.disabled;
		setAttr(node, "hidden", !info.active);
		setAttr(node, "inert", !info.active);
		setAttr(node, "data-active", info.active);
		setAttr(node, "data-disabled", info.disabled);
		setAttr(node, "data-invalid", info.invalid);
		setAttr(node, "data-multiple", record.multiple);
		setAttr(node, "data-required", record.required);
		setAttr(node, "data-status", info.status);

		errors.forEach((part) => {
			const local = errorStates.get(part);
			const text = record.required ? "Choose an answer to continue." : "Choose an answer or skip this question.";

			untracked(() => {
				if(local && local.text !== text) {
					local.text = text;
				}
			});

			setAttr(part, "hidden", !info.invalid);
			setAttr(part, "role", info.invalid ? "alert" : null);
			setAttr(part, "data-invalid", info.invalid);
		});

		[...node.querySelectorAll("[data-slot=questionnaire-choices]")]
			.filter((part) => closestRole(part, "questionnaire-item") === node)
			.forEach((part) => setAttr(part, "data-shortcuts", flow.shortcuts));

		info.answers.forEach((answer) => {
			const input = answer.node;
			const disabled = info.disabled || Boolean(read(answer.disabled));
			const selected = info.selected(answer);

			if(answer.kind === "input") {
				const filled = answer.st.filled;

				setAttr(input, "aria-invalid", info.invalid ? "true" : null);
				setAttr(input, "aria-keyshortcuts", keyshortcuts(null, !disabled && filled && selected));
				input.disabled = disabled;
				setAttr(input, "form", selected ? null : "");
				setAttr(input, "name", selected ? record.name : null);
				setAttr(input, "data-disabled", disabled);
				setAttr(input, "data-invalid", info.invalid);
				setAttr(input, "data-filled", filled);
				setAttr(input, "data-empty", !filled);

				return;
			}

			const controlledChoice = answer.checked !== undefined;
			const checked = controlledChoice ? (info.status === "skipped" ? false : Boolean(read(answer.checked))) : selected;
			const shortcut = info.shortcutOf(answer);
			const type = record.multiple ? "checkbox" : "radio";

			if(input.type !== type) {
				input.type = type;
			}

			input.defaultChecked = controlledChoice ? Boolean(read(answer.checked)) : answer.defaultSelected;
			input.checked = checked;
			setAttr(input, "aria-invalid", info.invalid ? "true" : null);
			setAttr(input, "aria-keyshortcuts", keyshortcuts(shortcut, !disabled && checked));
			input.disabled = disabled;
			setAttr(input, "name", info.status === "skipped" ? null : record.name);
			input.required = record.required && !record.multiple && !info.hasInputAnswer;

			[answer.label, input].filter(Boolean).forEach((part) => {
				setAttr(part, "data-checked", checked);
				setAttr(part, "data-unchecked", !checked);
				setAttr(part, "data-disabled", disabled);
				setAttr(part, "data-invalid", info.invalid);
				setAttr(part, "data-shortcut", shortcut);
				setAttr(part, "data-type", type);
			});

			if(answer.shortcut) {
				setAttr(answer.shortcut, "hidden", shortcut === null);
				setAttr(answer.shortcut, "data-shortcut", shortcut);

				if(answer.shortcutText.data !== (shortcut || "")) {
					answer.shortcutText.data = shortcut || "";
				}
			}
		});
	};

	const answerAt = (target) => {
		const answer = answerRecords.get(target);

		return answer && view && view.current && view.current.enabledAnswers.includes(answer) ? answer : null;
	};

	form.addEventListener("change", (event) => {
		const answer = answerRecords.get(event.target);

		if(!answer || answer.kind !== "choice") {
			return;
		}

		// Read before the user's handler: a state write there re-syncs the
		// inputs to the previous selection.
		const checked = event.target.checked;

		if(answer.onChange) {
			answer.onChange(event);
		}

		if(event.defaultPrevented) {
			return;
		}

		const fieldset = closestRole(answer.node, "questionnaire-item");
		const record = fieldset ? itemRecords.get(fieldset) : null;

		if(!record) {
			return;
		}

		if(answer.checked !== undefined) {
			if(record.st.skipped && Boolean(read(answer.checked)) === checked) {
				record.st.skipped = false;
			}

			// A controlled choice shows what its `checked` says, not the click.
			tick.version += 1;
			return;
		}

		select(record, answer, checked);
	});

	form.addEventListener("input", (event) => {
		const answer = answerRecords.get(event.target);

		if(!answer || answer.kind !== "input") {
			return;
		}

		const filled = event.target.value.trim().length > 0;

		if(answer.onChange) {
			answer.onChange(event);
		}

		if(event.defaultPrevented) {
			return;
		}

		const fieldset = closestRole(answer.node, "questionnaire-item");
		const record = fieldset ? itemRecords.get(fieldset) : null;

		answer.st.filled = filled;

		if(record) {
			select(record, answer, filled);
		}
	});

	form.addEventListener("click", (event) => {
		const nav = event.target instanceof Element ? event.target.closest(roleOf("questionnaire-nav")) : null;

		if(!nav || event.defaultPrevented || closestRole(nav, "questionnaire") !== form) {
			return;
		}

		const kind = nav.getAttribute("data-qs-nav");

		if(kind === "previous") {
			goPrevious();
		} else if(kind === "next") {
			goNext();
		} else if(kind === "skip") {
			skipCurrent();
		}
	});

	form.addEventListener("submit", (event) => {
		const failing = view ? view.flow.find((info) => !validateItem(info)) : null;

		if(failing) {
			event.preventDefault();
			go(failing.name, "invalid");

			if(failing.name === active.get()) {
				focusInvalid(failing);
				pending = null;
			}

			return;
		}

		if(onSubmit) {
			onSubmit(event);
		}
	});

	form.addEventListener("reset", (event) => {
		if(onReset) {
			onReset(event);
		}

		if(event.defaultPrevented) {
			return;
		}

		renderedItems().forEach(resetItem);

		const definition = itemDefinitions(read(own.items));
		const enabled = renderedItems().filter((record) => !read(record.disabled));
		const fallback = enabled.find((record) => record.name === own.defaultItem) || enabled[0];
		const target = definition ? initialItem(definition, own.defaultItem) : (fallback ? fallback.name : null);

		if(target) {
			go(target);
		}
	});

	form.addEventListener("keydown", (event) => {
		const current = view ? view.current : null;

		if(event.defaultPrevented || event.isComposing || event.keyCode === 229 || !current || !(event.target instanceof Element)) {
			return;
		}

		const target = event.target;

		if(event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey) {
			event.preventDefault();

			if(!event.repeat) {
				advance();
			}

			return;
		}

		if(event.metaKey || event.ctrlKey || event.altKey) {
			return;
		}

		if((event.key === "ArrowUp" || event.key === "ArrowDown") &&
			moveAnswerFocus(current, target, event.key === "ArrowDown" ? "next" : "previous")) {
			event.preventDefault();
			return;
		}

		if((event.key === "ArrowLeft" || event.key === "ArrowRight") && !isTextEditable(target) && !isRadio(target)) {
			event.preventDefault();

			if(event.repeat) {
				return;
			}

			if(event.key === "ArrowLeft") {
				goPrevious();
			} else if(current.status !== "unanswered") {
				goNext();
			}

			return;
		}

		if(event.key === "Enter") {
			const answer = answerAt(target);

			if(!answer) {
				return;
			}

			event.preventDefault();

			if(!event.repeat && carriesValue(answer)) {
				advance();
			}

			return;
		}

		if(!shortcuts || isTextEditable(target)) {
			return;
		}

		const key = shortcutFor(event.key, shortcuts);
		const answer = key ? current.enabledAnswers.find((entry) => current.shortcutOf(entry) === key) : null;

		if(answer) {
			event.preventDefault();

			if(!event.repeat) {
				answer.node.focus();

				if(answer.kind === "choice") {
					answer.node.click();
				}
			}
		}
	});

	const select = (record, answer, checked) => {
		const siblings = [...record.node.querySelectorAll(roleOf("questionnaire-answer"))]
			.map((node) => answerRecords.get(node))
			.filter((entry) => entry && entry !== answer && closestRole(entry.node, "questionnaire-item") === record.node);

		batch(() => {
			record.st.skipped = false;
			answer.st.selected = checked;

			if(checked && !record.multiple) {
				siblings.filter((entry) => entry.st.selected).forEach((entry) => {
					entry.st.selected = false;
				});
			}
		});
	};

	// Single-answer items keep only their first default.
	renderedItems().filter((record) => !record.multiple).forEach((record) => {
		const defaults = [...record.node.querySelectorAll(roleOf("questionnaire-answer"))]
			.map((node) => answerRecords.get(node))
			.filter((answer) => answer && answer.st.selected);

		defaults.slice(1).forEach((answer) => {
			answer.st.selected = false;
		});
	});

	effect(sync);
	onDispose(watchTree(form, () => {
		tick.version += 1;
	}));

	return form;
};

/**
 * `QuestionnaireProgress()` — "Question 1 of 3" with progressbar semantics.
 * `render: (props, { current, total, first, last }) => Element` draws it yourself.
 */
export const QuestionnaireProgress = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "render"]);
	const local = state({ current: 0, total: 0, first: false, last: false });
	const text = () => (local.total ? `Question ${local.current} of ${local.total}` : "");
	const attributes = () => Object.assign({
		"aria-label": "Questionnaire progress",
		"aria-live": "polite",
		"aria-valuemax": local.total || null,
		"aria-valuemin": local.total ? 1 : null,
		"aria-valuenow": local.total ? local.current : null,
		"aria-valuetext": local.total ? text() : null,
		role: "progressbar",
		"data-current": String(local.current),
		"data-first": local.first,
		"data-last": local.last,
		"data-total": String(local.total),
		"data-slot": "questionnaire-progress",
		[ROLE]: "questionnaire-progress"
	}, rest, {
		class: cn("min-h-[1lh] w-fit min-w-[14ch] text-xs font-medium text-muted-foreground tabular-nums", own.class)
	});

	if(typeof own.render === "function") {
		return when(() => `${local.current}/${local.total}/${local.first}/${local.last}`, () => {
			const node = untracked(() => own.render(attributes(), {
				current: local.current,
				total: local.total,
				first: local.first,
				last: local.last
			}));

			node.setAttribute(ROLE, "questionnaire-progress");
			progressStates.set(node, local);

			return node;
		});
	}

	const live = {
		"aria-valuemax": () => local.total || null,
		"aria-valuemin": () => (local.total ? 1 : null),
		"aria-valuenow": () => (local.total ? local.current : null),
		"aria-valuetext": () => (local.total ? text() : null),
		"data-current": () => String(local.current),
		"data-first": () => local.first,
		"data-last": () => local.last,
		"data-total": () => String(local.total)
	};
	const node = renderPart(own.render, "div", Object.assign(untracked(attributes), live), children.length ? children : [text]);

	progressStates.set(node, local);

	return node;
};

/**
 * One question: a fieldset, shown while it is the active item.
 *
 * @param {object} props
 * @param {string} props.name the form field name of this question's answer
 * @param {boolean} [props.required] must be answered (no Skip)
 * @param {boolean} [props.multiple] checkboxes instead of radios
 * @param {boolean|Function} [props.disabled] leave the question out of the flow
 * @param {boolean|Function} [props.invalid] force the invalid state (blocks Next)
 * @param {Function} [props.onStatusChange] (status) => void
 */
export const QuestionnaireItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "name", "required", "multiple", "disabled", "invalid", "onStatusChange", "aria-describedby", "aria-keyshortcuts"]);

	const node = el("fieldset", Object.assign({
		tabindex: "-1",
		hidden: true,
		inert: true
	}, rest, {
		"data-slot": "questionnaire-item",
		[ROLE]: "questionnaire-item",
		class: cn("flex min-w-0 flex-col gap-5 border-0 p-0 outline-none", own.class)
	}), ...children);

	itemRecords.set(node, {
		node,
		name: own.name,
		required: Boolean(own.required),
		multiple: Boolean(own.multiple),
		disabled: own.disabled,
		invalid: own.invalid,
		onStatusChange: own.onStatusChange,
		describedBy: own["aria-describedby"],
		keyshortcuts: own["aria-keyshortcuts"],
		st: state({ skipped: false, attempted: false }),
		lastStatus: undefined
	});

	return node;
};

/** The question, the fieldset's `<legend>` (or `render`'s element). */
export const QuestionnaireTitle = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "render"]);

	return renderPart(own.render, "legend", Object.assign({}, rest, {
		"data-slot": "questionnaire-title",
		class: cn("font-heading text-base font-semibold text-pretty [&:not(:has(~[data-slot=questionnaire-description]))]:mb-5", own.class)
	}), children);
};

/** Supporting text, wired into the item's `aria-describedby`. */
export const QuestionnaireDescription = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "render", "id"]);

	return renderPart(own.render, "p", Object.assign({ id: own.id || uid("questionnaire-description") }, rest, {
		"data-slot": "questionnaire-description",
		[ROLE]: "questionnaire-description",
		class: cn("text-sm text-pretty text-muted-foreground", own.class)
	}), children);
};

/** The answer list (a grid of choices). */
export const QuestionnaireChoices = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "render"]);

	return renderPart(own.render, "div", Object.assign({}, rest, {
		"data-slot": "questionnaire-choices",
		class: cn("group/questionnaire-choices grid min-w-0 gap-3", own.class)
	}), children);
};

/**
 * One answer: a label around a visually hidden radio (checkbox in a
 * `multiple` item), an indicator, the label text and its shortcut key.
 *
 * @param {object} props
 * @param {string} props.value the submitted value
 * @param {boolean|Function} [props.checked] controlled checked state
 * @param {boolean} [props.defaultChecked]
 * @param {boolean|Function} [props.disabled]
 * @param {Function} [props.onChange] (event) => void, before the questionnaire reacts
 */
export const QuestionnaireChoice = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "checked", "defaultChecked", "disabled", "onChange", "onchange"]);
	const shortcutText = document.createTextNode("");
	const shortcut = el("span", {
		"aria-hidden": "true",
		hidden: true,
		"data-slot": "questionnaire-choice-shortcut",
		class: "pointer-events-none ms-auto hidden size-5 shrink-0 translate-y-[--spacing(0.45)] items-center justify-center rounded-md border border-input bg-background font-mono text-[0.625rem] leading-none font-medium text-muted-foreground shadow-xs group-has-data-[slot=questionnaire-choice-description]/questionnaire-choice:translate-y-0.5 group-data-[shortcut]/questionnaire-choice:inline-flex"
	}, shortcutText);
	const input = el("input", {
		type: "radio",
		id: uid("questionnaire-choice"),
		value: own.value,
		"data-slot": "questionnaire-choice-input",
		[ROLE]: "questionnaire-answer",
		class: "absolute inset-0 z-10 size-full cursor-pointer opacity-0"
	});

	const label = el("label", Object.assign({}, rest, {
		"data-slot": "questionnaire-choice",
		class: cn(
			"group/questionnaire-choice relative flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-input bg-transparent px-4 py-3.5 text-start text-sm shadow-xs transition-colors outline-none select-none hover:bg-muted/50 has-[>input:focus-visible]:border-ring has-[>input:focus-visible]:ring-3 has-[>input:focus-visible]:ring-ring/50 data-invalid:border-destructive dark:bg-input/20 data-checked:border-primary/40 data-checked:bg-muted dark:data-checked:bg-muted",
			"data-disabled:pointer-events-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
			own.class
		)
	}),
	input,
	el("span", {
		"aria-hidden": "true",
		"data-slot": "questionnaire-choice-indicator",
		class: "pointer-events-none relative flex size-4 shrink-0 translate-y-[--spacing(0.45)] items-center justify-center rounded-[4px] border border-input group-has-data-[slot=questionnaire-choice-description]/questionnaire-choice:translate-y-0.5 group-data-[type=radio]/questionnaire-choice:rounded-full group-data-checked/questionnaire-choice:border-primary group-data-checked/questionnaire-choice:bg-primary group-data-checked/questionnaire-choice:text-primary-foreground dark:bg-input/30 dark:group-data-checked/questionnaire-choice:bg-primary"
	},
	el("span", {
		"data-slot": "questionnaire-choice-indicator-dot",
		class: "hidden size-2 rounded-full bg-primary-foreground group-data-[type=checkbox]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:block"
	}),
	CheckIcon({
		"data-slot": "questionnaire-choice-indicator-check",
		class: "hidden size-3.5 group-data-[type=radio]/questionnaire-choice:hidden group-data-checked/questionnaire-choice:block"
	})),
	el("span", {
		"data-slot": "questionnaire-choice-label",
		class: "flex min-w-0 flex-1 flex-col gap-1 leading-snug"
	}, ...children),
	shortcut);

	answerRecords.set(input, {
		kind: "choice",
		node: input,
		label,
		shortcut,
		shortcutText,
		value: own.value,
		checked: own.checked,
		disabled: own.disabled,
		defaultSelected: Boolean(own.defaultChecked),
		onChange: own.onChange || own.onchange,
		st: state({ selected: Boolean(own.defaultChecked), filled: false })
	});

	return label;
};

/** Secondary text under a choice's label. */
export const QuestionnaireChoiceDescription = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("span", Object.assign({}, rest, {
		"data-slot": "questionnaire-choice-description",
		class: cn("text-muted-foreground", own.class)
	}), ...children);
};

/**
 * A free-text answer. It holds the item's name (and so its value) while it
 * has text; picking a choice afterwards detaches it with `form=""`.
 *
 * @param {object} [props]
 * @param {string} [props.type] text-like input type (default "text")
 * @param {string} [props.defaultValue]
 * @param {boolean|Function} [props.disabled]
 * @param {Function} [props.onChange] (event) => void, on each input event
 */
export const QuestionnaireInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "id", "type", "defaultValue", "disabled", "onChange", "name", "form"]);
	const filled = hasText(own.defaultValue);
	const input = el("input", Object.assign({
		id: own.id || uid("questionnaire-input"),
		type: own.type || "text"
	}, rest, {
		"data-slot": "questionnaire-input",
		[ROLE]: "questionnaire-answer",
		class: cn(
			"h-9 min-h-11 w-full min-w-0 rounded-md border border-input bg-transparent px-2.5 py-1 text-base shadow-xs transition-[color,box-shadow,background-color] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 sm:min-h-0 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
			"selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground",
			own.class
		)
	}));

	if(own.defaultValue !== undefined) {
		input.defaultValue = String(own.defaultValue);
	}

	answerRecords.set(input, {
		kind: "input",
		node: input,
		disabled: own.disabled,
		defaultSelected: filled,
		onChange: own.onChange,
		st: state({ selected: filled, filled })
	});

	return el("div", {
		"data-slot": "questionnaire-input-wrapper",
		class: "group/questionnaire-input relative w-full min-w-0"
	}, input);
};

/**
 * The item's error line, shown once the item is invalid (role="alert" and
 * part of `aria-describedby` then). Children replace the default sentence; a
 * thunk child returning null falls back to it.
 */
export const QuestionnaireError = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "render", "id"]);
	const local = state({ text: "Choose an answer to continue." });
	const fallback = () => local.text;
	const content = children.length === 1 && typeof children[0] === "function"
		? [() => {
			const value = children[0]();

			return value === null || value === undefined || value === false ? local.text : value;
		}]
		: children.length ? children : [fallback];
	const node = renderPart(own.render, "p", Object.assign({ id: own.id || uid("questionnaire-error"), hidden: true }, rest, {
		"data-slot": "questionnaire-error",
		[ROLE]: "questionnaire-error",
		class: cn("text-sm text-destructive", own.class)
	}), content);

	errorStates.set(node, local);

	return node;
};

/** The Previous / Skip / Next-or-Submit row (a three-column grid). */
export const QuestionnaireActions = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("div", Object.assign({}, rest, {
		"data-slot": "questionnaire-actions",
		class: cn("grid min-h-11 w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 sm:min-h-9", own.class)
	}), ...children);
};

const navButton = (kind, label, defaultVariant, placement) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "size", "variant", "disabled", "type"]);
	const size = own.size || "default";
	const variant = own.variant || defaultVariant;
	const node = el("button", Object.assign({
		type: own.type || (kind === "submit" ? "submit" : "button"),
		hidden: true,
		inert: true,
		"aria-hidden": "true",
		tabindex: "-1"
	}, rest, {
		"data-slot": `questionnaire-${kind}`,
		"data-size": size,
		"data-variant": variant,
		[ROLE]: "questionnaire-nav",
		"data-qs-nav": kind,
		class: cn(buttonVariants({ size, variant }), placement, "min-h-11 sm:min-h-0", own.class)
	}), ...(children.length ? children : [label]));

	navDisabled.set(node, own.disabled);

	return node;
};

/** Back one question; hidden on the first. */
export const QuestionnairePrevious = navButton("previous", "Previous", "outline", "col-start-1 row-start-1 justify-self-start");
/** Skip an optional question; shown only while the active item is not required. */
export const QuestionnaireSkip = navButton("skip", "Skip", "outline", "col-start-2 row-start-1 justify-self-end");
/** Validate and advance; hidden on the last question. */
export const QuestionnaireNext = navButton("next", "Next", "default", "col-start-3 row-start-1 justify-self-end");
/** Submit the form; shown on the last question. */
export const QuestionnaireSubmit = navButton("submit", "Submit", "default", "col-start-3 row-start-1 justify-self-end");
