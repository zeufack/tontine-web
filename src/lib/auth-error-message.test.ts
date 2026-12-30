import { describe, expect, it } from "vitest";
import { m } from "#/paraglide/messages";
import {
	getLoginErrorMessage,
	getRegisterErrorMessage,
} from "./auth-error-message";

describe("getLoginErrorMessage", () => {
	it("maps an unauthorized status to the invalid-credentials message", () => {
		expect(getLoginErrorMessage({ status: 401 })).toBe(
			m.login_error_invalid_credentials(),
		);
	});

	it("tells a rate-limited user to wait", () => {
		expect(getLoginErrorMessage({ status: 429 })).toBe(
			m.auth_error_too_many_attempts(),
		);
	});

	it("maps an arbitrary server-error status to the generic message", () => {
		expect(getLoginErrorMessage({ status: 500 })).toBe(m.login_error_generic());
	});

	it("maps a status-less network error to the generic message", () => {
		expect(getLoginErrorMessage(new Error("network down"))).toBe(
			m.login_error_generic(),
		);
	});
});

describe("getRegisterErrorMessage", () => {
	it("maps a conflict status to the email-taken message", () => {
		expect(getRegisterErrorMessage({ status: 409 })).toBe(
			m.register_error_email_taken(),
		);
	});

	it("maps an arbitrary server-error status to the generic message", () => {
		expect(getRegisterErrorMessage({ status: 500 })).toBe(
			m.register_error_generic(),
		);
	});

	it("maps a status-less network error to the generic message", () => {
		expect(getRegisterErrorMessage(new Error("network down"))).toBe(
			m.register_error_generic(),
		);
	});
});
