import { Badge } from "#/components/ui/badge.tsx";

/**
 * What a status means, not its colour. `plain` is for the expected states:
 * they read as text, so the badges left mark what needs attention.
 */
export type StatusTone =
	| "plain"
	| "neutral"
	| "info"
	| "pending"
	| "success"
	| "danger";

const TONE_VARIANT = {
	neutral: "neutral",
	info: "info",
	pending: "warning",
	success: "success",
	danger: "destructive",
} as const;

export interface StatusMeta {
	tone: StatusTone;
	/** Held as a reference and called at render so the label follows the locale. */
	label: () => string;
}

/**
 * Builds a badge component from a status→{tone,label} map.
 *
 * This shape was written out seven separate times across the app (four
 * `*-badge.tsx` files plus three maps inlined in cycles.tsx), each with a
 * slightly different colour palette for the same conceptual states.
 */
export function createStatusBadge<S extends string>(
	map: Record<S, StatusMeta>,
) {
	return function StatusBadge({ status }: { status: S }) {
		const meta = map[status];
		if (!meta) return null;
		if (meta.tone === "plain") {
			return <span className="text-muted-foreground">{meta.label()}</span>;
		}
		return <Badge variant={TONE_VARIANT[meta.tone]}>{meta.label()}</Badge>;
	};
}
