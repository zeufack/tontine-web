import { cn } from "#/lib/utils.ts";

type EmptyStateProps = {
	title: string;
	description?: string;
	action?: React.ReactNode;
	className?: string;
};

function EmptyState({
	title,
	description,
	action,
	className,
}: EmptyStateProps) {
	return (
		<div
			className={cn(
				"flex flex-col items-center gap-2 rounded-2xl border bg-card px-6 py-12 text-center",
				className,
			)}
		>
			<p className="text-lg font-semibold text-foreground">{title}</p>
			{description ? (
				<p className="max-w-sm text-sm text-muted-foreground">{description}</p>
			) : null}
			{action ? <div className="mt-4">{action}</div> : null}
		</div>
	);
}

export { EmptyState };
