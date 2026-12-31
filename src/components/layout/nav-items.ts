import type { LinkProps } from "@tanstack/react-router";
import {
	HomeIcon,
	LayoutDashboardIcon,
	UserIcon,
	UsersIcon,
	WalletIcon,
} from "lucide-react";
import type * as React from "react";

import { m } from "#/paraglide/messages";

export interface NavItem {
	to: LinkProps["to"];
	/** Held as a reference and called during render so the label follows the active locale. */
	label: () => string;
	icon: React.ComponentType<{ className?: string }>;
}

/**
 * One source of truth for the desktop sidebar and the mobile bottom bar, so
 * the two can't drift apart.
 *
 * No notifications entry: its settings have no effect until the backend sends
 * notifications. A create action is not a destination either; "new tontine"
 * lives in the home page header.
 */
export const USER_NAV_ITEMS: NavItem[] = [
	{
		to: "/app/home",
		label: m.nav_dashboard_link,
		icon: HomeIcon,
	},
	{ to: "/app/profile", label: m.nav_profile_link, icon: UserIcon },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
	{ to: "/admin", label: m.admin_nav_overview, icon: LayoutDashboardIcon },
	{ to: "/admin/tontines", label: m.admin_nav_tontines, icon: WalletIcon },
	{ to: "/admin/users", label: m.admin_nav_users, icon: UsersIcon },
];
