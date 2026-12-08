// Ported from ReUI's c-combobox-27 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxSeparator, ComboboxTrigger, ComboboxValue, Field, cn } from "@nemanjan00/qrp-shadcdn";
import { BriefcaseBusiness, GitBranch, Layers, Package, Sparkles, Users } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const noTeamOption = {
	type: "none",
	id: "no-team",
	label: "No team",
	searchText: "No team clear team remove team empty"
};
const teamOptions = [{
	type: "team",
	id: "testo-growth",
	value: "testo-growth",
	label: "Testo Growth",
	tone: "lime",
	searchText: "Testo Growth experiments lifecycle activation"
}, {
	type: "team",
	id: "atlas-platform",
	value: "atlas-platform",
	label: "Atlas Platform",
	tone: "sky",
	searchText: "Atlas Platform infrastructure systems"
}, {
	type: "team",
	id: "nova-studio",
	value: "nova-studio",
	label: "Nova Studio",
	tone: "violet",
	searchText: "Nova Studio design systems creative"
}, {
	type: "team",
	id: "pulse-support",
	value: "pulse-support",
	label: "Pulse Support",
	tone: "rose",
	searchText: "Pulse Support product health customer care"
}, {
	type: "team",
	id: "orbit-ops",
	value: "orbit-ops",
	label: "Orbit Ops",
	tone: "amber",
	searchText: "Orbit Ops operations dependencies releases"
}];
const teamSelectionOptions = [noTeamOption, ...teamOptions];
function EmptyTeamGlyph({
	class: className
}) {
	return lucideIcon("users", Users, {
		class: cn("size-4 shrink-0", className)
	});
}
const teamToneClassName = {
	lime: "text-lime-600! [&_*]:text-lime-600!",
	sky: "text-sky-600! [&_*]:text-sky-600!",
	violet: "text-violet-600! [&_*]:text-violet-600!",
	amber: "text-amber-600! [&_*]:text-amber-600!",
	rose: "text-rose-600! [&_*]:text-rose-600!"
};
function TeamMark({
	team
}) {
	const className = cn("size-4 shrink-0", teamToneClassName[team.tone]);
	switch (team.tone) {
		case "sky":
			return lucideIcon("layers", Layers, {
				class: className
			});
		case "violet":
			return lucideIcon("briefcase-business", BriefcaseBusiness, {
				class: className
			});
		case "amber":
			return lucideIcon("git-branch", GitBranch, {
				class: className
			});
		case "rose":
			return lucideIcon("package", Package, {
				class: className
			});
		case "lime":
		default:
			return lucideIcon("sparkles", Sparkles, {
				class: className
			});
	}
}
function TeamTriggerLabel({
	value,
	placeholder
}) {
	if (!value) {
		return el("span", {
			class: "text-muted-foreground truncate"
		}, placeholder);
	}
	if (value.type === "none") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, EmptyTeamGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, value.label));
	}
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, TeamMark({
		team: value
	}), el("span", {
		class: "truncate"
	}, value.label));
}
function TeamOptionRow({
	option
}) {
	if (option.type === "none") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, EmptyTeamGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, option.label));
	}
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, TeamMark({
		team: option
	}), el("span", {
		class: "truncate"
	}, option.label));
}
export default function Pattern() {
	const s = state({
		team: teamOptions[0]
	});
	const selectedTeam = () => s.team ?? noTeamOption;
	function handleTeamChange(nextTeam) {
		s.team = nextTeam?.type === "team" ? nextTeam : null;
	}
	return Field({
		class: "max-w-xs"
	}, Combobox({
		items: teamSelectionOptions,
		value: selectedTeam,
		onValueChange: handleTeamChange,
		itemToStringValue: item => item.searchText,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "Select team"
	}, selectedTeam => TeamTriggerLabel({
		value: selectedTeam,
		placeholder: "Select team"
	}))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Select team",
		class: "mb-1"
	}), ComboboxEmpty("No teams found."), ComboboxList(ComboboxItem({
		value: noTeamOption
	}, TeamOptionRow({
		option: noTeamOption
	})), ComboboxSeparator(), teamOptions.map(item => ComboboxItem({
		value: item
	}, TeamOptionRow({
		option: item
	})))))));
}
