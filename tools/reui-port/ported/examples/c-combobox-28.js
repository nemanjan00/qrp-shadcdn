// Ported from ReUI's c-combobox-28 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Combobox, ComboboxCollection, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, ComboboxLabel, ComboboxList, ComboboxSeparator, ComboboxTrigger, ComboboxValue, Field, Item, ItemContent, ItemMedia, ItemTitle, cn } from "@nemanjan00/qrp-shadcdn";
import { Send, User } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const noAssigneeOption = {
	type: "none",
	id: "no-assignee",
	value: "none",
	label: "No assignee",
	searchText: "No assignee unassigned clear assignee remove assignee"
};
const teamMembers = [{
	type: "member",
	id: "member-1",
	value: "alex-morgan",
	label: "Alex Morgan",
	avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&dpr=2&q=80",
	initials: "AM",
	isCurrentUser: true,
	searchText: "Alex Morgan current user owner"
}, {
	type: "member",
	id: "member-2",
	value: "emma-carter",
	label: "Emma Carter",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
	initials: "EC",
	searchText: "Emma Carter product design"
}, {
	type: "member",
	id: "member-3",
	value: "ryan-mitchell",
	label: "Ryan Mitchell",
	avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=96&h=96&dpr=2&q=80",
	initials: "RM",
	searchText: "Ryan Mitchell engineering backend"
}, {
	type: "member",
	id: "member-4",
	value: "olivia-bennett",
	label: "Olivia Bennett",
	avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=96&h=96&dpr=2&q=80",
	initials: "OB",
	searchText: "Olivia Bennett growth marketing"
}, {
	type: "member",
	id: "member-5",
	value: "ethan-brooks",
	label: "Ethan Brooks",
	avatar: "https://images.unsplash.com/photo-1504593811423-6dd665756598?w=96&h=96&dpr=2&q=80",
	initials: "EB",
	searchText: "Ethan Brooks operations"
}];
const inviteOption = {
	type: "invite",
	id: "invite-user",
	value: "invite",
	label: "Invite...",
	searchText: "Invite new user teammate member collaborator"
};
const assigneeOptions = [noAssigneeOption, ...teamMembers, inviteOption];
function UserGlyph({
	class: className
}) {
	return lucideIcon("user", User, {
		class: cn("size-4 shrink-0", className)
	});
}
function PaperPlaneIcon({
	class: className
}) {
	return lucideIcon("send", Send, {
		class: cn("size-4 shrink-0", className)
	});
}
function AssigneeTriggerLabel({
	option,
	placeholder
}) {
	if (!option) {
		return el("span", {
			class: "text-muted-foreground truncate"
		}, placeholder);
	}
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
function AssigneeListRow({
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
	if (option.type === "invite") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, PaperPlaneIcon({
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
		assignee: null
	});
	const selectedAssignee = () => s.assignee ?? noAssigneeOption;
	function handleAssigneeChange(nextAssignee) {
		if (!nextAssignee || nextAssignee.type === "invite") {
			return;
		}
		s.assignee = nextAssignee.type === "member" ? nextAssignee : null;
	}
	return Field({
		class: "max-w-xs"
	}, Combobox({
		items: assigneeOptions,
		value: selectedAssignee,
		onValueChange: handleAssigneeChange,
		itemToStringValue: item => item.searchText,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "No assignee"
	}, selectedAssignee => AssigneeTriggerLabel({
		option: selectedAssignee,
		placeholder: "No assignee"
	}))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Select assignee",
		class: "mb-1"
	}), ComboboxEmpty("No assignees found."), ComboboxList(ComboboxItem({
		value: noAssigneeOption
	}, AssigneeListRow({
		option: noAssigneeOption
	})), ComboboxSeparator(), ComboboxGroup({
		items: teamMembers
	}, ComboboxLabel("Team members"), ComboboxCollection(member => ComboboxItem({
		value: member
	}, AssigneeListRow({
		option: member
	})))), ComboboxSeparator(), ComboboxGroup({
		items: [inviteOption]
	}, ComboboxLabel("New user"), ComboboxCollection(item => ComboboxItem({
		value: item
	}, AssigneeListRow({
		option: item
	}))))))));
}
