import { m } from "#/paraglide/messages";

/**
 * Errors thrown by `apiFetch` cross a server-function RPC boundary before
 * reaching these pages, which strips the `ApiError` prototype (see
 * `backend-client/api-fetch.ts`) — so `status` is read structurally rather
 * than via `instanceof ApiError`.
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

const UNAUTHORIZED = 401;
const CONFLICT = 409;

/**
 * Deliberately does not distinguish a genuine wrong-password rejection from
 * the auth provider's own rate-limiting response — both surface as 401.
 * Known limitation, not solved here.
 */
export function getLoginErrorMessage(error: unknown): string {
	return getStatus(error) === UNAUTHORIZED
		? m.login_error_invalid_credentials()
		: m.login_error_generic();
}

export function getRegisterErrorMessage(error: unknown): string {
	return getStatus(error) === CONFLICT
		? m.register_error_email_taken()
		: m.register_error_generic();
}
