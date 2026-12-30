import { describe, expect, it } from "vitest";
import { backendTontinePermissionsSchema } from "./tontines";

describe("backendTontinePermissionsSchema", () => {
	const tontineId = "6f1c2a9e-1b7d-4a53-9a1e-2f3b4c5d6e7f";

	it("accepts a null role (public viewer)", () => {
		const body = { tontineId, role: null, permissions: ["tontine:view"] };
		expect(backendTontinePermissionsSchema.parse(body)).toEqual(body);
	});

	it("does not reject roles or permissions it doesn't know", () => {
		const body = {
			tontineId,
			role: "auditor",
			permissions: ["tontine:view", "tontine:archive"],
		};
		expect(backendTontinePermissionsSchema.parse(body)).toEqual(body);
	});

	it("rejects a malformed body", () => {
		expect(() =>
			backendTontinePermissionsSchema.parse({ tontineId, role: "admin" }),
		).toThrow();
	});
});
