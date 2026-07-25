import { getLocale } from "#/paraglide/runtime";

const EM_DASH = "—";

/**
 * Dates go through here rather than bare `toLocaleDateString()`, which uses
 * the *browser's* locale and so renders English dates to a user reading the
 * app in French.
 */
export function formatDate(value: string | Date | null | undefined): string {
	const date = toDate(value);
	if (!date) return EM_DASH;
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: "medium" }).format(
		date,
	);
}

export function formatDateTime(
	value: string | Date | null | undefined,
): string {
	const date = toDate(value);
	if (!date) return EM_DASH;
	return new Intl.DateTimeFormat(getLocale(), {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(date);
}

function toDate(value: string | Date | null | undefined): Date | null {
	if (!value) return null;
	const date = typeof value === "string" ? new Date(value) : value;
	return Number.isNaN(date.getTime()) ? null : date;
}
