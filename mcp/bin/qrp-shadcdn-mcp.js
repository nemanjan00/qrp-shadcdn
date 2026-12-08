#!/usr/bin/env node
// qrp-shadcdn-mcp: the qrp-shadcdn MCP server (stdio), and its installer.
//
//   qrp-shadcdn-mcp [--registry <url|dir>] [--style <style>] [--offline] [--thumbnails <dir|url>]
//   qrp-shadcdn-mcp install [--dry-run] [--cwd <dir>] [--global] [--agents] [--no-skill] [--no-mcp]
//                           [--skills-dir <dir>] [--registry <url|dir>] [--style <style>] [--self]
//
// Serving writes nothing; stdout is the MCP channel, so messages go to stderr.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import data from "../src/data/index.js";
import server from "../src/server/index.js";
import setup from "../src/setup/index.js";

const HELP = `qrp-shadcdn-mcp: the qrp-shadcdn MCP server and Agent Skill.

Serve (stdio, what an MCP client runs):
  npx -y @nemanjan00/qrp-shadcdn-mcp [options]
    --registry <url|dir>   registry root holding {style}/{name}.json
                           (default: the bundled snapshot, then https://qrp-shadcdn.onrender.com/r)
    --style <style>        default style for sources and install commands (default new-york)
    --offline              never fetch; answer from the snapshot only
    --thumbnails <dir|url> screenshots: a folder of <name>.png or a URL with {name}

Install into this project:
  npx @nemanjan00/qrp-shadcdn-mcp install [options]
    writes .mcp.json (server "qrp-shadcdn") and .claude/skills/qrp-shadcdn/
    --dry-run              print what would change, write nothing
    --cwd <dir>            the project (default: the current folder)
    --global               skill to ~/.claude/skills; print the user-scope "claude mcp add" command
    --agents               also copy the skill to .agents/skills/ (Codex and other agents)
    --no-skill | --no-mcp  skip one half
    --skills-dir <dir>     put the skill elsewhere
    --registry, --style    passed on to the server entry
    --self                 point the entry at this copy (node <path>) instead of npx

Other:
  --help, --version`;

const BOOLEAN = ["dry-run", "global", "agents", "no-skill", "no-mcp", "offline", "self", "help", "version"];

/** argv → { command, flags }. */
const parse = (argv) => argv.reduce((acc, arg, index) => {
	if(acc.skip === index) {
		return acc;
	}
	if(arg.startsWith("--")) {
		const [name, inline] = arg.slice(2).split("=");
		if(BOOLEAN.includes(name)) {
			return Object.assign(acc, { flags: Object.assign(acc.flags, { [name]: true }) });
		}
		const value = inline !== undefined ? inline : argv[index + 1];
		if(value === undefined) {
			throw new Error(`--${name} needs a value`);
		}
		return Object.assign(acc, { flags: Object.assign(acc.flags, { [name]: value }), skip: inline !== undefined ? acc.skip : index + 1 });
	}
	if(!acc.command) {
		return Object.assign(acc, { command: arg });
	}
	throw new Error(`unexpected argument "${arg}"`);
}, { command: null, flags: {}, skip: -1 });

const run = () => {
	const parsed = parse(process.argv.slice(2));
	const flags = parsed.flags;
	if(flags.help) {
		console.log(HELP);
		return Promise.resolve();
	}
	if(flags.version) {
		return readFile(join(data.PACKAGE_ROOT, "package.json"), "utf8").then((body) => console.log(JSON.parse(body).version));
	}
	if(parsed.command === "install") {
		return data.load().then((snapshot) => setup.install({
			cwd: flags.cwd || process.cwd(),
			skill: snapshot.skill,
			dryRun: flags["dry-run"],
			global: flags.global,
			agents: flags.agents,
			noSkill: flags["no-skill"],
			noMcp: flags["no-mcp"],
			skillsDir: flags["skills-dir"],
			registry: flags.registry,
			style: flags.style,
			self: flags.self,
			selfBin: fileURLToPath(import.meta.url)
		})).then((report) => console.log(setup.describe(report)));
	}
	if(parsed.command && parsed.command !== "serve") {
		throw new Error(`unknown command "${parsed.command}" (serve, install; --help)`);
	}
	return server.start({
		registry: flags.registry,
		style: flags.style,
		offline: flags.offline,
		thumbnails: flags.thumbnails,
		cwd: process.cwd()
	}).then((built) => {
		console.error(`qrp-shadcdn MCP ${built.data.package.name}@${built.data.package.version} snapshot (${built.data.items.length} items), stdio`);
	});
};

Promise.resolve().then(run).catch((error) => {
	console.error(`qrp-shadcdn-mcp: ${error.message}`);
	process.exitCode = 1;
});
