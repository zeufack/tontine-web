import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { PageHeader } from "#/components/layout/page-header.tsx";
import { InviteLinkField } from "#/components/tontine/invite-link-field.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { StatCard, StatGrid } from "#/components/ui/stat-card.tsx";
import { activateTontine, tontineQueries } from "#/features/tontines/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { m } from "#/paraglide/messages";

const MINIMUM_PARTICIPANTS_TO_ACTIVATE = 2;

export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/overview",
)({
	// Optional for the same reason as /app/home — see the note there.
	validateSearch: (
		search: Record<string, unknown>,
	): { unauthorized?: true } => ({
		unauthorized: search.unauthorized === true ? true : undefined,
	}),
	component: OverviewPage,
});

function OverviewPage() {
	const { unauthorized } = Route.useSearch();
	const { tontineId } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const { has } = useTontineRole();
	const canManageCycles = has(TONTINE_PERMISSIONS.CYCLE_MANAGE);
	const canInvite = has(TONTINE_PERMISSIONS.MEMBER_MANAGE);

	useEffect(() => {
		if (unauthorized) {
			toast.error(m.unauthorized_section_toast());
			void navigate({
				to: "/app/tontines/$tontineId/overview",
				params: { tontineId },
				search: { unauthorized: undefined },
				replace: true,
			});
		}
	}, [unauthorized, navigate, tontineId]);

	const tontineQuery = useQuery(tontineQueries.detail(tontineId));
	const statisticsQuery = useQuery(tontineQueries.statistics(tontineId));
	const tontine = tontineQuery.data;
	const statistics = statisticsQuery.data;

	const activateMutation = useMutation({
		mutationFn: () => activateTontine(tontineId),
		onSuccess: async () => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: ["tontine", tontineId] }),
				queryClient.invalidateQueries({ queryKey: ["tontines", "mine"] }),
			]);
			toast.success(m.overview_activate_success());
		},
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.overview_activate_error(),
			);
		},
	});

	if (tontineQuery.isError || statisticsQuery.isError) {
		return (
			<ErrorState
				onRetry={() => {
					void tontineQuery.refetch();
					void statisticsQuery.refetch();
				}}
			/>
		);
	}

	const isLoading = !tontine || !statistics;
	const canActivate =
		tontine?.status === "draft" &&
		tontine.participantCount >= MINIMUM_PARTICIPANTS_TO_ACTIVATE;

	return (
		<div className="flex flex-col gap-6">
			<PageHeader
				as="h2"
				title={m.overview_title()}
				actions={
					tontine?.status === "draft" && canManageCycles ? (
						<div className="flex flex-col items-end gap-1">
							<Button
								size="sm"
								disabled={!canActivate || activateMutation.isPending}
								onClick={() => activateMutation.mutate()}
							>
								{m.overview_activate_cta()}
							</Button>
							{!canActivate && (
								<span className="text-xs text-muted-foreground">
									{m.overview_activate_requires_participants({
										count: MINIMUM_PARTICIPANTS_TO_ACTIVATE,
									})}
								</span>
							)}
						</div>
					) : null
				}
			/>

			{tontine?.status === "draft" && canInvite && (
				<InviteLinkField tontineId={tontineId} />
			)}

			<StatGrid>
				<StatCard
					isLoading={isLoading}
					label={m.overview_stats_participants_label()}
					value={statistics?.totalParticipants}
				/>
				<StatCard
					isLoading={isLoading}
					label={m.overview_stats_total_contributed_label()}
					value={
						statistics && tontine ? (
							<Amount
								value={statistics.totalContributed}
								currency={tontine.currency}
								size="display"
							/>
						) : null
					}
				/>
				<StatCard
					isLoading={isLoading}
					label={m.overview_stats_active_contributions_label()}
					value={statistics?.activeContributions}
				/>
				<StatCard
					isLoading={isLoading}
					label={m.overview_stats_pending_contributions_label()}
					value={statistics?.pendingContributions}
				/>
			</StatGrid>
		</div>
	);
}
