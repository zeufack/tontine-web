import { useQuery } from "@tanstack/react-query";

import { NextStepButton } from "#/components/tontine/cycle-actions.tsx";
import { HeroPanel } from "#/components/tontine/hero-panel.tsx";
import { seatsOf } from "#/components/tontine/turn-ring.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { type Cycle, cycleQueries, type Turn } from "#/features/cycles/api";
import { currentTurn } from "#/features/cycles/next-step";
import { potOf } from "#/features/cycles/pot";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { formatDate } from "#/lib/format";
import { m } from "#/paraglide/messages";

/** Whose turn it is, what they receive, and the button for the next step. */
export function CurrentTurnPanel({
	tontineId,
	userId,
	currency,
	cycle,
	turns,
	className,
}: {
	tontineId: string;
	userId: string;
	currency: string;
	cycle: Cycle;
	turns: Turn[];
	className?: string;
}) {
	const turn = currentTurn(turns);
	const action = (
		<NextStepButton
			tontineId={tontineId}
			currency={currency}
			cycle={cycle}
			turns={turns}
		/>
	);

	return (
		<HeroPanel
			className={className}
			seats={seatsOf(turns, turn?.id)}
			ringLabel={
				turn ? (
					<>
						<span className="text-sm text-brand-muted">
							{m.cycles_table_turn()}
						</span>
						<span className="text-xl font-semibold tabular-nums">
							{turn.turnNumber}/{turns.length}
						</span>
					</>
				) : null
			}
		>
			{turn ? (
				<>
					<div className="flex flex-col gap-1">
						<h3 className="text-lg font-medium">
							{turn.userId === userId
								? m.panel_you_receive()
								: m.panel_receives({
										name: turn.participantName ?? m.deleted_account_name(),
									})}
						</h3>
						<Amount
							value={potOf(turn, turns)}
							currency={currency}
							size="display"
							className="text-3xl"
						/>
						<p className="text-sm text-brand-muted">
							{m.panel_scheduled({ date: formatDate(turn.scheduledDate) })}
						</p>
					</div>
					{turn.status === "in_progress" ? (
						<PaymentProgress
							tontineId={tontineId}
							turnId={turn.id}
							total={turns.length}
						/>
					) : null}
				</>
			) : (
				<h3 className="text-xl font-semibold">{m.panel_all_turns_done()}</h3>
			)}
			{action}
		</HeroPanel>
	);
}

/** Only for organisers: other members don't see who has paid. */
function PaymentProgress({
	tontineId,
	turnId,
	total,
}: {
	tontineId: string;
	turnId: string;
	total: number;
}) {
	const { has } = useTontineRole();
	const { data } = useQuery(cycleQueries.outstanding(tontineId));
	if (!data || !has(TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE)) return null;

	const missing = data.payments.filter((p) => p.turnId === turnId).length;
	const paid = total - missing;
	return (
		<div className="flex w-full max-w-sm flex-col gap-2">
			<p className="text-sm">{m.panel_payments_received({ paid, total })}</p>
			<div
				aria-hidden
				className="h-2 overflow-hidden rounded-full bg-brand-raised"
			>
				<div
					className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
					style={{ width: `${(paid / total) * 100}%` }}
				/>
			</div>
		</div>
	);
}
