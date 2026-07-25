export function getBackendUrl(): string {
	const url = process.env.BACKEND_URL;
	if (!url) {
		throw new Error(
			"BACKEND_URL is not configured — set it in .env.local to the tontine_backend API's base URL.",
		);
	}
	return url;
}

/**
 * Thrown by `apiFetch` on any non-OK response. Carries the response's HTTP
 * status so callers can branch on it (e.g. 401 vs 409) instead of parsing
 * the message string.
 *
 * This crosses TanStack Start's server-function RPC boundary, which
 * serializes thrown errors via `seroval`: own enumerable properties (like
 * `status`) survive, but the prototype chain does not — on the client the
 * error deserializes as a plain `Error`. Check for a `status` property
 * rather than `instanceof ApiError`.
 */
export class ApiError extends Error {
	status: number;

	constructor(message: string, status: number) {
		super(message);
		this.name = "ApiError";
		this.status = status;
	}
}

async function parseErrorMessage(response: Response): Promise<string> {
	try {
		const body = (await response.json()) as { message?: string | string[] };
		if (Array.isArray(body.message)) return body.message.join(", ");
		if (body.message) return body.message;
	} catch {
		// response body wasn't JSON — fall through to the generic message below
	}
	return `Request failed with status ${response.status}`;
}

/**
 * Shared fetch helper for every backend-client resource module: attaches the
 * bearer token when present, throws a normalized error (via
 * parseErrorMessage) on a non-OK response, and tolerates empty response
 * bodies (e.g. a 200 with no body from a DELETE).
 */
export async function apiFetch<T>(
	path: string,
	accessToken?: string,
	init?: RequestInit,
): Promise<T> {
	const headers = new Headers(init?.headers);
	if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
	if (init?.body && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}

	const response = await fetch(`${getBackendUrl()}${path}`, {
		...init,
		headers,
	});
	if (!response.ok) {
		throw new ApiError(await parseErrorMessage(response), response.status);
	}

	const text = await response.text();
	return (text ? JSON.parse(text) : undefined) as T;
}
