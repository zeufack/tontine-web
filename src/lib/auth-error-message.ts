import { m } from "#/paraglide/messages";

/**
 * Reads `status` structurally because not every failure is an `ApiError`: a
 * dropped connection, for example, has no status.
 */
function getStatus(error: unknown): number | undefined {
	if (
		error &&
		typeof error === "object" &&
		"status" in error &&
		typeof error.status === "number"
	) {
		return error.status;
	}
	return undefined;
}

const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const CONFLICT = 409;
const TOO_MANY_REQUESTS = 429;

function getErrorMessage(
	error: unknown,
	expectedStatus: number,
	expectedMessage: () => string,
	genericMessage: () => string,
): string {
	const status = getStatus(error);
	if (status === expectedStatus) return expectedMessage();
	if (status === TOO_MANY_REQUESTS) return m.auth_error_too_many_attempts();
	return genericMessage();
}

export function getLoginErrorMessage(error: unknown): string {
	return getErrorMessage(
		error,
		UNAUTHORIZED,
		m.login_error_invalid_credentials,
		m.login_error_generic,
	);
}

export function getRegisterErrorMessage(error: unknown): string {
	return getErrorMessage(
		error,
		CONFLICT,
		m.register_error_email_taken,
		m.register_error_generic,
	);
}

export function getForgotPasswordErrorMessage(error: unknown): string {
	return getErrorMessage(
		error,
		BAD_REQUEST,
		m.validation_invalid_email,
		m.login_error_generic,
	);
}

/** The form checks the password first, so a 400 means the link is no good. */
export function getResetPasswordErrorMessage(error: unknown): string {
	return getErrorMessage(
		error,
		BAD_REQUEST,
		m.reset_password_invalid_link,
		m.login_error_generic,
	);
}

export function getVerifyEmailErrorMessage(error: unknown): string {
	return getErrorMessage(
		error,
		BAD_REQUEST,
		m.verify_email_invalid_link,
		m.login_error_generic,
	);
}
