import { describe, expect, it } from "vitest";
import { sanitizeRedirect } from "./sanitize-redirect";

describe("sanitizeRedirect", () => {
	it("keeps a page of this app", () => {
		expect(sanitizeRedirect("/app/join/123?a=b")).toBe("/app/join/123?a=b");
	});

	it.each([
		"https://evil.example",
		"//evil.example",
		"/\\evil.example",
		"javascript:alert(1)",
		undefined,
	])("falls back to home for %s", (value) => {
		expect(sanitizeRedirect(value)).toBe("/app/home");
	});
});
