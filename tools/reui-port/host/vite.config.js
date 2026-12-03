import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

// The host imports qrp-shadcdn from source, so a port is tested the moment it is written.
export default defineConfig({
	plugins: [tailwindcss()],
	resolve: {
		alias: [
			{ find: /^@nemanjan00\/qrp-shadcdn\/reui$/, replacement: fileURLToPath(new URL("../../../reui/index.js", import.meta.url)) },
			{ find: /^@nemanjan00\/qrp-shadcdn$/, replacement: fileURLToPath(new URL("../../../index.js", import.meta.url)) }
		],
		dedupe: ["@nemanjan00/qrp"]
	},
	server: {
		fs: { allow: [fileURLToPath(new URL("../../..", import.meta.url))] }
	}
});
