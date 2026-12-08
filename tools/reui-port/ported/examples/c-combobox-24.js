// Ported from ReUI's c-combobox-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage, Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxSeparator, ComboboxTrigger, ComboboxValue, Field, Item, ItemContent, ItemMedia, ItemTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { Users } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const noMembersOption = {
	id: "no-members",
	value: "none",
	label: "No members",
	searchText: "No members clear members remove members empty"
};
const teamMembers = [{
	id: "member-1",
	value: "alex-morgan",
	label: "Alex Morgan",
	avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
	initials: "AM",
	isCurrentUser: true
}, {
	id: "member-2",
	value: "emma-carter",
	label: "Emma Carter",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
	initials: "EC"
}, {
	id: "member-3",
	value: "ryan-mitchell",
	label: "Ryan Mitchell",
	initials: "RM"
}, {
	id: "member-4",
	value: "olivia-bennett",
	label: "Olivia Bennett",
	avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&dpr=2&q=80",
	initials: "OB"
}, {
	id: "member-5",
	value: "ethan-brooks",
	label: "Ethan Brooks",
	avatar: "https://images.unsplash.com/photo-1504593811423-6dd665756598?w=96&h=96&dpr=2&q=80",
	initials: "EB"
}, {
	id: "member-6",
	value: "sophia-reed",
	label: "Sophia Reed",
	avatar: "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=96&h=96&dpr=2&q=80",
	initials: "SR"
}, {
	id: "member-7",
	value: "lucas-hayes",
	label: "Lucas Hayes",
	avatar: "https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=96&h=96&dpr=2&q=80",
	initials: "LH"
}, {
	id: "member-8",
	value: "ava-sinclair",
	label: "Ava Sinclair",
	initials: "AS"
}, {
	id: "member-9",
	value: "mia-parker",
	label: "Mia Parker",
	avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=96&h=96&dpr=2&q=80",
	initials: "MP"
}, {
	id: "member-10",
	value: "noah-foster",
	label: "Noah Foster",
	avatar: "https://images.unsplash.com/photo-1506795660185-2f0c6a1c7f6c?w=96&h=96&dpr=2&q=80",
	initials: "NF"
}, {
	id: "member-11",
	value: "grace-collins",
	label: "Grace Collins",
	initials: "GC"
}, {
	id: "member-12",
	value: "jack-turner",
	label: "Jack Turner",
	avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
	initials: "JT"
}];
const memberSelectionOptions = [noMembersOption, ...teamMembers];
function isNoMembersOption(item) {
	return item.id === noMembersOption.id;
}
function isMemberSelectionItemEqual(item, value) {
	return item.id === value.id;
}
function UsersGlyph({
	class: className
}) {
	return lucideIcon("users", Users, {
		class: cn("size-4 shrink-0", className)
	});
}
function MemberAvatar({
	member,
	class: className,
	fallbackClassName
}) {
	return Avatar({
		class: className
	}, member.avatar ? AvatarImage({
		src: member.avatar,
		alt: member.label
	}) : null, AvatarFallback({
		class: cn("text-foreground text-[9px]", fallbackClassName)
	}, member.initials));
}
function MembersTriggerSummary({
	selectedMembers
}) {
	if (!selectedMembers.length) {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, UsersGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, "Members"));
	}
	const visibleMembers = selectedMembers.slice(0, 4);
	const hiddenMemberCount = selectedMembers.length - visibleMembers.length;
	const selectedLabel = selectedMembers.map(member => member.label).join(", ");
	const countLabel = selectedMembers.length === 1 ? "1 member" : hiddenMemberCount > 0 ? `+${hiddenMemberCount} ${hiddenMemberCount === 1 ? "member" : "members"}` : `${selectedMembers.length} members`;
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, el("span", {
		class: "sr-only"
	}, "Selected members: ", selectedLabel), AvatarGroup({
		class: "-space-x-1"
	}, visibleMembers.map(member => MemberAvatar({
		member: member,
		class: "size-5",
		fallbackClassName: "text-[9px]"
	}))), el("span", {
		class: "truncate"
	}, countLabel));
}
function MemberListRow({
	member
}) {
	return Item({
		size: "xs",
		class: "p-0"
	}, ItemMedia(MemberAvatar({
		member: member,
		class: "size-5"
	})), ItemContent(ItemTitle({
		class: "gap-1 whitespace-nowrap"
	}, el("span", {}, member.label), member.isCurrentUser ? el("span", {
		class: "text-muted-foreground font-normal"
	}, "(You)") : null)));
}
function MemberSelectionRow({
	option
}) {
	if (isNoMembersOption(option)) {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, UsersGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, option.label));
	}
	return MemberListRow({
		member: option
	});
}
export default function Pattern() {
	const s = state({
		members: teamMembers.slice(0, 5)
	});
	function handleMembersChange(nextMembers) {
		if (nextMembers.some(isNoMembersOption)) {
			s.members = [];
			return;
		}
		s.members = nextMembers.filter(member => !isNoMembersOption(member));
	}
	return Field({
		class: "max-w-xs"
	}, Combobox({
		multiple: true,
		items: memberSelectionOptions,
		value: () => s.members,
		onValueChange: handleMembersChange,
		itemToStringValue: item => isNoMembersOption(item) ? item.searchText : item.label,
		isItemEqualToValue: isMemberSelectionItemEqual,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "Members"
	}, selectedMembers => MembersTriggerSummary({
		selectedMembers: selectedMembers ?? []
	}))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Select members",
		class: "mb-1"
	}), ComboboxEmpty("No members found."), ComboboxList(ComboboxItem({
		value: noMembersOption
	}, MemberSelectionRow({
		option: noMembersOption
	})), ComboboxSeparator(), teamMembers.map(member => ComboboxItem({
		value: member
	}, MemberSelectionRow({
		option: member
	})))))));
}
