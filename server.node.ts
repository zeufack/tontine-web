// The production server: the built app plus its static files. Bundled into one
// folder by vite.node.config.ts, so it runs without node_modules.
import { resolve } from "node:path";
import { serve } from "srvx";
import { staticMiddleware } from "srvx/static";
import app from "./dist/server/server.js";

const client = resolve(import.meta.dirname, "../client");
const oneYear = 60 * 60 * 24 * 365;

// Built files have a hash in their name, so browsers can keep them.
const hashedFiles = staticMiddleware({ dir: client, maxAge: oneYear, immutable: true });
const otherFiles = staticMiddleware({ dir: client });

serve({
	port: Number(process.env.PORT ?? 3000),
	hostname: "0.0.0.0",
	// Behind the HTTPS proxy, so request URLs match what the browser sees.
	trustProxy: true,
	middleware: [
		(request, next) =>
			new URL(request.url).pathname.startsWith("/assets/")
				? hashedFiles(request, next)
				: otherFiles(request, next),
	],
	fetch: (request) => app.fetch(request),
});
