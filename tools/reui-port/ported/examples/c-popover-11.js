// Ported from ReUI's c-popover-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ArrowLeft as LucideArrowLeft, ArrowRight as LucideArrowRight, Compass as LucideCompass } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Invite Your Team",
	description: "Add team members by email to collaborate on projects in real time. Assign roles and manage permissions from the team settings."
}, {
	title: "Create a Project",
	description: "Set up your first project with a name, description, and timeline. Choose from templates or start from scratch."
}, {
	title: "Connect Integrations",
	description: "Link tools like GitHub, Slack, and Figma to streamline your workflow and keep everything in sync."
}, {
	title: "Set Up Notifications",
	description: "Customize which events trigger alerts — mentions, due dates, status changes, and deployment updates."
}];
export default function Pattern() {
	const s = state({
		currentStep: 0
	});
	const handleNext = () => {
		if(s.currentStep < steps.length - 1) {
			s.currentStep = s.currentStep + 1;
		}
	};
	const handlePrev = () => {
		if(s.currentStep > 0) {
			s.currentStep = s.currentStep - 1;
		}
	};
	const isFirst = () => s.currentStep === 0;
	const isLast = () => s.currentStep === steps.length - 1;
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline"
	}, lucideIcon("compass", LucideCompass, {
		"aria-hidden": "true"
	}), "Feature Tour")), PopoverContent({
		class: "w-72 gap-2 px-3 pt-3 pb-2",
		side: "top",
		sideOffset: 8
	}, el("div", {
		class: "space-y-2"
	}, el("p", {
		class: "leading-tight font-medium"
	}, () => steps[s.currentStep].title), el("p", {
		class: "text-muted-foreground"
	}, () => steps[s.currentStep].description)), el("div", {
		class: "flex items-center justify-between"
	}, el("span", {
		class: "text-muted-foreground"
	}, () => s.currentStep + 1, " of ", steps.length), el("div", {
		class: "flex gap-0.5"
	}, Button({
		"aria-label": "Previous step",
		class: "size-6",
		disabled: isFirst,
		onclick: handlePrev,
		size: "icon",
		variant: "ghost"
	}, lucideIcon("arrow-left", LucideArrowLeft, {
		class: "size-3.5",
		"aria-hidden": "true"
	})), Button({
		"aria-label": "Next step",
		class: "size-6",
		disabled: isLast,
		onclick: handleNext,
		size: "icon",
		variant: "ghost"
	}, lucideIcon("arrow-right", LucideArrowRight, {
		class: "size-3.5",
		"aria-hidden": "true"
	})))))));
}
