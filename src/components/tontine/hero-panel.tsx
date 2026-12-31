import type { ReactNode } from "react";

import { type Seat, TurnRing } from "#/components/tontine/turn-ring.tsx";
import { cn } from "#/lib/utils.ts";

/** The one dark panel on a page: where the tontine stands and what is next. */
export function HeroPanel({
	seats,
	ringLabel,
	children,
	className,
}: {
	seats: Seat[];
	ringLabel?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			className={cn(
				"flex flex-col items-center gap-6 rounded-2xl bg-brand p-5 text-brand-foreground sm:flex-row sm:justify-between sm:p-8",
				className,
			)}
		>
			<div className="flex w-full min-w-0 flex-col items-start gap-6">
				{children}
			</div>
			{seats.length > 0 ? (
				<TurnRing seats={seats} tone="dark" className="w-48 sm:w-56">
					{ringLabel}
				</TurnRing>
			) : null}
		</section>
	);
}
