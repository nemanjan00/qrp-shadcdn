// Ported from ReUI's c-autocomplete-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// react-hook-form + zod become a state object and the schema's two rules,
// checked on submit only (mode and reValidateMode "onSubmit").
import { el, state } from "@nemanjan00/qrp";
import { Alert, AlertDescription, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet, toast } from "@nemanjan00/qrp-shadcdn";
import { Autocomplete, AutocompleteContent, AutocompleteEmpty, AutocompleteInput, AutocompleteItem, AutocompleteList } from "@nemanjan00/qrp-shadcdn/reui/autocomplete";
import { CircleAlert } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// FormSchema.feature: z.string().min(1, …).refine(…); the resolver reports the first issue.
const validateFeature = (value) => {
	if (value.length < 1) {
		return "Please select an item.";
	}
	if (!items.some(item => item.value === value)) {
		return "Please select a valid item.";
	}
	return null;
};

export default function Pattern() {
	const form = state({
		feature: "",
		error: null
	});
	const reset = () => {
		form.feature = "";
		form.error = null;
	};
	function onSubmit(data) {
		toast.success("Form submitted", {
			description: Alert({
				variant: "default"
			}, lucideIcon("circle-alert", CircleAlert, {}), AlertDescription("Your form has successfully submitted with feature: ", data.feature))
		});
		reset();
	}
	const handleSubmit = (event) => {
		event.preventDefault();
		form.error = validateFeature(form.feature);
		if (!form.error) {
			onSubmit({ feature: form.feature });
		}
	};
	return el("div", {
		class: "w-full max-w-xs"
	}, el("form", {
		onsubmit: handleSubmit
	}, FieldGroup(FieldSet(FieldGroup(Field({
		"data-invalid": () => (form.error ? "true" : null)
	}, FieldLabel({
		for: "autocomplete-feature"
	}, "Select Feature"), Autocomplete({
		items: items,
		value: [form, "feature"]
	}, AutocompleteInput({
		id: "autocomplete-feature",
		placeholder: "e.g. feature",
		"aria-invalid": () => String(Boolean(form.error))
	}), AutocompleteContent(AutocompleteEmpty("No items found."), AutocompleteList(item => AutocompleteItem({
		value: item.value
	}, item.value)))), FieldDescription("Search and select a component feature."), FieldError({
		errors: () => (form.error ? [form.error] : [])
	})))), Field({
		orientation: "horizontal"
	}, Button({
		variant: "outline",
		type: "button",
		onclick: reset,
		class: "flex-1"
	}, "Cancel"), Button({
		type: "submit",
		class: "flex-1"
	}, "Submit")))));
}
const items = [{
	id: "t1",
	value: "feature"
}, {
	id: "t2",
	value: "fix"
}, {
	id: "t3",
	value: "bug"
}, {
	id: "t4",
	value: "docs"
}, {
	id: "t5",
	value: "internal"
}, {
	id: "t6",
	value: "mobile"
}, {
	id: "c-accordion",
	value: "component: accordion"
}, {
	id: "c-alert-dialog",
	value: "component: alert dialog"
}, {
	id: "c-autocomplete",
	value: "component: autocomplete"
}, {
	id: "c-avatar",
	value: "component: avatar"
}, {
	id: "c-checkbox",
	value: "component: checkbox"
}, {
	id: "c-checkbox-group",
	value: "component: checkbox group"
}, {
	id: "c-collapsible",
	value: "component: collapsible"
}, {
	id: "c-combobox",
	value: "component: combobox"
}, {
	id: "c-context-menu",
	value: "component: context menu"
}, {
	id: "c-dialog",
	value: "component: dialog"
}, {
	id: "c-field",
	value: "component: field"
}, {
	id: "c-fieldset",
	value: "component: fieldset"
}, {
	id: "c-filterable-menu",
	value: "component: filterable menu"
}, {
	id: "c-form",
	value: "component: form"
}, {
	id: "c-input",
	value: "component: input"
}, {
	id: "c-menu",
	value: "component: menu"
}, {
	id: "c-menubar",
	value: "component: menubar"
}, {
	id: "c-meter",
	value: "component: meter"
}, {
	id: "c-navigation-menu",
	value: "component: navigation menu"
}, {
	id: "c-number-field",
	value: "component: number field"
}, {
	id: "c-popover",
	value: "component: popover"
}, {
	id: "c-preview-card",
	value: "component: preview card"
}, {
	id: "c-progress",
	value: "component: progress"
}, {
	id: "c-radio",
	value: "component: radio"
}, {
	id: "c-scroll-area",
	value: "component: scroll area"
}, {
	id: "c-select",
	value: "component: select"
}, {
	id: "c-separator",
	value: "component: separator"
}, {
	id: "c-slider",
	value: "component: slider"
}, {
	id: "c-switch",
	value: "component: switch"
}, {
	id: "c-tabs",
	value: "component: tabs"
}, {
	id: "c-toast",
	value: "component: toast"
}, {
	id: "c-toggle",
	value: "component: toggle"
}, {
	id: "c-toggle-group",
	value: "component: toggle group"
}, {
	id: "c-toolbar",
	value: "component: toolbar"
}, {
	id: "c-tooltip",
	value: "component: tooltip"
}];
