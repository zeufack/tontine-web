import type * as React from "react";

import { cn } from "#/lib/utils.ts";
import { m } from "#/paraglide/messages";

/**
 * Six members arranged in a ring, one filled — the rotation at the heart of a
 * tontine ("whose turn is it"). Inline SVG rather than an asset file: it costs
 * ~400 bytes in the bundle instead of an HTTP round-trip on 2G (DESIGN.md §1),
 * and `currentColor` lets one component serve white-on-indigo in the auth
 * brand panel and indigo-on-white in the sidebar.
 *
 * Purely decorative: every current placement pairs it with the visible
 * "Tontine" wordmark. If it ever stands alone, put the accessible name on the
 * wrapping element (e.g. `aria-label` on the enclosing Link) rather than
 * un-hiding this.
 */
function TontineLogo({ className, ...props }: React.ComponentProps<"svg">) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			aria-hidden="true"
			className={cn("size-6", className)}
			{...props}
		>
			<circle cx="12" cy="4" r="2.5" fill="currentColor" stroke="none" />
			<circle cx="18.93" cy="8" r="2.5" />
			<circle cx="18.93" cy="16" r="2.5" />
			<circle cx="12" cy="20" r="2.5" />
			<circle cx="5.07" cy="16" r="2.5" />
			<circle cx="5.07" cy="8" r="2.5" />
		</svg>
	);
}

/**
 * Mark + product name. The mark is sized in `em` so the whole lockup scales
 * from a single font-size utility on the wrapper — `text-base` for the mobile
 * bar, `text-xl` for the desktop brand panel.
 */
function TontineWordmark({
	className,
	...props
}: React.ComponentProps<"span">) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-2 text-lg font-semibold tracking-tight",
				className,
			)}
			{...props}
		>
			<span className="flex size-[1.7em] shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
				<TontineLogo className="size-[1.15em]" />
			</span>
			<span>{m.brand_name()}</span>
		</span>
	);
}

export { TontineLogo, TontineWordmark };
