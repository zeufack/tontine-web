import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Section } from "#/components/layout/section.tsx";
import {
	CONTRIBUTION_METHOD_LABEL,
	ContributionMethodPicker,
} from "#/components/tontine/contribution-method-picker.tsx";
import { MoneyList, MoneyListItem } from "#/components/tontine/money-list.tsx";
import { ContributionStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import { Checkbox } from "#/components/ui/checkbox.tsx";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog.tsx";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/components/ui/form.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table.tsx";
import {
	approveContribution,
	contributionQueries,
	recordContribution,
	rejectContribution,
} from "#/features/contributions/api";
import { cycleQueries, type Outstanding } from "#/features/cycles/api";
import { tontineQueries } from "#/features/tontines/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { formatDate } from "#/lib/format";
import { contributionMethodSchema } from "#/lib/mock-data/schemas";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/contributions",
)({
	component: ContributionsPage,
});

const recordFormSchema = z.object({
	method: contributionMethodSchema,
	amount: z.coerce.number<string | number>().positive(m.validation_required()),
	notes: z.string().optional(),
});
// The amount input holds text until the schema converts it on submit.
type RecordFormInput = z.input<typeof recordFormSchema>;
type RecordFormValues = z.output<typeof recordFormSchema>;

type Payment = Outstanding["payments"][number];

function ContributionsPage() {
	const { tontineId } = Route.useParams();
	const { has } = useTontineRole();
	const canValidate = has(TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE);
	const queryClient = useQueryClient();
	const { session } = Route.useRouteContext();
	const [paying, setPaying] = useState<Payment | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const { data: tontine } = useQuery(tontineQueries.detail(tontineId));
	const { data: outstanding } = useQuery(cycleQueries.outstanding(tontineId));
	const myPayments = outstanding?.payments.filter(
		(payment) => payment.userId === session.user.id,
	);
	const { data: myContributions } = useQuery(
		contributionQueries.mine(tontineId),
	);

	const form = useForm<RecordFormInput, unknown, RecordFormValues>({
		resolver: zodResolver(recordFormSchema),
		values: { method: "mobile_money", amount: paying?.amount ?? 0, notes: "" },
	});

	async function invalidateContributionQueries() {
		await queryClient.invalidateQueries({ queryKey: ["tontine", tontineId] });
	}

	const recordMutation = useMutation({
		mutationFn: recordContribution,
		onSuccess: async () => {
			await invalidateContributionQueries();
			form.reset();
			setDialogOpen(false);
			toast.success(m.contributions_record_success());
		},
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.contributions_record_error(),
			);
		},
	});

	function onSubmit(values: RecordFormValues) {
		if (!paying) return;
		recordMutation.mutate({
			turnId: paying.turnId,
			participantId: paying.participantId,
			amount: values.amount,
			method: values.method,
			notes: values.notes || undefined,
		});
	}

	const currency = tontine?.currency ?? "XAF";

	return (
		<div className="flex flex-col gap-8">
			<PageHeader as="h2" title={m.contributions_title()} />

			{myPayments && myPayments.length > 0 && (
				<Section title={m.contributions_due_title()}>
					<MoneyList>
						{myPayments.map((payment) => (
							<MoneyListItem
								key={payment.turnId}
								title={
									<span className="flex flex-wrap items-center gap-2">
										{m.turn_of_cycle({
											turn: payment.turnNumber,
											cycle: payment.cycleNumber,
										})}
										{payment.overdue && (
											<Badge variant="warning">
												{m.contributions_overdue_badge()}
											</Badge>
										)}
									</span>
								}
								detail={
									payment.submitted && m.contributions_awaiting_approval()
								}
								amount={payment.amount}
								currency={currency}
								action={
									!payment.submitted && (
										<Button
											size="sm"
											onClick={() => {
												setPaying(payment);
												setDialogOpen(true);
											}}
										>
											{m.contributions_record_cta()}
										</Button>
									)
								}
							/>
						))}
					</MoneyList>
				</Section>
			)}

			<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>{m.contributions_dialog_title()}</DialogTitle>
					</DialogHeader>
					<Form {...form}>
						<form
							onSubmit={form.handleSubmit(onSubmit)}
							className="flex flex-col gap-4"
						>
							<FormField
								control={form.control}
								name="method"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{m.contributions_method_label()}</FormLabel>
										<FormControl>
											<ContributionMethodPicker
												value={field.value}
												onChange={field.onChange}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="amount"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{m.contributions_amount_label()}</FormLabel>
										<FormControl>
											<Input type="number" min="0" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="notes"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{m.contributions_notes_label()}</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<DialogFooter>
								<Button type="submit" disabled={recordMutation.isPending}>
									{m.contributions_submit_cta()}
								</Button>
							</DialogFooter>
						</form>
					</Form>
				</DialogContent>
			</Dialog>

			<Section title={m.contributions_history_title()}>
				{!myContributions || myContributions.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						{m.contributions_history_empty()}
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{m.contributions_table_method()}</TableHead>
								<TableHead>{m.contributions_table_amount()}</TableHead>
								<TableHead>{m.contributions_table_status()}</TableHead>
								<TableHead>{m.contributions_table_date()}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{myContributions.map((contribution) => (
								<TableRow key={contribution.id}>
									<TableCell>
										{CONTRIBUTION_METHOD_LABEL[contribution.method]()}
									</TableCell>
									<TableCell>
										<Amount value={contribution.amount} currency={currency} />
									</TableCell>
									<TableCell>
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
									<TableCell>{formatDate(contribution.submittedAt)}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</Section>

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

function ValidationQueue({
	tontineId,
	currency,
	onMutate,
}: {
	tontineId: string;
	currency: string;
	onMutate: () => Promise<void>;
}) {
	const { data: pending } = useQuery(contributionQueries.pending(tontineId));
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [rejectTarget, setRejectTarget] = useState<string | null>(null);
	const [rejectReason, setRejectReason] = useState("");

	const approveMutation = useMutation({
		mutationFn: (contributionId: string) =>
			approveContribution(tontineId, contributionId),
		onSuccess: onMutate,
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.validation_approve_error(),
			);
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
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.validation_reject_error(),
			);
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
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.validation_approve_error(),
			);
		},
	});

	if (!pending) return null;

	return (
		<Section
			separated
			title={m.validation_queue_title()}
			actions={
				<>
					{selected.size > 0 && (
						<Button
							size="sm"
							variant="outline"
							disabled={bulkApproveMutation.isPending}
							onClick={() => bulkApproveMutation.mutate()}
						>
							{m.validation_bulk_approve_cta()} ({selected.size})
						</Button>
					)}
				</>
			}
		>
			{pending.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					{m.validation_queue_empty()}
				</p>
			) : (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-8" />
							<TableHead>{m.validation_table_member()}</TableHead>
							<TableHead>{m.contributions_table_method()}</TableHead>
							<TableHead>{m.contributions_table_amount()}</TableHead>
							<TableHead>{m.validation_table_timestamp()}</TableHead>
							<TableHead />
						</TableRow>
					</TableHeader>
					<TableBody>
						{pending.map((contribution) => (
							<TableRow key={contribution.id}>
								<TableCell>
									<Checkbox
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
								<TableCell>{contribution.participantName}</TableCell>
								<TableCell>
									{CONTRIBUTION_METHOD_LABEL[contribution.method]()}
								</TableCell>
								<TableCell>
									<Amount value={contribution.amount} currency={currency} />
								</TableCell>
								<TableCell>{formatDate(contribution.submittedAt)}</TableCell>
								<TableCell>
									<div className="flex gap-2">
										<Button
											size="sm"
											disabled={approveMutation.isPending}
											onClick={() => approveMutation.mutate(contribution.id)}
										>
											{m.validation_approve_cta()}
										</Button>
										<Button
											size="sm"
											variant="outline"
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
			)}

			<Dialog
				open={rejectTarget !== null}
				onOpenChange={(open) => {
					if (!open) setRejectTarget(null);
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
