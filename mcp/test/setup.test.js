import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import helpers from "./helpers/index.js";
import setup from "../src/setup/index.js";

const skill = () => helpers.context().then((built) => built.data.skill);

test("dry run plans .mcp.json and the skill, writes nothing", () => Promise.all([helpers.tempDir(), helpers.tempDir("qrp-shadcdn-home-"), skill()]).then(([project, home, files]) => setup.install({ cwd: project.dir, home: home.dir, skill: files, dryRun: true })
	.then((report) => {
		assert.equal(report.dryRun, true);
		assert.equal(report.mcp.action, "create");
		assert.deepEqual(report.mcp.entry, { command: "npx", args: ["-y", "@nemanjan00/qrp-shadcdn-mcp"] });
		assert.equal(report.skills[0].dir, join(".claude", "skills", "qrp-shadcdn"));
		assert.ok(report.skills[0].write.includes("SKILL.md"));
		return Promise.all([readdir(project.dir), readdir(home.dir)]);
	})
	.then(([inProject, inHome]) => {
		assert.deepEqual(inProject, []);
		assert.deepEqual(inHome, []);
		assert.match(setup.describe({ dryRun: true, version: "x", mcp: { file: ".mcp.json", action: "create", entry: { command: "npx", args: [] } }, skills: [] }), /would create/);
	})
	.finally(() => Promise.all([project.cleanup(), home.cleanup()]))));

test("install merges into an existing .mcp.json, copies the skill, never touches home; again is a no-op", () => Promise.all([helpers.tempDir(), helpers.tempDir("qrp-shadcdn-home-"), skill()]).then(([project, home, files]) => writeFile(join(project.dir, ".mcp.json"), JSON.stringify({ mcpServers: { other: { command: "other" } }, extra: true }))
	.then(() => setup.install({ cwd: project.dir, home: home.dir, skill: files, registry: "http://127.0.0.1:9/r", style: "base-nova" }))
	.then((report) => {
		assert.equal(report.mcp.action, "add");
		return readFile(join(project.dir, ".mcp.json"), "utf8");
	})
	.then((body) => {
		const config = JSON.parse(body);
		assert.equal(config.extra, true);
		assert.deepEqual(config.mcpServers.other, { command: "other" });
		assert.deepEqual(config.mcpServers["qrp-shadcdn"].args, ["-y", "@nemanjan00/qrp-shadcdn-mcp", "--registry", "http://127.0.0.1:9/r", "--style", "base-nova"]);
		assert.ok(existsSync(join(project.dir, ".claude/skills/qrp-shadcdn/references/qrp.md")));
		assert.equal(existsSync(join(project.dir, ".claude/skills/qrp-shadcdn/.claude-plugin")), false);
		return readdir(home.dir);
	})
	.then((inHome) => {
		assert.deepEqual(inHome, []);
		return setup.install({ cwd: project.dir, home: home.dir, skill: files, registry: "http://127.0.0.1:9/r", style: "base-nova" });
	})
	.then((again) => {
		assert.equal(again.mcp.action, "unchanged");
		assert.deepEqual(again.skills[0].write, []);
	})
	.finally(() => Promise.all([project.cleanup(), home.cleanup()]))));

test("stale skill files are removed; a foreign folder is refused", () => Promise.all([helpers.tempDir(), skill()]).then(([project, files]) => {
	const dir = join(project.dir, ".claude/skills/qrp-shadcdn");
	return mkdir(join(dir, "rules"), { recursive: true })
		.then(() => Promise.all([writeFile(join(dir, "SKILL.md"), "old"), writeFile(join(dir, "rules/old.md"), "old")]))
		.then(() => setup.install({ cwd: project.dir, skill: files, noMcp: true }))
		.then((report) => {
			assert.equal(report.mcp, null);
			assert.deepEqual(report.skills[0].remove, ["rules/old.md"]);
			assert.equal(existsSync(join(dir, "rules")), false);
			return mkdir(join(project.dir, "foreign"), { recursive: true }).then(() => writeFile(join(project.dir, "foreign/notes.txt"), "mine"));
		})
		.then(() => assert.rejects(setup.install({ cwd: project.dir, skill: files, noMcp: true, skillsDir: "foreign" }), /not a qrp-shadcdn skill/))
		.finally(project.cleanup);
}));

test("--global writes the skill to the home folder and prints the user-scope command", () => Promise.all([helpers.tempDir(), helpers.tempDir("qrp-shadcdn-home-"), skill()]).then(([project, home, files]) => setup.install({ cwd: project.dir, home: home.dir, skill: files, global: true, agents: true })
	.then((report) => {
		assert.equal(report.mcp, null);
		assert.equal(report.userScopeCommand, "claude mcp add --scope user qrp-shadcdn -- npx -y @nemanjan00/qrp-shadcdn-mcp");
		assert.ok(existsSync(join(home.dir, ".claude/skills/qrp-shadcdn/SKILL.md")));
		assert.ok(existsSync(join(home.dir, ".agents/skills/qrp-shadcdn/SKILL.md")));
		return readdir(project.dir);
	})
	.then((inProject) => assert.deepEqual(inProject, []))
	.finally(() => Promise.all([project.cleanup(), home.cleanup()]))));

test("an invalid .mcp.json is left alone", () => Promise.all([helpers.tempDir(), skill()]).then(([project, files]) => writeFile(join(project.dir, ".mcp.json"), "{ nope")
	.then(() => assert.rejects(setup.install({ cwd: project.dir, skill: files }), /not valid JSON/))
	.then(() => readFile(join(project.dir, ".mcp.json"), "utf8"))
	.then((body) => assert.equal(body, "{ nope"))
	.finally(project.cleanup)));
