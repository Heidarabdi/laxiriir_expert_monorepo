import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const config = defineConfig(({ mode }) => ({
	envPrefix: "VITE_",
	plugins: [
		mode !== "workers" && devtools({ consolePiping: { enabled: false } }),
		mode === "workers" && cloudflare({ viteEnvironment: { name: "ssr" } }),
		tailwindcss(),
		tanstackStart(),
		viteReact(),
	],
	resolve: { tsconfigPaths: true },
	server: { forwardConsole: false },
}));

export default config;
