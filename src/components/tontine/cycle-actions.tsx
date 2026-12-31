import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Section } from "#/components/layout/section.tsx";
import { MoneyList, MoneyListItem } from "#/components/tontine/money-list.tsx";
import { Alert } from "#/components/ui/alert.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog.tsx";
import {
	type Cycle,
	completeCycle,
	completeTurn,
	cycleQueries,
	recordPayout,
	startTurn,
	type Turn,
} from "#/features/cycles/api";
import { nextStep } from "#/features/cycles/next-step";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { m } from "#/paraglide/messages";

interface TontineMoney {
	tontineId: string;
	currency: string;
}

/** Runs an action, then refreshes everything shown about the tontine. */
function useTontineAction<Input = void>(
	tontineId: string,
	action: (input: Input) => Promise<void>,
	onDone?: () => void,
) {
	const queryClient = useQueryClient();
	const refresh = () =>
		queryClient.invalidateQueries({ queryKey: ["tontine", tontineId] });
	return useMutation({
		mutationFn: action,
		onSuccess: async () => {
			await refresh();
			onDone?.();
		},
		onError: () => {
			// Most often someone else just did it, so show the current state.
			void refresh();
			toast.error(m.cycles_action_error());
		},
	});
}

/** The one action that moves the cycle forward, for those allowed to do it. */
export function NextStepButton({
	tontineId,
	currency,
	cycle,
	turns,
}: TontineMoney & { cycle: Cycle; turns: Turn[] }) {
	const { has } = useTontineRole();
	const start = useTontineAction(tontineId, startTurn);
	const finish = useTontineAction(tontineId, completeCycle);
	const step = nextStep(turns);

	if (step?.type === "complete-turn") {
		return has(TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE) ? (
			<CompleteTurnDialog
				key={step.turn.id}
				tontineId={tontineId}
				currency={currency}
				turn={step.turn}
			/>
		) : null;
	}
	if (!step || !has(TONTINE_PERMISSIONS.CYCLE_MANAGE)) return null;
	if (step.type === "start-turn") {
		return (
			<Button
				disabled={start.isPending}
				onClick={() => start.mutate(step.turn.id)}
			>
				{m.turn_start_cta({ number: step.turn.turnNumber })}
			</Button>
		);
	}
	return (
		<Button disabled={finish.isPending} onClick={() => finish.mutate(cycle.id)}>
			{m.cycles_complete_cta()}
		</Button>
	);
}

function CompleteTurnDialog({
	tontineId,
	currency,
	turn,
}: TontineMoney & { turn: Turn }) {
	const [open, setOpen] = useState(false);
	const outstanding = useQuery(cycleQueries.outstanding(tontineId));
	const complete = useTontineAction(tontineId, completeTurn, () =>
		setOpen(false),
	);
	const missing = outstanding.data?.payments.filter(
		(payment) => payment.turnId === turn.id,
	);

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				// Someone may have paid since the page was opened.
				if (next) void outstanding.refetch();
				setOpen(next);
			}}
		>
			<DialogTrigger asChild>
				<Button>{m.turn_complete_cta({ number: turn.turnNumber })}</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>
						{m.turn_complete_dialog_title({ number: turn.turnNumber })}
					</DialogTitle>
					<DialogDescription>
						{missing?.length === 0
							? m.turn_complete_all_paid()
							: m.turn_complete_irreversible()}
					</DialogDescription>
				</DialogHeader>
				{outstanding.isError && (
					<Alert variant="destructive">{m.turn_complete_check_error()}</Alert>
				)}
				{missing && missing.length > 0 && (
					<Alert variant="warning">
						<p className="font-medium">{m.turn_complete_missing_title()}</p>
						<ul className="my-2 flex max-h-60 flex-col gap-1 overflow-y-auto">
							{missing.map((payment) => (
								<li
									key={payment.participantId}
									className="flex justify-between gap-4"
								>
									<span>
										{payment.submitted
											? m.turn_complete_missing_submitted({
													name: payment.name,
												})
											: payment.name}
									</span>
									<Amount value={payment.amount} currency={currency} />
								</li>
							))}
						</ul>
						<p>{m.turn_complete_missing_consequence()}</p>
					</Alert>
				)}
				<DialogFooter>
					<Button
						variant={missing?.length ? "destructive" : "default"}
						disabled={!missing || outstanding.isFetching || complete.isPending}
						onClick={() => complete.mutate(turn.id)}
					>
						{missing?.length
							? m.turn_complete_anyway_cta()
							: m.turn_complete_confirm_cta()}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/** Payouts to hand over and debts to collect, in every cycle. */
export function OutstandingMoney({
	tontineId,
	currency,
	currentCycleNumber,
}: TontineMoney & {
	/** Given where "My turn" already shows a member their pot in this cycle. */
	currentCycleNumber?: number;
}) {
	const { has } = useTontineRole();
	const canPayOut = has(TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE);
	const { data } = useQuery(cycleQueries.outstanding(tontineId));
	const payOut = useTontineAction(tontineId, recordPayout);

	// Members only get their own items, and "To pay" already lists their debts.
	const payouts = (data?.payouts ?? []).filter(
		({ cycleNumber }) => canPayOut || cycleNumber !== currentCycleNumber,
	);
	const debts = canPayOut
		? (data?.payments.filter((payment) => payment.overdue) ?? [])
		: [];

	if (payouts.length === 0 && debts.length === 0) return null;

	return (
		<div className="grid items-start gap-4 lg:grid-cols-2 [&>:only-child]:col-span-full">
			{payouts.length > 0 && (
				<Section title={canPayOut ? m.payouts_title() : m.payouts_mine_title()}>
					<MoneyList>
						{payouts.map((payout) => (
							<MoneyListItem
								key={payout.turnId}
								title={payout.name}
								detail={m.turn_of_cycle({
									turn: payout.turnNumber,
									cycle: payout.cycleNumber,
								})}
								amount={payout.amount}
								currency={currency}
								action={
									canPayOut && (
										<Button
											size="sm"
											variant="outline"
											disabled={payOut.isPending}
											onClick={() =>
												payOut.mutate({
													turnId: payout.turnId,
													amount: payout.amount,
												})
											}
										>
											{m.payouts_record_cta()}
										</Button>
									)
								}
							/>
						))}
					</MoneyList>
				</Section>
			)}
			{debts.length > 0 && (
				<Section title={m.debts_title()}>
					<MoneyList>
						{debts.map((debt) => (
							<MoneyListItem
								key={`${debt.turnId}-${debt.participantId}`}
								title={debt.name}
								detail={m.turn_of_cycle({
									turn: debt.turnNumber,
									cycle: debt.cycleNumber,
								})}
								amount={debt.amount}
								currency={currency}
							/>
						))}
					</MoneyList>
				</Section>
			)}
		</div>
	);
}
