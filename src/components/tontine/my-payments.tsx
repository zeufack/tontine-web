import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleCheckIcon } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Section } from "#/components/layout/section.tsx";
import { ContributionMethodPicker } from "#/components/tontine/contribution-method-picker.tsx";
import { MoneyList, MoneyListItem } from "#/components/tontine/money-list.tsx";
import { Badge } from "#/components/ui/badge.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/components/ui/form.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { recordContribution } from "#/features/contributions/api";
import { cycleQueries, type Outstanding } from "#/features/cycles/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { contributionMethodSchema } from "#/lib/mock-data/schemas";
import { m } from "#/paraglide/messages";

const recordFormSchema = z.object({
	method: contributionMethodSchema,
	amount: z.coerce.number<string | number>().positive(m.validation_required()),
	notes: z.string().optional(),
});
// The amount input holds text until the schema converts it on submit.
type RecordFormInput = z.input<typeof recordFormSchema>;
type RecordFormValues = z.output<typeof recordFormSchema>;

type Payment = Outstanding["payments"][number];

/** What the signed-in member still has to pay, and the form to report it. */
export function MyPayments({
	tontineId,
	userId,
	currency,
	hideWhenPaid = false,
	className,
}: {
	tontineId: string;
	userId: string;
	currency: string;
	/** Between cycles there is nothing to say to someone who owes nothing. */
	hideWhenPaid?: boolean;
	className?: string;
}) {
	const { has } = useTontineRole();
	const isOrganiser = has(TONTINE_PERMISSIONS.CYCLE_MANAGE);
	const queryClient = useQueryClient();
	const [paying, setPaying] = useState<Payment | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);
	const outstandingQuery = useQuery(cycleQueries.outstanding(tontineId));

	const form = useForm<RecordFormInput, unknown, RecordFormValues>({
		resolver: zodResolver(recordFormSchema),
		values: { method: "mobile_money", amount: paying?.amount ?? 0, notes: "" },
	});

	const recordMutation = useMutation({
		mutationFn: recordContribution,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: ["tontine", tontineId] });
			form.reset();
			setDialogOpen(false);
			toast.success(m.contributions_record_success());
		},
		onError: () => {
			toast.error(m.contributions_record_error());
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

	if (outstandingQuery.isError) {
		return (
			<Section title={m.contributions_due_title()} className={className}>
				<ErrorState
					className="p-0"
					onRetry={() => void outstandingQuery.refetch()}
				/>
			</Section>
		);
	}
	if (outstandingQuery.isPending) {
		return hideWhenPaid ? null : (
			<Section title={m.contributions_due_title()} className={className}>
				<Skeleton className="h-8" />
			</Section>
		);
	}
	const myPayments = outstandingQuery.data.payments.filter(
		(payment) => payment.userId === userId,
	);
	if (hideWhenPaid && myPayments.length === 0) return null;
	const nextToPay = myPayments.find((payment) => !payment.submitted);

	return (
		<Section title={m.contributions_due_title()} className={className}>
			{myPayments.length === 0 ? (
				<p className="flex items-center gap-2 text-sm text-muted-foreground">
					<CircleCheckIcon className="size-5 text-success" />
					{m.contributions_nothing_due()}
				</p>
			) : (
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
							detail={payment.submitted && m.contributions_awaiting_approval()}
							amount={payment.amount}
							currency={currency}
							action={
								!payment.submitted && (
									<Button
										size="sm"
										variant={
											payment === nextToPay && !isOrganiser
												? "default"
												: "outline"
										}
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
		</Section>
	);
}
