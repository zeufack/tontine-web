/**
 * Thrown by `apiFetch` on any non-OK response. Carries the response's HTTP
 * status so callers can branch on it (e.g. 401 vs 409) instead of parsing
 * the message string.
 *
 * `src/start.ts` registers this class so `status` survives the trip from a
 * server function to the browser.
 */
export class ApiError extends Error {
	status: number;

	constructor(message: string, status: number) {
		super(message);
		this.name = "ApiError";
		this.status = status;
	}
}
