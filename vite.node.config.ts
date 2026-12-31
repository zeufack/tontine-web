import { defineConfig } from "vite";

// Run after `vite build`: bundles server.node.ts with every package it uses.
export default defineConfig({
	publicDir: false,
	define: { "process.env.NODE_ENV": JSON.stringify("production") },
	ssr: { noExternal: true },
	build: {
		ssr: "server.node.ts",
		outDir: "dist/node",
		minify: true,
	},
});
