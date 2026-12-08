// `qrp-shadcdn-mcp install`: adds the MCP server to the project's .mcp.json
// and copies the Agent Skill to .claude/skills/qrp-shadcdn. It writes only
// inside the project unless --global asks for the home directory (the skill
// to ~/.claude/skills; the MCP server is then registered with the `claude mcp
// add --scope user` command it prints, never by editing ~/.claude.json).
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, rmdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { homedir } from "node:os";

const SERVER_NAME = "qrp-shadcdn";
const PACKAGE = "@nemanjan00/qrp-shadcdn-mcp";
const SKILL_NAME = "qrp-shadcdn";

/** Files under `dir`, relative to it. */
const listFiles = (dir, base) => readdir(dir, { withFileTypes: true }).catch(() => []).then((entries) => Promise.all(entries.map((entry) => {
	const shown = base ? `${base}/${entry.name}` : entry.name;
	return entry.isDirectory() ? listFiles(join(dir, entry.name), shown) : [shown];
}))).then((lists) => lists.flat());

/** The .mcp.json server entry. */
const serverEntry = (options) => {
	const extra = []
		.concat(options.registry ? ["--registry", options.registry] : [])
		.concat(options.style ? ["--style", options.style] : []);
	if(options.self) {
		return { command: process.execPath, args: [options.selfBin].concat(extra) };
	}
	return { command: "npx", args: ["-y", PACKAGE].concat(extra) };
};

/** Plans (and, unless dryRun, applies) the MCP entry in <cwd>/.mcp.json. */
const planMcp = (options) => {
	const file = join(options.cwd, ".mcp.json");
	return readFile(file, "utf8").then((body) => {
		try {
			return { exists: true, config: JSON.parse(body) };
		} catch(error) {
			throw new Error(`${file} is not valid JSON (${error.message}); fix it or add the server by hand.`);
		}
	}, () => ({ exists: false, config: {} })).then((read) => {
		const entry = serverEntry(options);
		const servers = Object.assign({}, read.config.mcpServers);
		const previous = servers[SERVER_NAME];
		const same = previous && JSON.stringify(previous) === JSON.stringify(entry);
		const next = Object.assign({}, read.config, { mcpServers: Object.assign(servers, { [SERVER_NAME]: entry }) });
		const action = same ? "unchanged" : (previous ? "update" : (read.exists ? "add" : "create"));
		return {
			file,
			action,
			entry,
			apply: () => (same ? Promise.resolve() : writeFile(file, `${JSON.stringify(next, null, "\t")}\n`))
		};
	});
};

/** Plans (and applies) the skill folder: our files written, stale ones removed. */
const planSkill = (target, files) => listFiles(target).then((existing) => {
	const ours = existsSync(join(target, "SKILL.md"));
	const wanted = Object.keys(files);
	const stale = ours ? existing.filter((path) => !wanted.includes(path)) : [];
	if(existing.length && !ours) {
		throw new Error(`${target} exists and is not a qrp-shadcdn skill; move it or pass another --skills-dir.`);
	}
	return Promise.all(wanted.map((path) => readFile(join(target, path), "utf8").then((body) => body === files[path], () => false)))
		.then((unchanged) => ({
			dir: target,
			write: wanted.filter((path, index) => !unchanged[index]),
			unchanged: wanted.filter((path, index) => unchanged[index]),
			remove: stale,
			apply: () => Promise.all(wanted.filter((path, index) => !unchanged[index]).map((path) => mkdir(dirname(join(target, path)), { recursive: true }).then(() => writeFile(join(target, path), files[path]))))
				.then(() => Promise.all(stale.map((path) => rm(join(target, path), { force: true }))))
				// Folders the stale files leave empty go too (rmdir refuses a non-empty one).
				.then(() => Promise.all(Array.from(new Set(stale.map((path) => dirname(path)).filter((dir) => dir !== "."))).map((dir) => rmdir(join(target, dir)).catch(() => null))))
		}));
});

/**
 * @param {object} options
 * @param {string} options.cwd the project
 * @param {object} options.skill the snapshot's skill ({ version, files })
 * @param {boolean} [options.dryRun]
 * @param {boolean} [options.global] skill to ~/.claude/skills; print the user-scope MCP command
 * @param {string} [options.home] the home directory (tests)
 * @param {boolean} [options.agents] also copy the skill to .agents/skills (Codex and other agents)
 * @param {boolean} [options.noSkill]
 * @param {boolean} [options.noMcp]
 * @param {string} [options.skillsDir] a different skills folder
 * @param {string} [options.registry]
 * @param {string} [options.style]
 * @param {boolean} [options.self] run this copy of the server (node <bin>) instead of npx
 * @param {string} [options.selfBin]
 * @returns {Promise<object>} what was (or would be) done
 */
const install = (options) => {
	const cwd = resolve(options.cwd);
	const home = options.home || homedir();
	const base = options.global ? home : cwd;
	const skillDirs = options.noSkill ? [] : (options.skillsDir ? [resolve(cwd, options.skillsDir)] : [join(base, ".claude", "skills", SKILL_NAME)])
		.concat(options.agents && !options.skillsDir ? [join(base, ".agents", "skills", SKILL_NAME)] : []);
	if(!options.noSkill && !Object.keys(options.skill.files || {}).length) {
		return Promise.reject(new Error("this build carries no skill files (run `npm run snapshot` in a checkout)."));
	}
	// The plugin manifest belongs to the marketplace copy, not to an installed skill.
	const files = Object.fromEntries(Object.entries(options.skill.files || {}).filter(([path]) => !path.startsWith(".claude-plugin/")));
	const entry = serverEntry(Object.assign({}, options, { cwd }));
	const mcpPlan = options.noMcp || options.global ? Promise.resolve(null) : planMcp(Object.assign({}, options, { cwd }));
	return Promise.all([mcpPlan, Promise.all(skillDirs.map((dir) => planSkill(dir, files)))]).then(([mcp, skills]) => {
		const shown = (path) => (path.startsWith(cwd) ? relative(cwd, path) || "." : path);
		const report = {
			dryRun: Boolean(options.dryRun),
			version: options.skill.version,
			mcp: mcp ? { file: shown(mcp.file), action: mcp.action, entry: mcp.entry } : null,
			skills: skills.map((plan) => ({ dir: shown(plan.dir), write: plan.write, unchanged: plan.unchanged.length, remove: plan.remove })),
			userScopeCommand: options.global && !options.noMcp ? `claude mcp add --scope user ${SERVER_NAME} -- ${[entry.command].concat(entry.args).join(" ")}` : null
		};
		if(options.dryRun) {
			return report;
		}
		return Promise.all((mcp ? [mcp.apply()] : []).concat(skills.map((plan) => plan.apply()))).then(() => report);
	});
};

/** Human-readable lines for a report. */
const describe = (report) => {
	const verb = (dry, now) => (report.dryRun ? dry : now);
	const lines = [];
	if(report.mcp) {
		lines.push(report.mcp.action === "unchanged"
			? `${report.mcp.file}: ${SERVER_NAME} already set up`
			: `${report.mcp.file}: ${verb("would", "did")} ${report.mcp.action} "${SERVER_NAME}" (${[report.mcp.entry.command].concat(report.mcp.entry.args).join(" ")})`);
	}
	report.skills.forEach((skill) => {
		lines.push(`${skill.dir}/: ${skill.write.length ? `${verb("would write", "wrote")} ${skill.write.length} file(s)` : "up to date"}${skill.unchanged && skill.write.length ? `, ${skill.unchanged} unchanged` : ""}${skill.remove.length ? `, ${verb("would remove", "removed")} ${skill.remove.join(", ")}` : ""} (skill version ${report.version})`);
	});
	if(report.userScopeCommand) {
		lines.push(`MCP server (user scope): run\n  ${report.userScopeCommand}`);
	}
	if(!report.dryRun && report.mcp && report.mcp.action !== "unchanged") {
		lines.push("Restart Claude Code (or run /mcp) and approve the project server when asked.");
	}
	return lines.join("\n");
};

export default {
	SERVER_NAME,
	PACKAGE,
	serverEntry,
	install,
	describe
};
