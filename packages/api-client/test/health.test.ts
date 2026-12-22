import { expect, it } from "vitest";
import { joinApiUrl, normalizeApiBaseUrl } from "../src/health";

it("removes only trailing slashes when joining API paths", () => {
	expect(joinApiUrl("https://example.org/api///", "health")).toBe(
		"https://example.org/api/health",
	);
	expect(normalizeApiBaseUrl("///")).toBe("");
	expect(normalizeApiBaseUrl("")).toBe("");
	const path = `https://example.org/${"/".repeat(50_000)}api`;
	expect(normalizeApiBaseUrl(path)).toBe(path);
});
