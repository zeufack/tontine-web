/** Where to go after signing in; only ever a page of this app. */
export function sanitizeRedirect(value: unknown): string {
	// Browsers read "/\" like "//": the start of another site's address.
	return typeof value === "string" && /^\/(?![/\\])/.test(value)
		? value
		: "/app/home";
}
