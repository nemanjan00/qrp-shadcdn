// get_agent_skill: the Agent Skill (skills/qrp-shadcdn in the repository,
// carried in the snapshot) for agents with no local copy, and its version
// for agents checking whether theirs is stale.

const INSTALL = {
	recommended: "npx @nemanjan00/qrp-shadcdn-mcp install",
	dryRun: "npx @nemanjan00/qrp-shadcdn-mcp install --dry-run",
	global: "npx @nemanjan00/qrp-shadcdn-mcp install --global",
	claudePlugin: ["/plugin marketplace add nemanjan00/qrp-shadcdn", "/plugin install qrp-shadcdn@qrp-shadcdn"],
	gemini: "gemini extensions install https://github.com/nemanjan00/qrp-shadcdn"
};

/** Topic name → file, from the skill's files. */
const topicsOf = (files) => {
	const core = files["SKILL.md"] || "";
	const readWhen = Object.fromEntries(Array.from(core.matchAll(/^\|\s*`([\w-]+)`\s*\|\s*\[[^\]]*\]\(\.\/([^)]+)\)\s*\|\s*([^|]+?)\s*\|$/gm)).map((match) => [match[1], { file: match[2], readWhen: match[3] }]));
	return Object.keys(files)
		.filter((path) => path.endsWith(".md") && path !== "SKILL.md" && path !== "SECURITY.md")
		.map((path) => {
			const topic = path.replace(/^references\//, "").replace(/\.md$/, "");
			return { topic, file: path, readWhen: (readWhen[topic] || {}).readWhen || null };
		})
		.sort((a, b) => a.topic.localeCompare(b.topic));
};

/**
 * @param {object} skill the snapshot's `skill` ({ version, files })
 * @param {string} [topic]
 */
const get = (skill, topic) => {
	const files = skill.files || {};
	const topics = topicsOf(files);
	if(topic) {
		const wanted = String(topic).toLowerCase().replace(/\.md$/, "").replace(/^references\//, "");
		const found = topics.find((entry) => entry.topic === wanted);
		if(!found) {
			return { found: false, topic, version: skill.version, topics: topics.map((entry) => entry.topic) };
		}
		return { found: true, version: skill.version, topic: found.topic, file: found.file, content: files[found.file] };
	}
	return {
		found: Boolean(files["SKILL.md"]),
		version: skill.version,
		core: files["SKILL.md"] || null,
		topics,
		files: Object.keys(files),
		install: INSTALL
	};
};

export default {
	INSTALL,
	topicsOf,
	get
};
