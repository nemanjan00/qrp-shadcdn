// Ported from ReUI's c-progress-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, onDispose, state } from "@nemanjan00/qrp";
import { Progress } from "@nemanjan00/qrp-shadcdn";
export default function BaseProgressStatus() {
	const s = state({
		downloadProgress: 0
	});

	// Get status message based on progress
	const getStatusMessage = progress => {
		if (progress < 5) return "Initializing download...";
		if (progress < 15) return "Setting up environment...";
		if (progress < 25) return "Connecting to server...";
		if (progress < 35) return "Verifying permissions...";
		if (progress < 50) return "Downloading core files...";
		if (progress < 65) return "Downloading assets...";
		if (progress < 80) return "Downloading dependencies...";
		if (progress < 90) return "Extracting files...";
		if (progress < 95) return "Validating integrity...";
		if (progress < 100) return "Finalizing installation...";
		return "Download complete!";
	};
	// Download simulation: a random 1-4% step every 150ms, looping at 100%.
	const downloadTimer = setInterval(() => {
		s.downloadProgress = s.downloadProgress >= 100 ? 0 : s.downloadProgress + Math.random() * 3 + 1;
	}, 150);

	onDispose(() => clearInterval(downloadTimer));

	return el("div", {
		class: "w-full max-w-xs space-y-2"
	}, el("div", {
		class: "flex items-center justify-between"
	}, el("span", {
		class: "text-sm font-medium"
	}, "Workspace Setup"), el("span", {
		class: "text-muted-foreground text-sm"
	}, () => Math.min(Math.round(s.downloadProgress), 100), "%")), Progress({
		value: () => s.downloadProgress
	}), el("div", {
		class: "text-muted-foreground text-xs"
	}, () => getStatusMessage(s.downloadProgress)));
}
