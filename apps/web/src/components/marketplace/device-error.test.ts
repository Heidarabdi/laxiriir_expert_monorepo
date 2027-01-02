import { expect, it } from "vitest";
import { deviceError } from "./device-error";

it("distinguishes missing devices from denied permissions without exposing device details", () => {
	const missing = new DOMException("device name", "NotFoundError");
	expect(deviceError(missing, true)).toMatch(/^Camera or microphone not found/);
	expect(deviceError(missing, false)).toMatch(/^Microphone not found/);
	const denied = deviceError(
		new DOMException("device name", "NotAllowedError"),
		true,
	);
	expect(denied).toContain("permissions");
	expect(denied).not.toContain("device name");
});
