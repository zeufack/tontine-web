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
				"flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-10 text-center",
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
			<ErrorState onRetry={reset} className="w-full max-w-md shadow-soft" />
		</div>
	);
}

function NotFoundState() {
	return (
		<div className="flex min-h-svh items-center justify-center p-6">
			<div className="flex w-full max-w-md flex-col items-center gap-6 rounded-2xl bg-card px-6 py-10 text-center shadow-soft">
				<div className="flex flex-col gap-1">
					<h1 className="text-xl font-semibold">{m.not_found_title()}</h1>
					<p className="text-sm text-muted-foreground">
						{m.not_found_description()}
					</p>
				</div>
				<Button asChild>
					<Link to="/">{m.not_found_cta()}</Link>
				</Button>
			</div>
		</div>
	);
}

export { ErrorState, NotFoundState, RouteErrorState };
