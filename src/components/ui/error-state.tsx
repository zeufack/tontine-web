import { Link } from "@tanstack/react-router";
import { TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "#/components/ui/button.tsx";
import { cn } from "#/lib/utils.ts";
import { m } from "#/paraglide/messages";

/**
 * The visible half of DESIGN.md §1's "never silently fail". Backs both the
 * router's `errorComponent` and every in-page query failure, so a failed fetch
 * can't sit on a skeleton forever.
 */
function ErrorState({
	title = m.error_generic_title(),
	description = m.error_generic_description(),
	onRetry,
	action,
	className,
}: {
	title?: string;
	description?: string;
	onRetry?: () => void;
	action?: ReactNode;
	className?: string;
}) {
	return (
		<div
			role="alert"
			className={cn(
				"flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center",
				className,
			)}
		>
			<TriangleAlertIcon className="size-6 text-warning" />
			<div className="flex flex-col gap-1">
				<p className="font-medium">{title}</p>
				<p className="max-w-prose text-sm text-muted-foreground">
					{description}
				</p>
			</div>
			{action ??
				(onRetry ? (
					<Button type="button" variant="outline" size="sm" onClick={onRetry}>
						{m.error_retry_cta()}
					</Button>
				) : null)}
		</div>
	);
}

/** Full-page variant for the router's error boundary. */
function RouteErrorState({ reset }: { reset?: () => void }) {
	return (
		<div className="flex min-h-svh items-center justify-center p-6">
			<ErrorState onRetry={reset} className="max-w-md border-solid" />
		</div>
	);
}

function NotFoundState() {
	return (
		<div className="flex min-h-svh items-center justify-center p-6">
			<ErrorState
				className="max-w-md border-solid"
				title={m.not_found_title()}
				description={m.not_found_description()}
				action={
					<Button asChild variant="outline" size="sm">
						<Link to="/">{m.not_found_cta()}</Link>
					</Button>
				}
			/>
		</div>
	);
}

export { ErrorState, NotFoundState, RouteErrorState };
