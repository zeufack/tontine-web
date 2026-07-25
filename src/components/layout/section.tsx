import type { ReactNode } from "react";

import { cn } from "#/lib/utils.ts";

/**
 * A titled, non-Card block — for a page's primary table or row list, where
 * wrapping in a Card would eat 32px of horizontal room on a 360px screen and
 * add a second scroll edge beside the table's own `overflow-x-auto`.
 *
 * Replaces the hand-rolled `"flex flex-col gap-3 border-t pt-6"` divider that
 * was duplicated verbatim in cycles.tsx and contributions.tsx, and the six
 * ad-hoc `text-sm font-semibold text-muted-foreground` sub-headings.
 */
function Section({
	title,
	description,
	actions,
	separated = false,
	children,
	className,
}: {
	title?: ReactNode;
	description?: ReactNode;
	actions?: ReactNode;
	/** Draw a top rule — for a section following another within the same page. */
	separated?: boolean;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"flex flex-col gap-3",
				separated && "border-t pt-6",
				className,
			)}
		>
			{title || actions ? (
				<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
					<div className="flex min-w-0 flex-col gap-1">
						{title ? (
							<h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
								{title}
							</h3>
						) : null}
						{description ? (
							<p className="text-sm text-muted-foreground">{description}</p>
						) : null}
					</div>
					{actions ? <div className="shrink-0">{actions}</div> : null}
				</div>
			) : null}
			{children}
		</section>
	);
}

export { Section };
