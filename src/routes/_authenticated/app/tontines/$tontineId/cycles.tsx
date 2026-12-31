import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "#/components/layout/page-header.tsx";
import { Section } from "#/components/layout/section.tsx";
import {
	NextStepButton,
	OutstandingMoney,
} from "#/components/tontine/cycle-actions.tsx";
import {
	BeneficiaryStatusBadge,
	CycleStatusBadge,
	TurnStatusBadge,
} from "#/components/tontine/status-badges.tsx";
import { StrategyExplainer } from "#/components/tontine/strategy-explainer.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card.tsx";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog.tsx";
import { EmptyState } from "#/components/ui/empty-state.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Progress } from "#/components/ui/progress.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { StatCard, StatGrid } from "#/components/ui/stat-card.tsx";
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
import { formatDate } from "#/lib/format";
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

	const { data: tontine } = useQuery(tontineQueries.detail(tontineId));
	const { data: currentCycle, isPending: isCurrentPending } = useQuery(
		cycleQueries.current(tontineId),
	);
	const { data: cycleHistory } = useQuery(cycleQueries.history(tontineId));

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
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.cycles_start_error(),
			);
		},
	});

	if (!tontine || isCurrentPending) {
		return (
			<div className="flex flex-col gap-4">
				<Skeleton className="h-24" />
				<Skeleton className="h-48" />
			</div>
		);
	}

	const pendingCycle = cycleHistory?.find(
		(cycle) => cycle.status === "pending",
	);

	return (
		<div className="flex flex-col gap-8">
			<div className="flex flex-col gap-3">
				<PageHeader as="h2" title={m.cycles_title()} />
				<StrategyExplainer strategy={tontine.payoutStrategy} />
			</div>

			<OutstandingMoney tontineId={tontineId} currency={tontine.currency} />

			{currentCycle?.cycle ? (
				<CurrentCycleSection
					tontineId={tontineId}
					cycle={currentCycle.cycle}
					turns={currentCycle.turns}
					currency={tontine.currency}
				/>
			) : pendingCycle ? (
				<Card>
					<CardHeader>
						<CardTitle>
							{m.cycles_pending_title({ number: pendingCycle.cycleNumber })}
						</CardTitle>
						<CardDescription>{m.cycles_pending_description()}</CardDescription>
					</CardHeader>
					{canManageCycles && (
						<CardContent>
							<Button
								disabled={startMutation.isPending}
								onClick={() => startMutation.mutate(pendingCycle.id)}
							>
								{m.cycles_start_cta()}
							</Button>
						</CardContent>
					)}
				</Card>
			) : (
				<EmptyState
					icon={CalendarClock}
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

			<Section separated title={m.cycles_history_title()}>
				{!cycleHistory || cycleHistory.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						{m.cycles_history_empty()}
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{m.cycles_table_number()}</TableHead>
								<TableHead>{m.cycles_table_status()}</TableHead>
								<TableHead>{m.cycles_table_total_contributed()}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{cycleHistory.map((historyCycle) => (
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
				)}
			</Section>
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
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.cycles_create_error(),
			);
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
					<DialogDescription>
						{m.cycles_create_dialog_description()}
					</DialogDescription>
				</DialogHeader>
				<Input
					type="date"
					value={startDate}
					onChange={(event) => setStartDate(event.target.value)}
				/>
				<DialogFooter>
					<Button
						disabled={createMutation.isPending}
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
}: {
	tontineId: string;
	cycle: Cycle;
	turns: Turn[];
	currency: string;
}) {
	const finished = turns.filter(
		({ status }) => status === "completed" || status === "skipped",
	).length;
	const completion = turns.length
		? Math.round((finished / turns.length) * 100)
		: 0;
	return (
		<div className="flex flex-col gap-6">
			<StatGrid className="sm:grid-cols-2 lg:grid-cols-2">
				<StatCard
					label={m.cycles_current_cycle_label({ number: cycle.cycleNumber })}
					value={<CycleStatusBadge status={cycle.status} />}
				/>
				<StatCard
					label={m.cycles_stats_completion_label()}
					value={`${completion}%`}
					hint={<Progress value={completion} />}
				/>
			</StatGrid>

			<Section
				title={m.cycles_schedule_title()}
				actions={
					<NextStepButton
						tontineId={tontineId}
						currency={currency}
						cycle={cycle}
						turns={turns}
					/>
				}
			>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>{m.cycles_table_turn()}</TableHead>
							<TableHead>{m.cycles_table_participant()}</TableHead>
							<TableHead>{m.cycles_table_scheduled_date()}</TableHead>
							<TableHead>{m.cycles_table_status()}</TableHead>
							<TableHead>{m.cycles_table_contribution()}</TableHead>
							<TableHead>{m.cycles_table_beneficiary_status()}</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{turns.map((turn) => (
							<TableRow key={turn.id}>
								<TableCell>{turn.turnNumber}</TableCell>
								<TableCell>{turn.participantName ?? "—"}</TableCell>
								<TableCell>{formatDate(turn.scheduledDate)}</TableCell>
								<TableCell>
									<TurnStatusBadge status={turn.status} />
								</TableCell>
								<TableCell>
									<Amount value={turn.contributionAmount} currency={currency} />
								</TableCell>
								<TableCell>
									{turn.beneficiaryStatus ? (
										<BeneficiaryStatusBadge status={turn.beneficiaryStatus} />
									) : (
										"—"
									)}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Section>
		</div>
	);
}
