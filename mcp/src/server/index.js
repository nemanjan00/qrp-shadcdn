// The MCP server: qrp-shadcdn's registry, component APIs and checks as MCP
// tools over stdio, shaped after ReUI's MCP (mcp.reui.io) but local, with no
// account, quota or premium tier. The handlers live in src/tools.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import dataSource from "../data/index.js";
import catalogModule from "../catalog/index.js";
import registryModule from "../registry/index.js";
import thumbnailsModule from "../thumbnails/index.js";
import toolsModule from "../tools/index.js";

const PKG = JSON.parse(readFileSync(join(dataSource.PACKAGE_ROOT, "package.json"), "utf8"));
const KINDS = ["component", "example", "block", "template"];
const GROUPS = ["ai-agents", "application", "chart", "data-grid", "ecommerce", "marketing", "solutions", "other"];
const INSTRUCTIONS = [
	"qrp-shadcdn: shadcn/ui and ReUI components on qrp (no React). Components are functions: Component(props?, ...children) returning DOM nodes.",
	"Golden path: search (or compose_page for a whole page) -> get_component for every component you will use, in one call -> get_examples/get_example for working code -> write code -> validate_usage -> get_audit_checklist.",
	"Install with `npx shadcn@latest add @qrp/<name> --yes` (needs components.json + jsconfig; get_project_context checks them) or `npx @nemanjan00/qrp-shadcdn add <name>`; components can also be imported straight from npm.",
	"Never write a prop, export or @qrp/ name you did not read in a tool result. Values: plain, [state, \"key\"] or a thunk + onValueChange/onCheckedChange/onOpenChange; never onChange on a component.",
	"get_agent_skill returns the full rules (qrp idioms, conventions, looks, Tailwind setup) when no local skill is installed."
].join("\n");

const json = (value) => ({ content: [{ type: "text", text: JSON.stringify(value) }] });
const fail = (error) => ({ isError: true, content: [{ type: "text", text: JSON.stringify({ error: error.message }) }] });

/** Wraps a handler: JSON text out, errors as tool errors. */
const wrap = (handler) => (input) => Promise.resolve().then(() => handler(input || {})).then(json, fail);

const names = z.union([z.string(), z.array(z.string()).max(20)]);
const style = z.string().optional().describe("A registry style: new-york, new-york-v4, radix-<look> or base-<look> (vega, nova, maia, lyra, mira, luma, sera, rhea). Defaults to the server's style.");

/** Tool name → config. */
const TOOLS = {
	search: {
		title: "Search qrp-shadcdn",
		description: "Ranked search over components, ReUI c-* examples, blocks and templates. Pass hints you can infer: type, component, category (block category, example family or library), group (block group). Results carry install commands, score (relative to the top), termCoverage, whyMatch, missedTerms; componentDigests give each used component's one-line API.",
		inputSchema: {
			query: z.string().describe("What the user wants, in words."),
			type: z.enum(KINDS).optional(),
			component: z.string().optional().describe("Only items that are or use this component, e.g. data-grid, dialog."),
			category: z.string().optional(),
			group: z.enum(GROUPS).optional(),
			limit: z.number().int().min(1).max(50).optional(),
			style
		}
	},
	list_components: {
		title: "List components",
		description: "Every component (stock shadcn ports and ReUI primitives) with its entry point, main exports and example count, plus the package's icon exports.",
		inputSchema: { library: z.enum(["shadcn", "reui"]).optional() }
	},
	list_example_categories: {
		title: "List example categories",
		description: "The families of ReUI's c-* examples (accordion, data-grid, filters…) with counts and the component each belongs to.",
		inputSchema: {}
	},
	get_component: {
		title: "Get component APIs",
		description: "API of one or more components (up to 20 in one call): .d.ts declarations with JSDoc, documented props per export, description, docs link, npm import line and eject command. Accepts registry names (button, data-grid, reui-badge), titles or export names (DataGridTable).",
		inputSchema: {
			names: names.describe("Component names, or one name."),
			exports: z.array(z.string()).optional().describe("Only these exports (after a trimmed answer)."),
			packageManager: z.enum(["npm", "pnpm", "yarn", "bun"]).optional(),
			style
		}
	},
	get_examples: {
		title: "Get a component's examples",
		description: "The c-* examples of a component: its own family first, then examples that use it. Rows carry ReUI's label, bestFor and the install command.",
		inputSchema: { component: z.string(), limit: z.number().int().min(1).max(60).optional(), style }
	},
	get_example: {
		title: "Get an example's source",
		description: "One c-* example: source files, npm dependencies, registry dependencies, components used and install command, in the requested style.",
		inputSchema: { name: z.string(), style }
	},
	get_block: {
		title: "Get a block or template",
		description: "One block (or template-<name>): source files, dependencies, group and category, sibling blocks, install command and, for a template, the zip download.",
		inputSchema: { name: z.string(), includeSource: z.boolean().optional(), style }
	},
	list_block_groups: {
		title: "List block groups",
		description: "Block groups (application, marketing, ecommerce, data-grid, chart, ai-agents, solutions) with their categories and counts, and the templates.",
		inputSchema: {}
	},
	list_block_categories: {
		title: "List block categories",
		description: "Block categories (optionally in one group) with their blocks.",
		inputSchema: { group: z.enum(GROUPS).optional() }
	},
	get_thumbnail: {
		title: "Get thumbnails",
		description: "Screenshots of up to 4 examples, blocks or templates as images, for comparing close candidates. Available when the server has screenshots (--thumbnails, mcp/thumbnails or a qrp-shadcdn checkout).",
		inputSchema: { names: names.describe("Up to 4 item names.") }
	},
	get_install_command: {
		title: "Get install commands",
		description: "Validated install commands for registry items: the shadcn CLI form, the fallback installer, direct URLs and, for components, the npm import form; plus the components.json and jsconfig the shadcn CLI needs.",
		inputSchema: {
			items: names.describe("Item names (with or without @qrp/)."),
			packageManager: z.enum(["npm", "pnpm", "yarn", "bun"]).optional(),
			style
		}
	},
	get_project_context: {
		title: "Get project context",
		description: "Reads the app at cwd (default: the server's working folder): qrp and qrp-shadcdn versions declared and installed, installed copies of qrp's core, components.json (style, @qrp registry), jsconfig paths, the Tailwind stylesheet (theme, tw-animate-css, look CSS, @source) and the look in use, with an issue list and fixes.",
		inputSchema: { cwd: z.string().optional() }
	},
	validate_usage: {
		title: "Validate usage",
		description: "Static checks of qrp-shadcdn code against the .d.ts: unknown entry points and exports, undocumented props (onChange where a component takes onValueChange), asChild, React habits (JSX, hooks, className), bare state reads where a binding was meant, ...arr.map() children, CDN or dist imports (a second qrp core). Pass code, files (relative to cwd) and/or planned components; with cwd (or files) it also checks the stylesheet's @source, the look CSS and installed qrp copies.",
		inputSchema: {
			code: z.string().optional(),
			filename: z.string().optional(),
			files: z.array(z.string()).optional(),
			cwd: z.string().optional(),
			checkProject: z.boolean().optional().describe("Run the project checks on the server's folder even without files."),
			components: z.array(z.object({ name: z.string(), props: z.array(z.string()).optional(), entry: z.string().optional() })).optional().describe("Planned usage: component export names and the props you mean to pass.")
		}
	},
	get_audit_checklist: {
		title: "Get the audit checklist",
		description: "The done gate: qrp correctness, API, setup, design, accessibility and security items (each naming the validate_usage code that checks it, if any) and the 5-line hand-back.",
		inputSchema: {}
	},
	get_agent_skill: {
		title: "Get the Agent Skill",
		description: "The qrp-shadcdn Agent Skill: with no topic, the core rules, the topic index, the version and the install commands; with a topic (qrp, components, reui, compose, workflow, adapting, styles, tailwind, registry, color, motion, layout, icons, quality, anti-patterns, tools), that file.",
		inputSchema: { topic: z.string().optional() }
	},
	compose_page: {
		title: "Compose a page",
		description: "Plan a page from an intent (\"analytics dashboard\", \"pricing page\"): ordered sections, each with the best block (or c-* example with prefer: examples) and alternates, unavailable sections, and the matching template. Pass items (in page order) to get the install command and the src/main.js that mounts them; without items, the top picks are assembled.",
		inputSchema: {
			intent: z.string().optional(),
			sections: z.number().int().min(1).max(10).optional(),
			prefer: z.enum(["blocks", "examples"]).optional(),
			items: z.array(z.string()).optional(),
			style
		}
	}
};

const PROMPTS = {
	build: {
		title: "Build with qrp-shadcdn",
		description: "Compose a page, section or feature: plan, find, read the API, adapt, check.",
		arg: "what",
		text: (what) => `Build this with qrp-shadcdn: ${what}\n\nFollow the qrp-shadcdn loop: write the 7-line plan (get_agent_skill topic "compose" if you have no local skill), call compose_page for a whole page or search for a part, get_component for every component in one call, read one example with get_example, write qrp code (no React), then validate_usage on the files you wrote and get_audit_checklist. End with the 5-line hand-back.`
	},
	add: {
		title: "Add an item",
		description: "Find, install and wire in one component, example, block or template.",
		arg: "item",
		text: (item) => `Add this to the project with qrp-shadcdn: ${item}\n\nsearch (or get_install_command when the name is known), check the project with get_project_context, install with the command it gives (--yes), read the installed file and the APIs it uses (get_component), wire it into the app with real data, then validate_usage.`
	},
	fix: {
		title: "Fix qrp-shadcdn usage",
		description: "Fix undocumented props, React habits, snapshots, setup and missing states.",
		arg: "target",
		text: (target) => `Fix qrp-shadcdn usage in: ${target || "the files changed most recently"}\n\nRun validate_usage on the files (with cwd for the project checks) and get_project_context, fix every error and warning (read get_component before changing a prop), add missing empty/loading/error states, then run validate_usage again and report what is left.`
	},
	improve: {
		title: "Improve qrp-shadcdn UI",
		description: "Refine existing UI: hierarchy, density, states, responsiveness, motion.",
		arg: "target",
		text: (target) => `Improve the qrp-shadcdn UI in: ${target || "the current page"}\n\nRead get_agent_skill topics layout, compose and quality. Keep the components and the look; fix hierarchy, spacing on the ladder, container family, empty/loading/error states, 390px layout and motion. Then validate_usage and get_audit_checklist.`
	}
};

/**
 * Builds the server and its context.
 * @param {object} [options]
 * @param {string} [options.registry] base URL or folder of {style}/{name}.json
 * @param {string} [options.style] default style
 * @param {boolean} [options.offline]
 * @param {string} [options.thumbnails]
 * @param {string} [options.dataFile]
 * @param {string} [options.repo] a qrp-shadcdn checkout to build data from
 * @param {string} [options.cwd] the project folder for project tools
 * @returns {Promise<{server: McpServer, tools: object, data: object}>}
 */
const create = (options) => {
	const own = options || {};
	return dataSource.load({ file: own.dataFile, repo: own.repo }).then((data) => {
		const catalog = catalogModule.create(data);
		const registry = registryModule.create({ data, registry: own.registry || null, offline: own.offline });
		const repo = own.repo || dataSource.REPO_ROOT;
		const thumbnails = thumbnailsModule.create({ source: own.thumbnails || null, packageRoot: dataSource.PACKAGE_ROOT, repo });
		const tools = toolsModule.create({ data, catalog, registry, thumbnails, style: own.style, cwd: own.cwd });
		const server = new McpServer({ name: "qrp-shadcdn", title: "qrp-shadcdn", version: PKG.version }, { instructions: INSTRUCTIONS });
		Object.entries(TOOLS).forEach(([name, config]) => {
			const handler = name === "get_thumbnail"
				? (input) => Promise.resolve(tools.get_thumbnail(input || {})).then((answer) => ({
					content: answer.images.map((image) => ({ type: "image", data: image.data, mimeType: image.mimeType }))
						.concat([{ type: "text", text: JSON.stringify({ shown: answer.images.map((image) => ({ name: image.name, from: image.from })), missing: answer.missing, sources: answer.sources, note: answer.note }) }])
				}), fail)
				: wrap(tools[name]);
			server.registerTool(name, Object.assign({ annotations: { readOnlyHint: true, openWorldHint: name === "get_example" || name === "get_block" } }, config), handler);
		});
		Object.entries(PROMPTS).forEach(([name, prompt]) => {
			server.registerPrompt(name, { title: prompt.title, description: prompt.description, argsSchema: { [prompt.arg]: z.string().optional() } }, (args) => ({
				messages: [{ role: "user", content: { type: "text", text: prompt.text((args || {})[prompt.arg] || "") } }]
			}));
		});
		return { server, tools, data };
	});
};

/** Starts the server on stdio. */
const start = (options) => create(options).then((built) => built.server.connect(new StdioServerTransport()).then(() => built));

export default {
	TOOLS,
	PROMPTS,
	create,
	start
};
