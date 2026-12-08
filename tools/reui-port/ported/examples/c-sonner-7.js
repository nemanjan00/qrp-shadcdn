// Ported from ReUI's c-sonner-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const handleDeploy = () => {
		toast.promise(new Promise(resolve => setTimeout(() => resolve({
			name: "production"
		}), 2000)), {
			loading: "Deploying to production...",
			success: data => `Deployed to ${data.name} successfully`,
			error: "Deployment failed. Please try again."
		});
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: handleDeploy,
		variant: "outline",
		class: "w-fit"
	}, "Deploy"));
}
