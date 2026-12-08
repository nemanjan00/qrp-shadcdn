// Ported from ReUI's c-field-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldDescription, FieldGroup, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
// radix-vega's SelectContent defaults to position "item-aligned"; qrp-shadcdn's to "popper".
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, FieldGroup(Field(FieldLabel({
		for: "plan-selection"
	}, "Subscription Plan"), Select({
		defaultValue: "pro"
	}, SelectTrigger({
		id: "plan-selection"
	}, SelectValue({
		placeholder: "Select a plan"
	})), SelectContent({
		position: "item-aligned"
	}, SelectItem({
		value: "free"
	}, "Free - Basic features"), SelectItem({
		value: "pro"
	}, "Pro - Advanced tools"), SelectItem({
		value: "enterprise"
	}, "Enterprise - Custom solutions"))), FieldDescription("Choose the plan that best fits your needs.")), Field(FieldLabel({
		for: "billing-cycle"
	}, "Billing Cycle"), Select({
		defaultValue: "yearly"
	}, SelectTrigger({
		id: "billing-cycle"
	}, SelectValue({
		placeholder: "Select billing cycle"
	})), SelectContent({
		position: "item-aligned"
	}, SelectItem({
		value: "monthly"
	}, "Monthly billing"), SelectItem({
		value: "yearly"
	}, "Yearly billing (Save 20%)"))), FieldDescription("Billing cycles can be changed at any time."))));
}
