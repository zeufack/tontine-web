import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { Section } from "#/components/layout/section.tsx";
import { CurrentTurnPanel } from "#/components/tontine/current-turn-panel.tsx";
import { OutstandingMoney } from "#/components/tontine/cycle-actions.tsx";
import { HeroPanel } from "#/components/tontine/hero-panel.tsx";
import { InviteLinkField } from "#/components/tontine/invite-link-field.tsx";
import { MyPayments } from "#/components/tontine/my-payments.tsx";
import { TurnSchedule } from "#/components/tontine/turn-schedule.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { contributionQueries } from "#/features/contributions/api";
import { cycleQueries, type Turn } from "#/features/cycles/api";
import { currentTurn } from "#/features/cycles/next-step";
import { potOf } from "#/features/cycles/pot";
import { memberQueries } from "#/features/members/api";
import { type Tontine, tontineQueries } from "#/features/tontines/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { formatDate } from "#/lib/format";
import { m } from "#/paraglide/messages";

const MINIMUM_MEMBERS = 2;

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
	const { session } = Route.useRouteContext();
	const navigate = useNavigate();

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
	const cycleQuery = useQuery(cycleQueries.current(tontineId));

	if (tontineQuery.isError || cycleQuery.isError) {
		return (
			<ErrorState
				onRetry={() => {
					void tontineQuery.refetch();
					void cycleQuery.refetch();
				}}
			/>
		);
	}

	const tontine = tontineQuery.data;
	const current = cycleQuery.data;
	if (!tontine || !current) {
		return (
			<div className="grid gap-4 lg:grid-cols-3">
				<Skeleton className="h-72 rounded-2xl lg:col-span-2" />
				<Skeleton className="h-72 rounded-2xl" />
			</div>
		);
	}

	const { cycle, turns } = current;
	const { currency } = tontine;

	return (
		<div className="flex flex-col gap-4">
			<h2 className="sr-only">{m.tontine_tab_overview()}</h2>

			{cycle ? (
				<>
					<div className="grid gap-4 lg:grid-cols-3">
						<CurrentTurnPanel
							className="lg:col-span-2 lg:row-span-2"
							userId={session.user.id}
							tontineId={tontineId}
							currency={currency}
							cycle={cycle}
							turns={turns}
						/>
						{/* On a phone, what you owe comes before everything else. */}
						<MyPayments
							className="max-lg:order-first lg:last:row-span-2"
							tontineId={tontineId}
							userId={session.user.id}
							currency={currency}
						/>
						<MyTurn
							turns={turns}
							userId={session.user.id}
							currency={currency}
						/>
					</div>
					<PaymentsToApprove tontineId={tontineId} />
					<OutstandingMoney
						tontineId={tontineId}
						currency={currency}
						currentCycleNumber={cycle.cycleNumber}
					/>
					<Section
						title={m.cycles_current_cycle_label({ number: cycle.cycleNumber })}
					>
						<TurnSchedule turns={turns} currency={currency} />
					</Section>
				</>
			) : (
				<>
					<MyPayments
						hideWhenPaid
						tontineId={tontineId}
						userId={session.user.id}
						currency={currency}
					/>
					<BetweenCycles tontine={tontine} />
					<OutstandingMoney tontineId={tontineId} currency={currency} />
				</>
			)}
		</div>
	);
}

/** When the signed-in member receives the pot, or what they were given. */
function MyTurn({
	turns,
	userId,
	currency,
}: {
	turns: Turn[];
	userId: string;
	currency: string;
}) {
	const turn = turns.find((candidate) => candidate.userId === userId);
	// The main panel already covers it while the turn is under way.
	if (!turn || turn === currentTurn(turns)) return null;

	return (
		<Section title={m.overview_my_turn_title()}>
			<div className="flex flex-col gap-1">
				<Amount
					value={turn.amountReceived || potOf(turn, turns)}
					currency={currency}
					className="text-xl font-semibold tracking-tight"
				/>
				<p className="text-sm text-muted-foreground">
					{turn.amountReceived
						? m.overview_my_turn_received()
						: turn.status === "completed"
							? m.overview_my_turn_awaiting()
							: m.panel_scheduled({ date: formatDate(turn.scheduledDate) })}
				</p>
			</div>
		</Section>
	);
}

function PaymentsToApprove({ tontineId }: { tontineId: string }) {
	const { has } = useTontineRole();
	const canApprove = has(TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE);
	const { data: pending } = useQuery({
		...contributionQueries.pending(tontineId),
		enabled: canApprove,
	});
	if (!canApprove || !pending?.length) return null;

	return (
		<Section
			title={m.overview_to_approve({ count: pending.length })}
			actions={
				<Button asChild variant="outline" size="sm">
					<Link
						to="/app/tontines/$tontineId/contributions"
						params={{ tontineId }}
					>
						{m.overview_to_approve_cta()}
					</Link>
				</Button>
			}
		/>
	);
}

/** Before the first cycle, or between two: who is in, and what comes next. */
function BetweenCycles({ tontine }: { tontine: Tontine }) {
	const { has } = useTontineRole();
	const membersQuery = useQuery(memberQueries.list(tontine.id));
	const historyQuery = useQuery(cycleQueries.history(tontine.id));
	const canManageCycles = has(TONTINE_PERMISSIONS.CYCLE_MANAGE);
	const canInvite = has(TONTINE_PERMISSIONS.MEMBER_MANAGE);
	const isDraft = tontine.status === "draft";
	const params = { tontineId: tontine.id };

	if (membersQuery.isError || historyQuery.isError) {
		return (
			<ErrorState
				onRetry={() => {
					void membersQuery.refetch();
					void historyQuery.refetch();
				}}
			/>
		);
	}
	if (membersQuery.isPending || historyQuery.isPending) {
		return <Skeleton className="h-72 rounded-2xl" />;
	}

	const active = membersQuery.data.filter(({ status }) => status === "active");
	const ready = historyQuery.data.find(({ status }) => status === "pending");
	const title = ready
		? m.cycles_pending_title({ number: ready.cycleNumber })
		: !isDraft
			? m.cycles_no_active_cycle_title()
			: canInvite
				? m.overview_draft_title()
				: m.overview_draft_waiting();

	return (
		<HeroPanel
			seats={active.map(({ id, name }) => ({
				id,
				name: name ?? m.deleted_account_name(),
				state: "done",
			}))}
			ringLabel={
				<>
					<span className="text-sm text-brand-muted">
						{m.tontine_tab_members()}
					</span>
					<span className="text-xl font-semibold tabular-nums">
						{active.length}
					</span>
				</>
			}
		>
			<div className="flex flex-col gap-1">
				<h3 className="text-xl font-semibold">{title}</h3>
				{isDraft && canInvite && !ready ? (
					<p className="text-brand-muted">{m.overview_draft_description()}</p>
				) : null}
			</div>
			{isDraft && canInvite && !ready ? (
				<InviteLinkField tontineId={tontine.id} />
			) : null}
			{canManageCycles ? (
				<div className="flex flex-wrap gap-2">
					{ready || active.length >= MINIMUM_MEMBERS ? (
						<Button asChild>
							<Link to="/app/tontines/$tontineId/cycles" params={params}>
								{ready
									? m.overview_open_cycle_cta()
									: m.overview_prepare_cycle_cta()}
							</Link>
						</Button>
					) : (
						<Button asChild>
							<Link to="/app/tontines/$tontineId/members" params={params}>
								{m.overview_members_cta()}
							</Link>
						</Button>
					)}
				</div>
			) : null}
		</HeroPanel>
	);
}
