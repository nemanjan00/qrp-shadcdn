// Serves the gallery: every ported block, shadcn's React original next to
// the qrp port. Both apps live-reload, so edits show up as you make them.
// Usage: node bin/gallery.js [--port 5190]
import servers from "../src/servers/index.js";

const DEFAULT_PORT = 5190;

const args = process.argv.slice(2);
const portIndex = args.indexOf("--port");
const port = portIndex === -1 ? DEFAULT_PORT : Number(args[portIndex + 1]);

servers.start("reference", { port: port + 1, hmr: true })
	.then((referenceUrl) => servers.start("qrp", { port, hmr: true }).then((qrpUrl) => {
		console.log(`gallery:   ${qrpUrl}/?ref=${encodeURIComponent(referenceUrl)}`);
		console.log(`reference: ${referenceUrl}  (shadcn, React)`);
		console.log("Ctrl+C to stop.");
	}))
	.catch((error) => {
		console.error(error.message);
		process.exit(1);
	});
