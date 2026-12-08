#!/usr/bin/env node
// npx @nemanjan00/qrp-shadcdn create <template> [dir]   a new Vite app from a page template
// npx @nemanjan00/qrp-shadcdn templates                 the templates `create` can start from
// npx @nemanjan00/qrp-shadcdn add <name…>   install registry items (examples, ejected components, blocks)
// npx @nemanjan00/qrp-shadcdn list [word]   items in the registry, filtered
//
// The fallback for `npx shadcn add @qrp/<name>` (docs/registry.md): same
// registry, no React-project requirements.
//
// Flags: --style <new-york|radix-nova|base-nova|…>  --registry <url with {style} and {name}>
//        --css <stylesheet>  --cwd <dir>  --overwrite  --no-install
//        --templates <zip URL or path with {name}>  (create; default: beside the registry)
import { resolve } from "node:path";
import registry from "../cli/registry/index.js";
import create from "../cli/create/index.js";

const USAGE = `usage: qrp-shadcdn create <template> [dir] [--overwrite] [--templates url]
       qrp-shadcdn templates
       qrp-shadcdn add <name…> [--style s] [--registry url] [--css file] [--cwd dir] [--overwrite] [--no-install]
       qrp-shadcdn list [word] [--style s] [--registry url]`;
const VALUE_FLAGS = ["style", "registry", "css", "cwd", "templates"];
const TEMPLATE_PREFIX = "template-";

/** Template items in the registry index. */
const templateItems = (options) => registry.list(null, options)
	.then((items) => items.filter((item) => item.meta && item.meta.kind === "template"));

/** argv → { command, names, flags }. */
const parse = (argv) => argv.reduce((parsed, arg, index) => {
	if(parsed.skip === index) {
		return parsed;
	}
	if(arg.startsWith("--")) {
		const name = arg.slice(2);
		if(VALUE_FLAGS.includes(name)) {
			return Object.assign(parsed, { flags: Object.assign(parsed.flags, { [name]: argv[index + 1] }), skip: index + 1 });
		}
		const flag = name.startsWith("no-") ? { [name.slice(3)]: false } : { [name]: true };
		return Object.assign(parsed, { flags: Object.assign(parsed.flags, flag) });
	}
	if(!parsed.command) {
		return Object.assign(parsed, { command: arg });
	}
	return Object.assign(parsed, { names: parsed.names.concat([arg]) });
}, { command: null, names: [], flags: {}, skip: -1 });

const commands = {
	create: (names, options, flags) => {
		if(!names.length) {
			throw new Error(`${USAGE}\n\nrun \`qrp-shadcdn templates\` for the template names`);
		}
		return create.create(names[0], Object.assign({}, flags, { cwd: options.cwd, dir: names[1], registry: options.registry }))
			.then((result) => {
				const cd = result.dir === "." ? "" : `  cd ${result.dir}\n`;
				console.log(`created ${result.name} in ${result.dir} (${result.files.length} files)\n\nnext:\n${cd}  npm install\n  npm run dev`);
			});
	},

	templates: (_names, options) => templateItems(options).then((items) => {
		items.forEach((item) => console.log(`${item.name.slice(TEMPLATE_PREFIX.length).padEnd(20)} ${item.description || item.title || ""}`));
		console.log("\nqrp-shadcdn create <template> [dir]");
	}),

	add: (names, options) => {
		if(!names.length) {
			throw new Error(USAGE);
		}
		return registry.add(names, options).then((result) => {
			console.log(`${result.items.length} items (${options.style}): ${result.items.join(", ")}`);
			result.files.forEach((file) => console.log(`  ${file.written ? "wrote  " : "kept   "} ${file.path}`));
			result.css.filter((entry) => entry.added).forEach((entry) => console.log(`  css     ${entry.line}`));
			if(!options.css && result.css.length) {
				console.log(`  no stylesheet found (--css): add these lines to it:\n${result.css.map((entry) => `    ${entry.line}`).join("\n")}`);
			}
			if(result.packages.length) {
				console.log(`  ${options.install ? "installed" : "install these"}: ${result.packages.join(" ")}`);
			}
		});
	},

	list: (names, options) => registry.list(names[0], options).then((items) => {
		items.forEach((item) => console.log(`${item.name.padEnd(36)} ${item.type.replace("registry:", "").padEnd(6)} ${item.title || ""}`));
		console.log(`${items.length} items`);
	})
};

const parsed = parse(process.argv.slice(2));

Promise.resolve()
	.then(() => {
		const command = commands[parsed.command];
		if(!command) {
			throw new Error(USAGE);
		}
		return registry.configOf(Object.assign({}, parsed.flags, { cwd: resolve(parsed.flags.cwd || ".") }))
			.then((options) => command(parsed.names, options, parsed.flags));
	})
	.catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
