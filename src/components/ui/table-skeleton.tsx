import { Skeleton } from "#/components/ui/skeleton.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableRow,
} from "#/components/ui/table.tsx";

/**
 * A loading placeholder in real table markup, so column widths don't jump when
 * the data lands — a bare `<Skeleton className="h-40" />` reflows the whole
 * page on arrival.
 */
function TableSkeleton({
	rows = 5,
	cols = 4,
}: {
	rows?: number;
	cols?: number;
}) {
	// Precomputed stable ids: these cells are a fixed, never-reordered grid, so
	// the keys only need to be unique.
	const rowKeys = Array.from({ length: rows }, (_, i) => `row-${i}`);
	const colKeys = Array.from({ length: cols }, (_, i) => `col-${i}`);

	return (
		<Table>
			<TableBody>
				{rowKeys.map((rowKey) => (
					<TableRow key={rowKey}>
						{colKeys.map((colKey) => (
							<TableCell key={`${rowKey}-${colKey}`}>
								<Skeleton className="h-5 w-full" />
							</TableCell>
						))}
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

export { TableSkeleton };
