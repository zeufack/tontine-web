import { useQuery } from "@tanstack/react-query";
import { createLazyFileRoute } from "@tanstack/react-router";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { StatCard, StatGrid } from "#/components/ui/stat-card.tsx";
import { platformQueries } from "#/features/platform-admin/api";
import { m } from "#/paraglide/messages";

export const Route = createLazyFileRoute(
	"/_authenticated/_platformStaff/admin/",
)({
	component: AdminOverviewPage,
});

function AdminOverviewPage() {
	const statsQuery = useQuery(platformQueries.stats());
	const stats = statsQuery.data;

	return (
		<PageContainer>
			<PageHeader title={m.admin_overview_title()} />

			{statsQuery.isError ? (
				<ErrorState onRetry={() => void statsQuery.refetch()} />
			) : (
				<StatGrid className="lg:grid-cols-3">
					<StatCard
						isLoading={!stats}
						label={m.admin_stat_total_tontines()}
						value={stats?.totalTontines}
					/>
					<StatCard
						isLoading={!stats}
						label={m.admin_stat_total_users()}
						value={stats?.totalUsers}
					/>
					<StatCard
						isLoading={!stats}
						label={m.admin_stat_total_pot_value()}
						value={
							stats ? (
								/* Mock tontines are single-currency (XAF) today; PlatformStats
								   has no currency breakdown, so a real multi-currency backend
								   would need this aggregate reworked per-currency. */
								<Amount
									value={stats.totalPotValue}
									currency="XAF"
									size="display"
								/>
							) : null
						}
					/>
				</StatGrid>
			)}
		</PageContainer>
	);
}
