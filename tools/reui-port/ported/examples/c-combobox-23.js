// Ported from ReUI's c-combobox-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Combobox, ComboboxCollection, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList, ComboboxTrigger, ComboboxValue, Field, Item, ItemContent, ItemMedia, ItemTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { User } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const noLeadOption = {
	type: "none",
	value: "none",
	label: "No lead"
};
const teamMembers = [{
	type: "member",
	id: "member-1",
	value: "shuhrat-saipov",
	label: "Shuhrat Saipov",
	avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
	initials: "SS",
	isCurrentUser: true
}, {
	type: "member",
	id: "member-2",
	value: "nadia-karimova",
	label: "Nadia Karimova",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
	initials: "NK"
}, {
	type: "member",
	id: "member-3",
	value: "bekzod-rakhimov",
	label: "Bekzod Rakhimov",
	avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=96&h=96&dpr=2&q=80",
	initials: "BR"
}, {
	type: "member",
	id: "member-4",
	value: "lina-bauer",
	label: "Lina Bauer",
	avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&dpr=2&q=80",
	initials: "LB"
}, {
	type: "member",
	id: "member-5",
	value: "omar-haddad",
	label: "Omar Haddad",
	avatar: "https://images.unsplash.com/photo-1504593811423-6dd665756598?w=96&h=96&dpr=2&q=80",
	initials: "OH"
}, {
	type: "member",
	id: "member-6",
	value: "priya-nand",
	label: "Priya Nand",
	avatar: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=96&h=96&dpr=2&q=80",
	initials: "PN"
}, {
	type: "member",
	id: "member-7",
	value: "kenji-watan",
	label: "Kenji Watan",
	avatar: "https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=96&h=96&dpr=2&q=80",
	initials: "KW"
}, {
	type: "member",
	id: "member-8",
	value: "ava-sinclair",
	label: "Ava Sinclair",
	avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=96&h=96&dpr=2&q=80",
	initials: "AS"
}, {
	type: "member",
	id: "member-9",
	value: "nia-okafor",
	label: "Nia Okafor",
	avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=96&h=96&dpr=2&q=80",
	initials: "NO"
}, {
	type: "member",
	id: "member-10",
	value: "matteo-sosa",
	label: "Matteo Sosa",
	avatar: "https://images.unsplash.com/photo-1506795660185-2f0c6a1c7f6c?w=96&h=96&dpr=2&q=80",
	initials: "MS"
}, {
	type: "member",
	id: "member-11",
	value: "salma-rahman",
	label: "Salma Rahman",
	avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=96&h=96&dpr=2&q=80",
	initials: "SR"
}, {
	type: "member",
	id: "member-12",
	value: "jonas-meyer",
	label: "Jonas Meyer",
	avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
	initials: "JM"
}];
const leadOptions = [noLeadOption, ...teamMembers];
function UserGlyph({
	class: className
}) {
	return lucideIcon("user", User, {
		class: cn("size-4 shrink-0", className)
	});
}
function LeadTriggerLabel({
	option
}) {
	if (option.type === "none") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, UserGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, option.label));
	}
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, Avatar({
		class: "size-5"
	}, AvatarImage({
		src: option.avatar,
		alt: option.label
	}), AvatarFallback({
		class: "text-[9px]"
	}, option.initials)), el("span", {
		class: "truncate"
	}, option.label));
}
function LeadListRow({
	option
}) {
	if (option.type === "none") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, UserGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, option.label));
	}
	return Item({
		size: "xs",
		class: "p-0"
	}, ItemMedia(Avatar({
		class: "size-5"
	}, AvatarImage({
		src: option.avatar,
		alt: option.label
	}), AvatarFallback({
		class: "text-[9px]"
	}, option.initials))), ItemContent(ItemTitle({
		class: "gap-1 whitespace-nowrap"
	}, el("span", {}, option.label), option.isCurrentUser ? el("span", {
		class: "text-muted-foreground font-normal"
	}, "(You)") : null)));
}
export default function Pattern() {
	const s = state({
		lead: noLeadOption
	});
	return Field({
		class: "max-w-xs"
	}, Combobox({
		items: leadOptions,
		value: [s, "lead"],
		itemToStringValue: item => item.label,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "No lead"
	}, selectedLead => selectedLead ? LeadTriggerLabel({
		option: selectedLead
	}) : el("span", {
		class: "text-muted-foreground"
	}, "No lead"))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Select lead",
		class: "mb-1"
	}), ComboboxEmpty("No team members found."), ComboboxList(ComboboxItem({
		value: noLeadOption
	}, LeadListRow({
		option: noLeadOption
	})), ComboboxGroup({
		items: teamMembers
	}, ComboboxLabel("Team members"), ComboboxCollection(member => ComboboxItem({
		value: member
	}, LeadListRow({
		option: member
	}))))))));
}
