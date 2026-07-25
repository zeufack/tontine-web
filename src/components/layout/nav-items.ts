import type { LinkProps } from "@tanstack/react-router";
import {
	BellIcon,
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
	/**
	 * Bottom-bar label, where a tab is ~120px wide. Falls back to `label`.
	 * French copy runs ~20% longer than English, so "Tableau de bord" needs a
	 * short form ("Accueil") that English doesn't.
	 */
	shortLabel?: () => string;
	icon: React.ComponentType<{ className?: string }>;
}

/**
 * One source of truth for the desktop sidebar and the mobile bottom bar, so
 * the two can't drift apart.
 *
 * Deliberately three items: the bottom bar is a `grid-cols-3` and a create
 * action is not a persistent destination — the "new tontine" CTA lives
 * contextually in the home page header instead.
 */
export const USER_NAV_ITEMS: NavItem[] = [
	{
		to: "/app/home",
		label: m.nav_dashboard_link,
		shortLabel: m.nav_dashboard_link_short,
		icon: HomeIcon,
	},
	{
		to: "/app/notifications",
		label: m.nav_notifications_link,
		icon: BellIcon,
	},
	{ to: "/app/profile", label: m.nav_profile_link, icon: UserIcon },
];

export const ADMIN_NAV_ITEMS: NavItem[] = [
	{ to: "/admin", label: m.admin_nav_overview, icon: LayoutDashboardIcon },
	{ to: "/admin/tontines", label: m.admin_nav_tontines, icon: WalletIcon },
	{ to: "/admin/users", label: m.admin_nav_users, icon: UsersIcon },
];
