// Ported from ReUI's c-trace-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { derive, el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { Ban, CircleCheck, CircleDashed, KeyRound } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const MEMBERS = [{
	value: "maria",
	label: "Maria Lopez",
	role: "viewer",
	mfa: true
}, {
	value: "sam",
	label: "Sam Okafor",
	role: "billing",
	mfa: false
}, {
	value: "priya",
	label: "Priya Shah",
	role: "admin",
	mfa: true
}];
const RESOURCES = [{
	value: "billing",
	label: "Billing settings",
	roles: ["billing", "admin"],
	needsMfa: false,
	sharedWith: []
}, {
	value: "keys",
	label: "API keys",
	roles: ["admin"],
	needsMfa: true,
	sharedWith: []
}, {
	value: "deck",
	label: "Q3 board deck",
	roles: ["admin"],
	needsMfa: false,
	sharedWith: ["maria"]
}];
const ROLE_NAMES = {
	viewer: "Viewer",
	billing: "Billing admin",
	admin: "Admin"
};
// The icon is hidden from assistive tech, so the deciding rule says so in words.
const VERDICT_PREFIX = {
	allow: "Allowed: ",
	deny: "Denied: ",
	pass: "",
	skipped: "Not reached: "
};

// Rules run in order and the first allow or deny decides. Everything after the
// deciding rule is still listed, as pending, so a reader sees which rules never
// got a say instead of wondering whether they were checked.
function evaluate(memberId, resourceId) {
	const member = MEMBERS.find(m => m.value === memberId) ?? MEMBERS[0];
	const resource = RESOURCES.find(r => r.value === resourceId) ?? RESOURCES[0];
	const first = member.label.split(" ")[0];
	const checks = [];
	const verdicts = [];
	checks.push({
		id: "member",
		text: `${first} is a member of Northwind`
	});
	verdicts.push("pass");
	if (resource.needsMfa) {
		checks.push({
			id: "mfa",
			text: member.mfa ? `Needs 2FA, and ${first} has it on` : `Needs 2FA, and ${first} has it off`
		});
		verdicts.push(member.mfa ? "pass" : "deny");
	}
	const shared = resource.sharedWith.includes(member.value);
	checks.push({
		id: "share",
		text: shared ? `Shared with ${first} directly` : `Not shared with ${first} directly`
	});
	verdicts.push(shared ? "allow" : "pass");
	const allowed = resource.roles.includes(member.role);
	const role = ROLE_NAMES[member.role];
	checks.push({
		id: "role",
		text: allowed ? `The ${role} role can open ${resource.label}` : `Needs ${resource.roles.map(r => ROLE_NAMES[r]).join(" or ")}, not ${role}`
	});
	verdicts.push(allowed ? "allow" : "deny");
	const decidedAt = verdicts.findIndex(v => v === "allow" || v === "deny");
	const rules = checks.map((check, index) => ({
		...check,
		verdict: index > decidedAt ? "skipped" : verdicts[index]
	}));
	return {
		rules,
		allowed: verdicts[decidedAt] === "allow",
		first,
		resource
	};
}
export default function Pattern() {
	const s = state({
		memberId: "maria",
		resourceId: "billing"
	});
	const result = derive(() => evaluate(s.memberId, s.resourceId));
	const allowed = () => result.value.allowed;
	const verdict = () => `${result.value.first} ${allowed() ? "can open" : "cannot open"} ${result.value.resource.label}`;
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, el("div", {
		class: "grid grid-cols-2 gap-3"
	}, Field(FieldLabel({
		for: "access-member"
	}, "Member"), Select({
		items: MEMBERS,
		value: () => s.memberId,
		onValueChange: value => {
			if (value) s.memberId = value;
		}
	}, SelectTrigger({
		id: "access-member",
		class: "w-full"
	}, SelectValue()), SelectContent(MEMBERS.map(member => SelectItem({
		value: member.value
	}, member.label))))), Field(FieldLabel({
		for: "access-page"
	}, "Page"), Select({
		items: RESOURCES,
		value: () => s.resourceId,
		onValueChange: value => {
			if (value) s.resourceId = value;
		}
	}, SelectTrigger({
		id: "access-page",
		class: "w-full"
	}, SelectValue()), SelectContent(RESOURCES.map(item => SelectItem({
		value: item.value
	}, item.label)))))), Trace(TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine({
		status: () => allowed() ? undefined : "error"
	}, TraceIcon(() => VerdictGlyph({
		verdict: allowed() ? "allow" : "deny"
	})), TraceTitle(verdict), TraceDescription(() => result.value.rules.length, " rules"))), TraceCollapsibleContent(Trace(() => result.value.rules.map(rule => TraceLine({
		status: rule.verdict === "deny" ? "error" : rule.verdict === "skipped" ? "pending" : undefined
	}, TraceIcon(VerdictGlyph({
		verdict: rule.verdict
	})), TraceTitle(VERDICT_PREFIX[rule.verdict] ? `${VERDICT_PREFIX[rule.verdict]}${rule.text[0].toLowerCase()}${rule.text.slice(1)}` : rule.text))))))), el("p", {
		role: "status",
		class: "sr-only"
	}, verdict));
}
function VerdictGlyph({
	verdict
}) {
	if (verdict === "deny") {
		return lucideIcon("ban", Ban, {});
	}
	if (verdict === "allow") {
		return lucideIcon("key-round", KeyRound, {});
	}
	if (verdict === "skipped") {
		return lucideIcon("circle-dashed", CircleDashed, {});
	}
	return lucideIcon("circle-check", CircleCheck, {});
}
