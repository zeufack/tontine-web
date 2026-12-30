import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";

import { type NavTabItem, NavTabs } from "#/components/layout/nav-tabs.tsx";
import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { TontineStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { getTontineMembership, tontineQueries } from "#/features/tontines/api";
import {
	hasPermission,
	TONTINE_PERMISSIONS,
} from "#/features/tontines/permissions";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_authenticated/app/tontines/$tontineId")(
	{
		beforeLoad: async ({ params }) => ({
			membership: await getTontineMembership(params.tontineId),
		}),
		component: TontineShell,
	},
);

/**
 * Owns the `<h1>` for this whole subtree — it's the tontine's name, so each
 * tab leaf drops to `<h2>`. Before, the shell rendered only a `<nav>` and the
 * leaves started at `<h2>`, leaving the section with no `<h1>` at all and a
 * skipped heading level.
 */
function TontineShell() {
	const { tontineId } = Route.useParams();
	const { membership } = Route.useRouteContext();
	const { data: tontine } = useQuery(tontineQueries.detail(tontineId));

	const tabs: NavTabItem[] = [
		{
			to: "/app/tontines/$tontineId/overview",
			params: { tontineId },
			label: m.tontine_tab_overview(),
		},
		{
			to: "/app/tontines/$tontineId/members",
			params: { tontineId },
			label: m.tontine_tab_members(),
		},
		{
			to: "/app/tontines/$tontineId/contributions",
			params: { tontineId },
			label: m.tontine_tab_contributions(),
		},
		{
			to: "/app/tontines/$tontineId/cycles",
			params: { tontineId },
			label: m.tontine_tab_cycles(),
		},
		...(hasPermission(membership, TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE)
			? ([
					{
						to: "/app/tontines/$tontineId/validation",
						params: { tontineId },
						label: m.tontine_tab_validation(),
					},
				] satisfies NavTabItem[])
			: []),
		...(hasPermission(membership, TONTINE_PERMISSIONS.TONTINE_EDIT)
			? ([
					{
						to: "/app/tontines/$tontineId/settings",
						params: { tontineId },
						label: m.tontine_tab_settings(),
					},
				] satisfies NavTabItem[])
			: []),
	];

	return (
		<PageContainer>
			<div className="flex flex-col gap-4">
				{/* The mobile stand-in for the desktop sidebar's tontine switcher. */}
				<Link
					to="/app/home"
					className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground lg:hidden"
				>
					<ArrowLeftIcon className="size-4" />
					{m.nav_back_to_tontines()}
				</Link>

				<PageHeader
					title={tontine?.name ?? <Skeleton className="h-8 w-48" />}
					badge={
						tontine ? <TontineStatusBadge status={tontine.status} /> : null
					}
				/>

				<NavTabs items={tabs} ariaLabel={m.nav_tontine_label()} />
			</div>

			<Outlet />
		</PageContainer>
	);
}
