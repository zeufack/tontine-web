import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { ErrorState } from "#/components/ui/error-state.tsx";

/**
 * Renders the four states a query can actually be in, so none can be
 * forgotten — DESIGN.md §1's "never silently fail" made structural.
 *
 * It takes the whole `UseQueryResult` rather than a `data`/`isPending` pair
 * specifically so `isError` can't be skipped: before this, no page in the app
 * handled a failed fetch, and a dropped request left a skeleton spinning
 * forever.
 */
function QueryState<T>({
	query,
	skeleton,
	empty,
	isEmpty,
	children,
}: {
	query: UseQueryResult<T>;
	/** Shown while pending. Should mirror the shape of the loaded content. */
	skeleton: ReactNode;
	/** Shown when `isEmpty` returns true. Omit if the data can't be empty. */
	empty?: ReactNode;
	isEmpty?: (data: T) => boolean;
	children: (data: T) => ReactNode;
}) {
	if (query.isPending) return <>{skeleton}</>;

	if (query.isError) {
		return <ErrorState onRetry={() => void query.refetch()} />;
	}

	const data = query.data;
	if (empty && isEmpty?.(data)) return <>{empty}</>;

	return <>{children(data)}</>;
}

export { QueryState };
