import { createLazyFileRoute } from "@tanstack/react-router";

import { AppShell, BackToAppLink } from "#/components/layout/app-shell.tsx";
import { ADMIN_NAV_ITEMS } from "#/components/layout/nav-items.ts";

export const Route = createLazyFileRoute("/_authenticated/_platformStaff")({
	component: AdminShell,
});

/**
 * Same shell as the member app — DESIGN.md §3.1 keeps the Back Office on the
 * shared design system rather than giving it a separate visual language. The
 * footer link is what tells staff which product they're in and how to leave.
 */
function AdminShell() {
	return (
		<AppShell
			navItems={ADMIN_NAV_ITEMS}
			homeTo="/admin"
			footer={<BackToAppLink />}
		/>
	);
}
