// Install commands for registry items, in each form qrp-shadcdn supports:
// the shadcn CLI over the @qrp registry, the package's own fallback
// installer, a direct item URL, and (for components) importing from npm.

const HOMEPAGE = "https://qrp-shadcdn.onrender.com/";
const PACKAGE = "@nemanjan00/qrp-shadcdn";
const QRP = "@nemanjan00/qrp";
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

/**
 * The optional peers a registry item needs: its own npm dependencies and
 * those of the registry items it depends on (code-block → code-block-highlight
 * → shiki), the same graph the component's own entry reaches.
 * @returns {string[]}
 */
const optionalPeersOf = (name, data) => {
	const items = new Map(data.items.map((entry) => [entry.name, entry]));
	const walk = (pending, seen) => {
		if(!pending.length) {
			return seen;
		}
		const next = pending.filter((one) => !seen.includes(one) && items.has(one));
		const deps = next.flatMap((one) => (items.get(one).registryDependencies || []).map((dep) => dep.replace(/^@qrp\//, "")));
		return walk(deps, seen.concat(next));
	};
	const reached = walk([name], []).flatMap((one) => items.get(one).dependencies || []);
	return Array.from(new Set(reached)).filter((dep) => data.optionalPeers.includes(dep)).sort();
};

/** "name@range", or the bare name when the snapshot has no range for it. */
const pinned = (name, range) => (range ? `${name}@${range}` : name);

/**
 * qrp and qrp-shadcdn as installs ask for them: the release the snapshot
 * describes (`^<version>`) and the qrp range it supports, so a package
 * manager never picks an older release than the APIs the answers describe.
 * @returns {string[]}
 */
const corePackages = (data) => {
	const pkg = (data && data.package) || {};
	const qrp = (data && data.qrp) || {};
	return [pinned(QRP, qrp.range), pinned(PACKAGE, pkg.version ? `^${pkg.version}` : null)];
};

/** The npm form for a component: packages to add and the import line. */
const forImport = (component, data, options) => {
	const runner = runnerOf((options || {}).packageManager);
	// Imported from its own entry (`/reui/rating`), a ReUI primitive needs only
	// the optional peers it uses, not the aggregate `/reui`'s (docs/registry.md, "Limits").
	const peers = optionalPeersOf(component.name, data);
	const names = component.exports.filter((entry) => /^[A-Z]/.test(entry.name) || /^use|Variants$/.test(entry.name)).map((entry) => entry.name).slice(0, 12);
	return {
		install: `${runner.install} ${corePackages(data).concat(peers).join(" ")}`,
		import: `import { ${names.join(", ")} } from "${component.entry}";`
	};
};

export default {
	HOMEPAGE,
	NAMESPACE,
	componentsJson,
	jsconfigJson,
	forItems,
	forImport,
	corePackages
};
