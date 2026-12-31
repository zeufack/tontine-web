import type { ReactNode } from "react";

/** Label and value pairs, one per line. */
function DetailList({ children }: { children: ReactNode }) {
	return <dl className="flex flex-col divide-y">{children}</dl>;
}

function DetailRow({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<div className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
			<dt className="text-muted-foreground">{label}</dt>
			<dd className="min-w-0 text-right font-medium break-words">{children}</dd>
		</div>
	);
}

export { DetailList, DetailRow };
