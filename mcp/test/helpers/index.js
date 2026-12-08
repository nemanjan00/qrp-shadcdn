// Shared test setup: one server context per test file, built from the
// bundled snapshot (or, in a checkout without one, from the checkout).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import server from "../../src/server/index.js";

let pending = null;

const helpers = {
	/** The server's tools, catalog data and snapshot, built once. */
	context: () => {
		if(!pending) {
			pending = server.create({ offline: true });
		}
		return pending;
	},

	/** A temporary folder, removed by the returned cleanup. */
	tempDir: (prefix) => mkdtemp(join(tmpdir(), prefix || "qrp-shadcdn-mcp-test-")).then((dir) => ({
		dir,
		cleanup: () => rm(dir, { recursive: true, force: true })
	}))
};

export default helpers;
