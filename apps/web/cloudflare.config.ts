import { defineConfig } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "laxiriir-expert",
		entrypoint,
		compatibilityDate: "2026-09-01",
		compatibilityFlags: ["nodejs_compat"],
	},
});
