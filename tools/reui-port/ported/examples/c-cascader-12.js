// Ported from ReUI's c-cascader-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Field, FieldDescription, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { Cascader, CascaderBreadcrumb, CascaderContent, CascaderEmpty, CascaderInput, CascaderItems, CascaderList, CascaderNav, CascaderPanel, CascaderStatus, CascaderTrigger, CascaderValue } from "@nemanjan00/qrp-shadcdn/reui/cascader";
const topics = [{
	value: "billing",
	label: "Billing",
	children: [{
		value: "billing.invoice",
		label: "Invoice question"
	}, {
		value: "billing.refund",
		label: "Refund request"
	}, {
		value: "billing.plan",
		label: "Change plan"
	}, {
		value: "billing.tax",
		label: "Tax details"
	}]
}, {
	value: "technical",
	label: "Technical",
	children: [{
		value: "technical.api",
		label: "API",
		children: [{
			value: "technical.api.auth",
			label: "Authentication"
		}, {
			value: "technical.api.limits",
			label: "Rate limits"
		}, {
			value: "technical.api.webhooks",
			label: "Webhooks"
		}]
	}, {
		value: "technical.bug",
		label: "Bug report"
	}, {
		value: "technical.performance",
		label: "Performance"
	}]
}, {
	value: "account",
	label: "Account",
	children: [{
		value: "account.login",
		label: "Cannot sign in"
	}, {
		value: "account.email",
		label: "Change email"
	}, {
		value: "account.delete",
		label: "Delete account"
	}]
}, {
	value: "team",
	label: "Team",
	children: [{
		value: "team.invite",
		label: "Invites"
	}, {
		value: "team.seats",
		label: "Seats"
	}, {
		value: "team.roles",
		label: "Roles"
	}]
}, {
	value: "licensing",
	label: "Licensing",
	children: [{
		value: "licensing.key",
		label: "License key"
	}, {
		value: "licensing.transfer",
		label: "Transfer a license"
	}]
}, {
	value: "security",
	label: "Security",
	children: [{
		value: "security.report",
		label: "Report a vulnerability"
	}, {
		value: "security.sso",
		label: "SSO setup"
	}]
}, {
	value: "feedback",
	label: "Product feedback"
}, {
	value: "other",
	label: "Something else"
}];

/**
 * Form integration. `name` makes the cascader submit like any native field, so
 * it works with a plain form action or any form library without a controller
 * wrapper. The submitted value is the selected node's `value`.
 */
export default function Pattern() {
	const s = state({
		submitted: null
	});
	return el("div", {
		class: "flex w-full justify-center p-4"
	}, el("form", {
		class: "flex w-full max-w-sm flex-col gap-4",
		onsubmit: event => {
			event.preventDefault();
			const data = new FormData(event.currentTarget);
			s.submitted = String(data.get("topic") ?? "");
		}
	}, Field(FieldLabel({
		for: "topic-trigger"
	}, "What do you need help with?"), Cascader({
		items: topics,
		name: "topic"
	}, CascaderTrigger({
		id: "topic-trigger",
		render: Button({
			variant: "outline",
			class: "w-full justify-between gap-2 font-normal"
		})
	}, CascaderValue({
		placeholder: "Select a topic"
	})), CascaderContent({
		class: "w-(--anchor-width)"
	}, CascaderPanel(CascaderNav(CascaderInput()), CascaderBreadcrumb(), CascaderEmpty(), CascaderList(CascaderItems()), CascaderStatus()))), FieldDescription("Pick the most specific topic you can.")), Button({
		type: "submit",
		class: "w-full"
	}, "Submit request"), () => s.submitted ? el("p", {
		class: "text-muted-foreground text-xs"
	}, "Submitted ", el("code", {
		class: "text-foreground"
	}, "topic=", () => s.submitted)) : null));
}
