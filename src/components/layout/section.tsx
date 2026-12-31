import type { ReactNode } from "react";

import { cn } from "#/lib/utils.ts";

/** A titled white panel: the building block of every page. */
function Section({
	title,
	as: Heading = "h3",
	actions,
	children,
	className,
}: {
	title?: ReactNode;
	/** `h2` where the page has no hidden tab heading above it. */
	as?: "h2" | "h3";
	actions?: ReactNode;
	children?: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5",
				className,
			)}
		>
			{title || actions ? (
				<div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
					<Heading className="font-semibold">{title}</Heading>
					{actions}
				</div>
			) : null}
			{children}
		</section>
	);
}

export { Section };
