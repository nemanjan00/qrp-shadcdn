/**
 * components/form-inputs.js — every shadcn control in qrp's input registry at
 * once, for qrp `form()` / `field()`, FormField and FormFields.
 *
 *   registerShadcnInputs();
 *   FormFields({ form, fields: { plan: { type: "select", options: […] }, news: { type: "switch" } } });
 *
 * Form itself needs none of the controls: `registerTextInputs()` (form.js)
 * registers Input and Textarea, and each control exports its own adapter
 * (`registerInput("switch", switchInput)`). This module is the opt-in that
 * brings them all: text-like types and textarea, `select` (the Radix-style
 * Select; `native-select` for the native one), `checkbox`, `radio`
 * (RadioGroup over `spec.options`), plus the types qrp has no native control
 * for: `switch`, `slider`, `toggle`, `combobox`.
 * https://ui.shadcn.com/docs/components/form
 */

import { registerInput } from "@nemanjan00/qrp/forms";
import { registerTextInputs } from "./form.js";
import { checkboxInput } from "./checkbox.js";
import { switchInput } from "./switch.js";
import { radioGroupInput } from "./radio-group.js";
import { sliderInput } from "./slider.js";
import { toggleInput } from "./toggle.js";
import { selectInput } from "./select.js";
import { nativeSelectInput } from "./native-select.js";
import { comboboxInput } from "./combobox.js";

// qrp input type → the control's adapter.
const CONTROLS = {
	select: selectInput,
	"native-select": nativeSelectInput,
	checkbox: checkboxInput,
	radio: radioGroupInput,
	switch: switchInput,
	slider: sliderInput,
	toggle: toggleInput,
	combobox: comboboxInput
};

let registered = false;

/**
 * Put the shadcn controls into qrp's input registry (once). Every factory keeps
 * qrp's contract — `(settings, key, spec) => Element`, two-way bound — so qrp
 * `form()` / `field()` and FormField render shadcn components: text-like types
 * and textarea, `select` (the Radix-style Select; `native-select` for the
 * native one), `checkbox`, `radio` (RadioGroup over `spec.options`), plus the
 * types qrp has no native control for: `switch`, `slider`, `toggle`, `combobox`.
 *
 * @returns {void}
 */
export const registerShadcnInputs = () => {
	if(registered) {
		return;
	}

	registered = true;

	registerTextInputs();

	Object.entries(CONTROLS).forEach(([type, factory]) => registerInput(type, factory));
};
