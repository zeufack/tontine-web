import type { ReactNode } from "react";

import { cn } from "#/lib/utils.ts";

/**
 * The one page-title treatment, replacing four hand-repeated variants.
 *
 * Size is bound to heading *level*, not to the page: `h1` for a page's own
 * title, `h2` for a leaf rendered under a shell that already owns the `h1`
 * (the tontine tabs). That keeps the heading outline gap-free.
 *
 * `font-semibold` rather than `font-bold` — Inter Variable at 31px bold reads
 * heavy and generic; semibold with tight tracking is the register DESIGN.md
 * §6.1 asks for ("trust and clarity over decoration").
 */
function PageHeader({
	title,
	description,
	badge,
	actions,
	as: Heading = "h1",
	className,
}: {
	title: ReactNode;
	description?: ReactNode;
	badge?: ReactNode;
	actions?: ReactNode;
	as?: "h1" | "h2";
	className?: string;
}) {
	return (
		<div
			data-slot="page-header"
			className={cn(
				"flex flex-wrap items-start justify-between gap-x-4 gap-y-3",
				className,
			)}
		>
			<div className="flex min-w-0 flex-col gap-1">
				<div className="flex flex-wrap items-center gap-2">
					<Heading
						className={cn(
							Heading === "h1"
								? "text-2xl font-semibold tracking-tight"
								: "text-lg font-semibold",
						)}
					>
						{title}
					</Heading>
					{badge}
				</div>
				{description ? (
					<div className="text-sm text-muted-foreground">{description}</div>
				) : null}
			</div>
			{actions ? (
				<div className="flex shrink-0 flex-wrap items-center gap-2">
					{actions}
				</div>
			) : null}
		</div>
	);
}

export { PageHeader };
