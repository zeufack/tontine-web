import { Badge } from "#/components/ui/badge.tsx";

/**
 * Semantic tones a status can carry, deliberately named for *meaning* rather
 * than colour.
 *
 * The mapping below never resolves to Badge's `default` or `secondary`
 * variants: those are the brand indigo and teal fills, and brand colour must
 * not encode status — otherwise "active" and "this is our product" look the
 * same.
 */
export type StatusTone = "neutral" | "info" | "pending" | "success" | "danger";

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
		return <Badge variant={TONE_VARIANT[meta.tone]}>{meta.label()}</Badge>;
	};
}
