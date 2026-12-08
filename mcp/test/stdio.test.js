// The server as a client sees it: spawned over stdio, every tool listed,
// a few called end to end.
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const BIN = join(dirname(fileURLToPath(import.meta.url)), "..", "bin", "qrp-shadcdn-mcp.js");
const TOOLS = ["search", "list_components", "list_example_categories", "get_component", "get_examples", "get_example", "get_block", "list_block_groups", "list_block_categories", "get_thumbnail", "get_install_command", "get_project_context", "validate_usage", "get_audit_checklist", "get_agent_skill", "compose_page"];

const connect = () => {
	const client = new Client({ name: "test", version: "0.0.0" });
	return client.connect(new StdioClientTransport({ command: process.execPath, args: [BIN, "--offline"], stderr: "ignore" })).then(() => client);
};

const body = (result) => JSON.parse(result.content.find((part) => part.type === "text").text);

test("stdio: tools, prompts and calls", () => connect().then((client) => client.listTools()
	.then((listed) => {
		assert.deepEqual(listed.tools.map((tool) => tool.name).sort(), TOOLS.slice().sort());
		assert.ok(listed.tools.every((tool) => tool.annotations.readOnlyHint === true));
		return client.listPrompts();
	})
	.then((prompts) => {
		assert.deepEqual(prompts.prompts.map((prompt) => prompt.name).sort(), ["add", "build", "fix", "improve"]);
		assert.match(client.getInstructions(), /qrp-shadcdn/);
		return Promise.all([
			client.callTool({ name: "search", arguments: { query: "date range picker", limit: 2 } }),
			client.callTool({ name: "get_component", arguments: { names: "switch" } }),
			client.callTool({ name: "validate_usage", arguments: { code: "import { Switch } from \"@nemanjan00/qrp-shadcdn\";\nSwitch({ onChange: f });" } }),
			client.callTool({ name: "get_example", arguments: { name: "nope-1" } }),
			client.callTool({ name: "get_install_command", arguments: { items: ["button"], style: "fancy" } }),
			client.getPrompt({ name: "fix", arguments: { target: "src/main.js" } })
		]);
	})
	.then(([search, component, validation, missing, badStyle, prompt]) => {
		assert.equal(body(search).results.length, 2);
		assert.equal(body(component).components[0].exports[0].name, "Switch");
		assert.equal(body(validation).ok, false);
		assert.equal(body(missing).found, false);
		assert.equal(badStyle.isError, true);
		assert.match(prompt.messages[0].content.text, /src\/main\.js/);
	})
	.finally(() => client.close())));
