import {
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Section } from "#/components/layout/section.tsx";
import { CONTRIBUTION_METHOD_LABEL } from "#/components/tontine/contribution-method-picker.tsx";
import { MemberName } from "#/components/tontine/member-identity.tsx";
import { MyPayments } from "#/components/tontine/my-payments.tsx";
import { ContributionStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import { Checkbox } from "#/components/ui/checkbox.tsx";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import { QueryState } from "#/components/ui/query-state.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table.tsx";
import { TableSkeleton } from "#/components/ui/table-skeleton.tsx";
import {
	approveContribution,
	type Contribution,
	contributionQueries,
	rejectContribution,
} from "#/features/contributions/api";
import { tontineQueries } from "#/features/tontines/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { formatDate } from "#/lib/format";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/contributions",
)({
	component: ContributionsPage,
});

function ContributionsPage() {
	const { tontineId } = Route.useParams();
	const { has } = useTontineRole();
	const canValidate = has(TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE);
	const queryClient = useQueryClient();
	const { session } = Route.useRouteContext();
	const { data: tontine } = useQuery(tontineQueries.detail(tontineId));
	const historyQuery = useQuery(contributionQueries.mine(tontineId));

	async function invalidateContributionQueries() {
		await queryClient.invalidateQueries({ queryKey: ["tontine", tontineId] });
	}

	const currency = tontine?.currency ?? "XAF";

	return (
		<div className="flex flex-col gap-4">
			<h2 className="sr-only">{m.contributions_title()}</h2>

			<MyPayments
				tontineId={tontineId}
				userId={session.user.id}
				currency={currency}
			/>

			<PaymentHistory query={historyQuery} currency={currency} />

			{canValidate && (
				<ValidationQueue
					tontineId={tontineId}
					currency={currency}
					onMutate={invalidateContributionQueries}
				/>
			)}
		</div>
	);
}

const SHOWN_AT_FIRST = 10;

function PaymentHistory({
	query,
	currency,
}: {
	query: UseQueryResult<Contribution[]>;
	currency: string;
}) {
	const [expanded, setExpanded] = useState(false);
	if (query.data?.length === 0) return null;

	return (
		<Section title={m.contributions_history_title()}>
			<QueryState query={query} skeleton={<TableSkeleton rows={3} cols={4} />}>
				{(contributions) => {
					const shown = expanded
						? contributions
						: contributions.slice(0, SHOWN_AT_FIRST);
					return (
						<>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="whitespace-normal">
											{m.contributions_table_method()}
										</TableHead>
										<TableHead>{m.contributions_table_amount()}</TableHead>
										<TableHead>{m.contributions_table_status()}</TableHead>
										<TableHead className="hidden sm:table-cell">
											{m.contributions_table_date()}
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{shown.map((contribution) => (
										<TableRow key={contribution.id}>
											<TableCell className="whitespace-normal">
												{CONTRIBUTION_METHOD_LABEL[contribution.method]()}
												<span className="block text-xs text-muted-foreground sm:hidden">
													{formatDate(contribution.submittedAt)}
												</span>
											</TableCell>
											<TableCell>
												<Amount
													value={contribution.amount}
													currency={currency}
												/>
											</TableCell>
											<TableCell className="whitespace-normal break-words">
												<ContributionStatusBadge status={contribution.status} />
												{contribution.status === "rejected" &&
													contribution.rejectionReason && (
														<p className="mt-1 text-xs text-muted-foreground">
															{m.contributions_rejection_reason_label({
																reason: contribution.rejectionReason,
															})}
														</p>
													)}
											</TableCell>
											<TableCell className="hidden sm:table-cell">
												{formatDate(contribution.submittedAt)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
							{shown.length < contributions.length && (
								<Button
									variant="outline"
									size="sm"
									className="self-start"
									onClick={() => setExpanded(true)}
								>
									{m.show_more({ count: contributions.length - shown.length })}
								</Button>
							)}
						</>
					);
				}}
			</QueryState>
		</Section>
	);
}

function ValidationQueue({
	tontineId,
	currency,
	onMutate,
}: {
	tontineId: string;
	currency: string;
	onMutate: () => Promise<void>;
}) {
	const pendingQuery = useQuery(contributionQueries.pending(tontineId));
	const pending = pendingQuery.data;
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [rejectTarget, setRejectTarget] = useState<string | null>(null);
	const [rejectReason, setRejectReason] = useState("");

	const approveMutation = useMutation({
		mutationFn: (contributionId: string) =>
			approveContribution(tontineId, contributionId),
		onSuccess: onMutate,
		onError: () => {
			toast.error(m.validation_approve_error());
		},
	});

	const rejectMutation = useMutation({
		mutationFn: ({ id, reason }: { id: string; reason: string }) =>
			rejectContribution(tontineId, id, reason),
		onSuccess: async () => {
			await onMutate();
			setRejectTarget(null);
			setRejectReason("");
		},
		onError: () => {
			toast.error(m.validation_reject_error());
		},
	});

	// Was a bare Promise.all outside useMutation: a failure was swallowed
	// entirely, and the trigger had no pending state so it double-submitted.
	const bulkApproveMutation = useMutation({
		mutationFn: () =>
			Promise.all(
				Array.from(selected).map((id) => approveContribution(tontineId, id)),
			),
		onSuccess: async () => {
			setSelected(new Set());
			await onMutate();
		},
		onError: () => {
			toast.error(m.validation_approve_error());
		},
	});

	if (!pending) {
		return (
			<Section title={m.validation_queue_title()}>
				{pendingQuery.isError ? (
					<ErrorState
						className="p-0"
						onRetry={() => void pendingQuery.refetch()}
					/>
				) : (
					<TableSkeleton rows={3} cols={4} />
				)}
			</Section>
		);
	}
	if (pending.length === 0) return null;

	return (
		<Section
			title={m.validation_queue_title()}
			actions={
				selected.size > 0 && (
					<Button
						size="sm"
						variant="outline"
						disabled={bulkApproveMutation.isPending}
						onClick={() => bulkApproveMutation.mutate()}
					>
						{m.validation_bulk_approve_cta()} ({selected.size})
					</Button>
				)
			}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-8" />
						<TableHead>{m.validation_table_member()}</TableHead>
						<TableHead className="hidden md:table-cell">
							{m.contributions_table_method()}
						</TableHead>
						<TableHead className="hidden md:table-cell">
							{m.contributions_table_amount()}
						</TableHead>
						<TableHead className="hidden md:table-cell">
							{m.validation_table_timestamp()}
						</TableHead>
						<TableHead />
					</TableRow>
				</TableHeader>
				<TableBody>
					{pending.map((contribution) => (
						<TableRow key={contribution.id}>
							<TableCell>
								<Checkbox
									aria-label={m.validation_select_label({
										name: contribution.participantName,
									})}
									checked={selected.has(contribution.id)}
									onCheckedChange={(checked) => {
										setSelected((prev) => {
											const next = new Set(prev);
											if (checked) {
												next.add(contribution.id);
											} else {
												next.delete(contribution.id);
											}
											return next;
										});
									}}
								/>
							</TableCell>
							<TableCell>
								<MemberName
									name={contribution.participantName}
									detail={
										<span className="flex flex-col md:hidden">
											<Amount value={contribution.amount} currency={currency} />
											<span>
												{CONTRIBUTION_METHOD_LABEL[contribution.method]()}
											</span>
											<span>{formatDate(contribution.submittedAt)}</span>
										</span>
									}
								/>
							</TableCell>
							<TableCell className="hidden md:table-cell">
								{CONTRIBUTION_METHOD_LABEL[contribution.method]()}
							</TableCell>
							<TableCell className="hidden md:table-cell">
								<Amount value={contribution.amount} currency={currency} />
							</TableCell>
							<TableCell className="hidden md:table-cell">
								{formatDate(contribution.submittedAt)}
							</TableCell>
							<TableCell>
								<div className="flex flex-col justify-end gap-2 sm:flex-row">
									<Button
										size="sm"
										variant="outline"
										disabled={approveMutation.isPending}
										onClick={() => approveMutation.mutate(contribution.id)}
									>
										{m.validation_approve_cta()}
									</Button>
									<Button
										size="sm"
										variant="ghost"
										onClick={() => setRejectTarget(contribution.id)}
									>
										{m.validation_reject_cta()}
									</Button>
								</div>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>

			<Dialog
				open={rejectTarget !== null}
				onOpenChange={(open) => {
					if (open) return;
					setRejectTarget(null);
					setRejectReason("");
				}}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>{m.validation_reject_dialog_title()}</DialogTitle>
					</DialogHeader>
					<div className="flex flex-col gap-2">
						<Label htmlFor="reject-reason">
							{m.validation_reject_reason_label()}
						</Label>
						<Input
							id="reject-reason"
							value={rejectReason}
							onChange={(event) => setRejectReason(event.target.value)}
						/>
					</div>
					<DialogFooter>
						<Button
							onClick={() =>
								rejectTarget &&
								rejectMutation.mutate({
									id: rejectTarget,
									reason: rejectReason,
								})
							}
							disabled={!rejectReason.trim() || rejectMutation.isPending}
						>
							{m.validation_reject_cta()}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</Section>
	);
}
