// Install commands for registry items, in each form qrp-shadcdn supports:
// the shadcn CLI over the @qrp registry, the package's own fallback
// installer, a direct item URL, and (for components) importing from npm.

const HOMEPAGE = "https://qrp-shadcdn.onrender.com/";
const NAMESPACE = "@qrp";
const RUNNERS = {
	npm: { dlx: "npx", install: "npm install" },
	pnpm: { dlx: "pnpm dlx", install: "pnpm add" },
	yarn: { dlx: "yarn dlx", install: "yarn add" },
	bun: { dlx: "bunx --bun", install: "bun add" }
};

const runnerOf = (packageManager) => RUNNERS[packageManager] || RUNNERS.npm;

/** components.json for a Vite + Tailwind v4 JavaScript app (docs/registry.md). */
const componentsJson = (style, homepage) => ({
	"$schema": "https://ui.shadcn.com/schema.json",
	style: style || "new-york",
	rsc: false,
	tsx: false,
	tailwind: { config: "", css: "src/style.css", baseColor: "neutral", cssVariables: true, prefix: "" },
	aliases: { components: "@/components", utils: "@/lib/utils", ui: "@/components/ui", lib: "@/lib", hooks: "@/hooks" },
	registries: { [NAMESPACE]: `${(homepage || HOMEPAGE).replace(/\/?$/, "/")}r/{style}/{name}.json` }
});

const jsconfigJson = () => ({ compilerOptions: { baseUrl: ".", paths: { "@/*": ["./src/*"] } } });

/**
 * Commands for one or more registry items.
 * @param {string[]} names
 * @param {object} [options]
 * @param {string} [options.style] the components.json style; shadcn reads it from there
 * @param {string} [options.packageManager] npm | pnpm | yarn | bun
 * @param {string} [options.homepage]
 */
const forItems = (names, options) => {
	const own = options || {};
	const runner = runnerOf(own.packageManager);
	const style = own.style || "new-york";
	const homepage = (own.homepage || HOMEPAGE).replace(/\/?$/, "/");
	const list = names.map((name) => `${NAMESPACE}/${name}`).join(" ");
	const bare = names.join(" ");
	return {
		shadcn: `${runner.dlx} shadcn@latest add ${list} --yes`,
		fallback: `${runner.dlx} @nemanjan00/qrp-shadcdn add ${bare}${style === "new-york" ? "" : ` --style ${style}`}`,
		urls: names.map((name) => `${homepage}r/${style}/${name}.json`),
		style,
		note: "The shadcn CLI takes the style from components.json (`style`) and needs the `@qrp` entry in `registries` plus a jsconfig.json with \"@/*\" paths; get_project_context checks both. The fallback installer needs neither."
	};
};

/** The npm form for a component: packages to add and the import line. */
const forImport = (component, data, options) => {
	const runner = runnerOf((options || {}).packageManager);
	const item = data.items.find((entry) => entry.name === component.name) || {};
	const reui = component.entry.endsWith("/reui");
	// Anything imported from /reui needs every optional peer of that entry (docs/registry.md, "Limits").
	const peers = reui ? data.optionalPeers.filter((name) => name !== "shiki") : (item.dependencies || []).filter((name) => data.optionalPeers.includes(name));
	const names = component.exports.filter((entry) => /^[A-Z]/.test(entry.name) || /^use|Variants$/.test(entry.name)).map((entry) => entry.name).slice(0, 12);
	return {
		install: `${runner.install} @nemanjan00/qrp @nemanjan00/qrp-shadcdn${peers.length ? ` ${peers.join(" ")}` : ""}`,
		import: `import { ${names.join(", ")} } from "${component.entry}";`
	};
};

export default {
	HOMEPAGE,
	NAMESPACE,
	componentsJson,
	jsconfigJson,
	forItems,
	forImport
};
