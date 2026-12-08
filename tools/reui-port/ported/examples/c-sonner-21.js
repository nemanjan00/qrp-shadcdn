// Ported from ReUI's c-sonner-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, onDispose } from "@nemanjan00/qrp";
import { Button, Spinner, toast } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
function LoadingToast({
	message
}) {
	return el("div", {
		class: "bg-popover text-popover-foreground border-border rounded-md flex w-[356px] items-center gap-3 border p-4 shadow-lg"
	}, Spinner({
		class: "size-4 opacity-60"
	}), el("p", {
		class: "text-xs font-medium"
	}, message));
}
function SuccessToast() {
	return el("div", {
		class: "bg-popover text-popover-foreground border-border rounded-md flex w-[356px] items-start gap-3 border p-4 shadow-lg"
	}, el("div", {
		class: "flex size-4 shrink-0 items-center justify-center rounded-full bg-green-500 text-white"
	}, lucideIcon("check", LucideCheck, {
		class: "size-3"
	})), el("div", {
		class: "flex flex-1 flex-col gap-0.5"
	}, el("p", {
		class: "text-xs font-semibold"
	}, "Upload complete!"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "3 files uploaded successfully.")));
}
export default function Pattern() {
	let timers = [];
	const stop = () => {
		timers.forEach(clearTimeout);
		timers = [];
	};
	onDispose(stop);
	const startProgress = () => {
		const id = toast.custom(() => LoadingToast({
			message: "Preparing upload..."
		}), {
			duration: Infinity
		});
		const step = (delay, render, duration) => setTimeout(() => {
			toast.custom(render, {
				id,
				duration
			});
		}, delay);
		stop();
		timers = [step(1000, () => LoadingToast({
			message: "Uploading files... 30%"
		}), Infinity), step(2000, () => LoadingToast({
			message: "Uploading files... 70%"
		}), Infinity), step(3000, () => SuccessToast(), 4000)];
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: startProgress,
		variant: "outline",
		class: "w-fit"
	}, "Updatable Toast"));
}
