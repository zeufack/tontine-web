import { describe, expect, it } from "vitest";
import { personName } from "./person-name";

describe("personName", () => {
	it("uses whatever parts of the name exist", () => {
		const email = "awa@example.com";
		expect(personName({ email, firstName: "Awa", lastName: "Diallo" })).toBe(
			"Awa Diallo",
		);
		expect(personName({ email, firstName: "Awa", lastName: null })).toBe("Awa");
	});

	it("falls back to the email, but never shows a deleted account's", () => {
		const unnamed = { firstName: null, lastName: null };
		expect(personName({ ...unnamed, email: "awa@example.com" })).toBe(
			"awa@example.com",
		);
		expect(
			personName({ ...unnamed, email: "deleted-1@deleted.invalid" }),
		).toBeNull();
	});
});
