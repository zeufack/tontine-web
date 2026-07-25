import { cva, type VariantProps } from "class-variance-authority";
import {
	CircleAlertIcon,
	CircleCheckIcon,
	InfoIcon,
	TriangleAlertIcon,
} from "lucide-react";
import type * as React from "react";

import { cn } from "#/lib/utils.ts";

const alertVariants = cva(
	"flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-sm",
	{
		variants: {
			variant: {
				info: "border-primary/20 bg-primary/5 [&>svg]:text-primary",
				success: "border-success/20 bg-success/10 [&>svg]:text-success",
				warning: "border-warning/20 bg-warning/10 [&>svg]:text-warning",
				destructive:
					"border-destructive/20 bg-destructive/10 text-destructive [&>svg]:text-destructive",
			},
		},
		defaultVariants: {
			variant: "info",
		},
	},
);

const DEFAULT_ICONS = {
	info: InfoIcon,
	success: CircleCheckIcon,
	warning: TriangleAlertIcon,
	destructive: CircleAlertIcon,
} as const;

/**
 * Replaces the hand-rolled `<p role="alert" className="text-sm text-destructive">`
 * banners scattered across the auth and contribution flows.
 *
 * Defaults to `role="alert"` (assertive — announced immediately, for failures).
 * Pass `role="status"` for polite, non-failure notices.
 *
 * The icon is rendered as a sibling of `children`, not inside it, so
 * `textContent` stays exactly the message — `src/routes/-login.test.tsx`
 * asserts that equality. For the same reason, don't wrap a message in
 * `AlertTitle` on a page whose tests compare `textContent` directly.
 */
function Alert({
	className,
	variant = "info",
	role = "alert",
	icon,
	children,
	...props
}: React.ComponentProps<"div"> &
	VariantProps<typeof alertVariants> & {
		/** Override the per-variant default, or pass `null` for no icon. */
		icon?: React.ComponentType<{ className?: string }> | null;
	}) {
	const Icon =
		icon === null ? null : (icon ?? DEFAULT_ICONS[variant ?? "info"]);

	return (
		<div
			data-slot="alert"
			data-variant={variant}
			role={role}
			className={cn(alertVariants({ variant }), className)}
			{...props}
		>
			{Icon ? <Icon className="mt-0.5 size-4 shrink-0" /> : null}
			<div className="min-w-0 flex-1">{children}</div>
		</div>
	);
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="alert-title"
			className={cn("font-medium", className)}
			{...props}
		/>
	);
}

function AlertDescription({
	className,
	...props
}: React.ComponentProps<"div">) {
	return (
		<div
			data-slot="alert-description"
			className={cn("text-muted-foreground", className)}
			{...props}
		/>
	);
}

export { Alert, AlertDescription, AlertTitle, alertVariants };
