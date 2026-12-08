// Scratch codemod (removed after use): Base UI render props, clipboard hook, sonner.
import { readFileSync, writeFileSync } from "node:fs";
import { transformSync } from "@babel/core";

const file = process.argv[2];
const source = readFileSync(file, "utf8");
const plugin = ({ types: t }) => ({
	visitor: {
		ImportDeclaration(path) {
			const src = path.node.source.value;
			if (src === "@/hooks/use-copy-to-clipboard") {
				path.remove();
			} else if (src === "sonner") {
				path.remove();
				const program = path.findParent((p) => p.isProgram());
				const shadcdn = program.node.body.find((n) => t.isImportDeclaration(n) && n.source.value === "@nemanjan00/qrp-shadcdn");
				if (shadcdn && !shadcdn.specifiers.some((s) => s.imported.name === "toast")) {
					shadcdn.specifiers.push(t.importSpecifier(t.identifier("toast"), t.identifier("toast")));
				}
			}
		},
		VariableDeclarator(path) {
			const init = path.node.init;
			if (t.isCallExpression(init) && t.isIdentifier(init.callee, { name: "useCopyToClipboard" })) {
				path.replaceWith(t.variableDeclarator(t.identifier("copyToClipboard"), t.arrowFunctionExpression([t.identifier("value")],
					t.logicalExpression("&&", t.optionalMemberExpression(t.memberExpression(t.identifier("navigator"), t.identifier("clipboard")), t.identifier("writeText"), false, true),
						t.callExpression(t.memberExpression(t.memberExpression(t.identifier("navigator"), t.identifier("clipboard")), t.identifier("writeText")), [t.identifier("value")])))));
			}
		},
		CallExpression(path) {
			const callee = path.node.callee;
			if (!t.isIdentifier(callee) || !/Trigger$/.test(callee.name)) return;
			const props = path.node.arguments[0];
			if (!t.isObjectExpression(props)) return;
			const render = props.properties.find((p) => t.isObjectProperty(p) && t.isIdentifier(p.key, { name: "render" }));
			if (!render) return;
			props.properties = props.properties.filter((p) => p !== render);
			path.node.arguments = [...(props.properties.length ? [props] : []), render.value, ...path.node.arguments.slice(1)];
		}
	}
});
const result = transformSync(source, { babelrc: false, configFile: false, plugins: [plugin] });
writeFileSync(file, `${result.code.split("\n").filter((line) => !/TODO\(reui-port\): (import: @\/hooks\/use-copy|import: sonner|hook: useCopyToClipboard)/.test(line)).join("\n")}\n`);
