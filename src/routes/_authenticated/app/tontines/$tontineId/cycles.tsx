import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Section } from "#/components/layout/section.tsx";
import {
	NextStepButton,
	OutstandingMoney,
} from "#/components/tontine/cycle-actions.tsx";
import { CycleStatusBadge } from "#/components/tontine/status-badges.tsx";
import { StrategyExplainer } from "#/components/tontine/strategy-explainer.tsx";
import { TurnSchedule } from "#/components/tontine/turn-schedule.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog.tsx";
import { EmptyState } from "#/components/ui/empty-state.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table.tsx";
import {
	type Cycle,
	createCycle,
	cycleQueries,
	startCycle,
	type Turn,
} from "#/features/cycles/api";
import { tontineQueries } from "#/features/tontines/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import type { PayoutStrategy } from "#/lib/mock-data/schemas";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/cycles",
)({
	component: CyclesPage,
});

function CyclesPage() {
	const { tontineId } = Route.useParams();
	// Create/start cycles: the backend requires `cycle:manage`.
	const { has } = useTontineRole();
	const canManageCycles = has(TONTINE_PERMISSIONS.CYCLE_MANAGE);
	const queryClient = useQueryClient();

	const tontineQuery = useQuery(tontineQueries.detail(tontineId));
	const currentQuery = useQuery(cycleQueries.current(tontineId));
	const historyQuery = useQuery(cycleQueries.history(tontineId));
	const outstandingQuery = useQuery(cycleQueries.outstanding(tontineId));
	const queries = [tontineQuery, currentQuery, historyQuery, outstandingQuery];
	const tontine = tontineQuery.data;
	const currentCycle = currentQuery.data;
	const cycleHistory = historyQuery.data;

	async function invalidateCycles() {
		await Promise.all([
			queryClient.invalidateQueries({
				queryKey: ["tontine", tontineId, "cycle"],
			}),
			queryClient.invalidateQueries({
				queryKey: ["tontine", tontineId, "cycles"],
			}),
		]);
	}

	const startMutation = useMutation({
		mutationFn: startCycle,
		onSuccess: async () => {
			await invalidateCycles();
			toast.success(m.cycles_start_success());
		},
		onError: () => {
			toast.error(m.cycles_start_error());
		},
	});

	if (queries.some(({ isError }) => isError)) {
		return (
			<ErrorState
				onRetry={() => {
					for (const query of queries) {
						if (query.isError) void query.refetch();
					}
				}}
			/>
		);
	}
	if (!tontine || !currentCycle || !cycleHistory || !outstandingQuery.data) {
		return (
			<div className="flex flex-col gap-4">
				<Skeleton className="h-24" />
				<Skeleton className="h-48" />
			</div>
		);
	}

	const pendingCycle = cycleHistory.find((cycle) => cycle.status === "pending");

	const pastCycles = cycleHistory.filter(
		({ status }) => status === "completed" || status === "cancelled",
	);

	return (
		<div className="flex flex-col gap-4">
			<h2 className="sr-only">{m.cycles_title()}</h2>

			{currentCycle.cycle ? (
				<CurrentCycleSection
					tontineId={tontineId}
					cycle={currentCycle.cycle}
					turns={currentCycle.turns}
					currency={tontine.currency}
					strategy={tontine.payoutStrategy}
				/>
			) : pendingCycle ? (
				<Section
					title={m.cycles_pending_title({ number: pendingCycle.cycleNumber })}
				>
					<p className="text-sm text-muted-foreground">
						{m.cycles_pending_description()}
					</p>
					{canManageCycles && (
						<Button
							className="self-start"
							disabled={startMutation.isPending}
							onClick={() => startMutation.mutate(pendingCycle.id)}
						>
							{m.cycles_start_cta()}
						</Button>
					)}
				</Section>
			) : (
				<EmptyState
					title={m.cycles_no_active_cycle_title()}
					description={m.cycles_no_active_cycle_description()}
					action={
						canManageCycles ? (
							<CreateCycleDialog
								tontineId={tontineId}
								onCreated={invalidateCycles}
							/>
						) : undefined
					}
				/>
			)}

			<OutstandingMoney tontineId={tontineId} currency={tontine.currency} />

			{pastCycles.length > 0 && (
				<Section title={m.cycles_history_title()}>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{m.cycles_table_number()}</TableHead>
								<TableHead>{m.cycles_table_status()}</TableHead>
								<TableHead>{m.cycles_table_total_contributed()}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{pastCycles.map((historyCycle) => (
								<TableRow key={historyCycle.id}>
									<TableCell>{historyCycle.cycleNumber}</TableCell>
									<TableCell>
										<CycleStatusBadge status={historyCycle.status} />
									</TableCell>
									<TableCell>
										<Amount
											value={historyCycle.totalContributions}
											currency={tontine.currency}
										/>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</Section>
			)}
		</div>
	);
}

function CreateCycleDialog({
	tontineId,
	onCreated,
}: {
	tontineId: string;
	onCreated: () => Promise<void>;
}) {
	const [open, setOpen] = useState(false);
	const [startDate, setStartDate] = useState(() =>
		new Date().toISOString().slice(0, 10),
	);

	const createMutation = useMutation({
		mutationFn: () => createCycle({ tontineId, startDate }),
		onSuccess: async () => {
			await onCreated();
			setOpen(false);
			toast.success(m.cycles_create_success());
		},
		onError: () => {
			toast.error(m.cycles_create_error());
		},
	});

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button size="sm">{m.cycles_create_cta()}</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{m.cycles_create_dialog_title()}</DialogTitle>
				</DialogHeader>
				<div className="flex flex-col gap-2">
					<Label htmlFor="cycle-start-date">
						{m.cycles_start_date_label()}
					</Label>
					<Input
						id="cycle-start-date"
						type="date"
						value={startDate}
						onChange={(event) => setStartDate(event.target.value)}
					/>
				</div>
				<DialogFooter>
					<Button
						disabled={!startDate || createMutation.isPending}
						onClick={() => createMutation.mutate()}
					>
						{m.cycles_create_submit_cta()}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function CurrentCycleSection({
	tontineId,
	cycle,
	turns,
	currency,
	strategy,
}: {
	tontineId: string;
	cycle: Cycle;
	turns: Turn[];
	currency: string;
	strategy: PayoutStrategy;
}) {
	return (
		<Section
			title={m.cycles_current_cycle_label({ number: cycle.cycleNumber })}
			actions={
				<NextStepButton
					tontineId={tontineId}
					currency={currency}
					cycle={cycle}
					turns={turns}
				/>
			}
		>
			<StrategyExplainer strategy={strategy} />
			<TurnSchedule turns={turns} currency={currency} />
		</Section>
	);
}
