import type * as React from "react";

import { cn } from "#/lib/utils.ts";

/**
 * The single page wrapper for every authenticated screen, replacing the six
 * different `p-8` / `gap-4` / `gap-6` / `max-w-*` variants pages had grown.
 *
 * Padding steps up with the viewport rather than sitting at a flat `p-8`,
 * which eats too much of a 360px screen (DESIGN.md §1). Vertical rhythm is
 * `gap-8` between top-level sections — always flex-gap, never margin.
 *
 * Use the *same* container for a page's loading and loaded states: that's what
 * makes the load-time layout jump structurally impossible rather than a bug
 * fixed once per page.
 */
function PageContainer({
	className,
	width = "default",
	...props
}: React.ComponentProps<"div"> & { width?: "default" | "narrow" }) {
	return (
		<div
			data-slot="page-container"
			className={cn(
				"mx-auto flex w-full flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8",
				width === "narrow" ? "max-w-2xl" : "max-w-6xl",
				className,
			)}
			{...props}
		/>
	);
}

export { PageContainer };
