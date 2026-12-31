import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRightIcon } from "lucide-react";

import {
	ParticipantStatusBadge,
	TontineStatusBadge,
} from "#/components/tontine/status-badges.tsx";
import { seatsOf, TurnRing } from "#/components/tontine/turn-ring.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { cycleQueries } from "#/features/cycles/api";
import { currentTurn } from "#/features/cycles/next-step";
import { potOf } from "#/features/cycles/pot";
import type { Tontine } from "#/features/tontines/api";
import { formatDate } from "#/lib/format";
import { m } from "#/paraglide/messages";

/** One tontine on the home page: whose turn it is and what you owe. */
export function TontineCard({
	tontine,
	userId,
}: {
	tontine: Tontine;
	userId: string;
}) {
	const { membershipStatus } = tontine;
	// Until approved, or while suspended, only the invitation can be opened.
	const isShutOut =
		membershipStatus === "pending" || membershipStatus === "suspended";
	const isActive = tontine.status === "active" && !isShutOut;
	const currentQuery = useQuery({
		...cycleQueries.current(tontine.id),
		enabled: isActive,
	});
	const { data: outstanding } = useQuery({
		...cycleQueries.outstanding(tontine.id),
		enabled: isActive,
	});
	const turns = currentQuery.data?.turns ?? [];
	const turn = currentTurn(turns);
	const due = (outstanding?.payments ?? [])
		.filter((payment) => payment.userId === userId && !payment.submitted)
		.reduce((total, payment) => total + payment.amount, 0);

	return (
		<Link
			to={
				isShutOut ? "/app/join/$tontineId" : "/app/tontines/$tontineId/overview"
			}
			params={{ tontineId: tontine.id }}
			className="group flex min-h-44 flex-col justify-between gap-4 rounded-2xl border bg-card p-5 shadow-soft outline-none transition-colors hover:border-brand focus-visible:ring-[3px] focus-visible:ring-ring/50"
		>
			<div className="flex items-start justify-between gap-4">
				<div className="flex min-w-0 flex-col gap-3">
					<div className="flex flex-wrap items-center gap-2">
						<h2 className="min-w-0 truncate font-semibold">{tontine.name}</h2>
						{isShutOut ? (
							<ParticipantStatusBadge status={membershipStatus} />
						) : isActive ? null : (
							<TontineStatusBadge status={tontine.status} />
						)}
					</div>
					{currentQuery.isLoading ? (
						<div className="flex flex-col gap-1">
							<Skeleton className="h-5 w-28" />
							<Skeleton className="h-7 w-36" />
							<Skeleton className="h-5 w-32" />
						</div>
					) : currentQuery.isError ? (
						<span className="text-sm text-muted-foreground">
							{m.dashboard_card_error()}
						</span>
					) : turn ? (
						<div className="flex flex-col">
							<span className="text-sm text-muted-foreground">
								{turn.userId === userId
									? m.panel_you_receive()
									: m.panel_receives({
											name: turn.participantName ?? m.deleted_account_name(),
										})}
							</span>
							<Amount
								value={potOf(turn, turns)}
								currency={tontine.currency}
								className="text-xl font-semibold tracking-tight"
							/>
							<span className="text-sm text-muted-foreground">
								{m.panel_scheduled({ date: formatDate(turn.scheduledDate) })}
							</span>
						</div>
					) : (
						<span className="text-sm text-muted-foreground">
							{tontine.participantCount === 1
								? m.dashboard_one_participant()
								: m.dashboard_participant_count({
										count: tontine.participantCount,
									})}
						</span>
					)}
				</div>
				{turn ? (
					<TurnRing
						seats={seatsOf(turns, turn.id)}
						initials={false}
						className="w-24"
					/>
				) : currentQuery.isLoading ? (
					<Skeleton className="size-24 shrink-0 rounded-full" />
				) : null}
			</div>
			<div className="flex items-center justify-between gap-4 border-t pt-4 text-sm">
				{due > 0 ? (
					<span className="flex items-center gap-2 font-medium">
						{m.contributions_due_title()}
						<Amount value={due} currency={tontine.currency} />
					</span>
				) : (
					<span className="text-muted-foreground">
						{outstanding && turn
							? m.contributions_nothing_due()
							: m.dashboard_open()}
					</span>
				)}
				<ChevronRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
			</div>
		</Link>
	);
}
