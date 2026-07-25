import type { ReactNode } from "react";

import { Card, CardContent } from "#/components/ui/card.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { cn } from "#/lib/utils.ts";

/**
 * Replaces nine near-identical copies of the same card across overview,
 * cycles and the Back Office.
 *
 * Rendered as a `<dl>` rather than a heading + paragraph on purpose: a grid of
 * stats *is* a description list, and using headings would push a dozen stat
 * labels into the document outline where they'd drown the real sections.
 *
 * `isLoading` renders the skeleton inside the finished card shape, so the grid
 * doesn't reflow when data lands.
 */
function StatCard({
	label,
	value,
	hint,
	isLoading = false,
	className,
}: {
	label: ReactNode;
	value?: ReactNode;
	hint?: ReactNode;
	isLoading?: boolean;
	className?: string;
}) {
	return (
		<Card className={cn("gap-0 py-5", className)}>
			<CardContent className="px-5">
				<dl className="flex flex-col gap-2">
					<dt className="text-sm text-muted-foreground">{label}</dt>
					<dd className="text-2xl font-semibold tracking-tight tabular-nums">
						{isLoading ? <Skeleton className="h-7 w-20" /> : value}
					</dd>
					{hint ? (
						<dd className="text-xs text-muted-foreground">{hint}</dd>
					) : null}
				</dl>
			</CardContent>
		</Card>
	);
}

function StatGrid({
	className,
	...props
}: React.ComponentProps<"div"> & { className?: string }) {
	return (
		<div
			className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)}
			{...props}
		/>
	);
}

export { StatCard, StatGrid };
