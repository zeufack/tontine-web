import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "#/components/layout/app-shell.tsx";
import { USER_NAV_ITEMS } from "#/components/layout/nav-items.ts";
import { usePlatformStaffStatus } from "#/lib/platform-staff-status-client";

export const Route = createFileRoute("/_authenticated/app")({
	component: UserAppShell,
});

function UserAppShell() {
	const { isStaff } = usePlatformStaffStatus();

	return (
		<AppShell
			navItems={USER_NAV_ITEMS}
			homeTo="/app/home"
			showTontineSwitcher
			isStaff={isStaff}
		/>
	);
}
