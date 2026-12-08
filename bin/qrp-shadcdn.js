#!/usr/bin/env node
// npx @nemanjan00/qrp-shadcdn add <name…>   install registry items (examples, ejected components, blocks)
// npx @nemanjan00/qrp-shadcdn list [word]   items in the registry, filtered
//
// The fallback for `npx shadcn add @qrp/<name>` (docs/registry.md): same
// registry, no React-project requirements.
//
// Flags: --style <new-york|radix-nova|base-nova|…>  --registry <url with {style} and {name}>
//        --css <stylesheet>  --cwd <dir>  --overwrite  --no-install
import { resolve } from "node:path";
import registry from "../cli/registry/index.js";

const USAGE = `usage: qrp-shadcdn add <name…> [--style s] [--registry url] [--css file] [--cwd dir] [--overwrite] [--no-install]
       qrp-shadcdn list [word] [--style s] [--registry url]`;
const VALUE_FLAGS = ["style", "registry", "css", "cwd"];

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
			.then((options) => command(parsed.names, options));
	})
	.catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
