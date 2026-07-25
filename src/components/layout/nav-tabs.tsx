import { Link, type LinkProps } from "@tanstack/react-router";

export interface NavTabItem {
	to: LinkProps["to"];
	params?: LinkProps["params"];
	label: string;
}

/**
 * Route-driven tabs for a section's sub-navigation.
 *
 * Deliberately not the Radix `Tabs` primitive: these are *routes*, and Tabs
 * owns its own selection state and expects to render `TabsContent` panels.
 * These are Links whose active state comes from the router.
 *
 * Horizontally scrollable because six tabs do not fit in 360px — the negative
 * margin lets the scroll region bleed to the container's edges so the last tab
 * doesn't look clipped.
 */
function NavTabs({
	items,
	ariaLabel,
}: {
	items: NavTabItem[];
	ariaLabel: string;
}) {
	return (
		<nav
			aria-label={ariaLabel}
			className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
		>
			<ul className="flex w-max min-w-full gap-1 border-b">
				{items.map(({ to, params, label }) => (
					<li key={`${to}`}>
						<Link
							to={to}
							params={params}
							className="-mb-px flex border-b-2 border-transparent px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
							activeProps={{
								className: "border-primary text-primary hover:text-primary",
							}}
						>
							{label}
						</Link>
					</li>
				))}
			</ul>
		</nav>
	);
}

export { NavTabs };
