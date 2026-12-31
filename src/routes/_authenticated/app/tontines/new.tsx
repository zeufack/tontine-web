import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import {
	FREQUENCY_LABEL,
	PAYOUT_ORDER_LABEL,
} from "#/components/tontine/labels.ts";
import { StrategyExplainer } from "#/components/tontine/strategy-explainer.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import { DetailList, DetailRow } from "#/components/ui/detail-list.tsx";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/components/ui/form.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
	RadioGroup,
	RadioGroupCardItem,
} from "#/components/ui/radio-group.tsx";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/components/ui/select.tsx";
import { Stepper } from "#/components/ui/stepper.tsx";
import { createTontine } from "#/features/tontines/api";
import {
	durationTypeSchema,
	payoutStrategySchema,
	tontineFrequencySchema,
} from "#/lib/mock-data/schemas";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_authenticated/app/tontines/new")({
	component: NewTontinePage,
});

const wizardSchema = z.object({
	name: z.string().min(1, m.validation_required()),
	currency: z.string().length(3),
	contributionAmount: z.coerce
		.number<string | number>()
		.positive(m.validation_required()),
	frequency: tontineFrequencySchema,
	durationType: durationTypeSchema,
	cycleCount: z.coerce
		.number<string | number>()
		.int(m.validation_required())
		.positive(m.validation_required())
		.optional(),
	goalAmount: z.coerce
		.number<string | number>()
		.positive(m.validation_required())
		.optional(),
	payoutStrategy: payoutStrategySchema,
});

// Number inputs hold text until the schema converts it on submit.
type WizardInput = z.input<typeof wizardSchema>;
type WizardValues = z.output<typeof wizardSchema>;

const STEP_FIELDS: Array<Array<keyof WizardValues>> = [
	[
		"name",
		"currency",
		"contributionAmount",
		"frequency",
		"durationType",
		"cycleCount",
		"goalAmount",
	],
	["payoutStrategy"],
	[],
];

function NewTontinePage() {
	const [step, setStep] = useState(0);
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const form = useForm<WizardInput, unknown, WizardValues>({
		resolver: zodResolver(wizardSchema),
		defaultValues: {
			name: "",
			currency: "XAF",
			contributionAmount: "",
			frequency: "monthly",
			durationType: "fixed_cycles",
			cycleCount: 1,
			payoutStrategy: "rotating",
		},
	});

	const createMutation = useMutation({
		mutationFn: createTontine,
		onSuccess: async (tontine) => {
			await queryClient.invalidateQueries({ queryKey: ["tontines", "mine"] });
			await navigate({
				to: "/app/tontines/$tontineId/overview",
				params: { tontineId: tontine.id },
			});
		},
		onError: () => {
			// Without this the submit button simply re-enabled and nothing else
			// happened — a silent failure at the very end of a multi-step wizard.
			toast.error(m.wizard_create_error());
		},
	});

	const steps = [
		m.wizard_step_basics(),
		m.wizard_step_strategy(),
		m.wizard_step_review(),
	];

	const durationType = form.watch("durationType");

	async function goNext() {
		const valid = await form.trigger(STEP_FIELDS[step]);
		if (valid) setStep((s) => Math.min(s + 1, steps.length - 1));
	}

	function goBack() {
		setStep((s) => Math.max(s - 1, 0));
	}

	function onSubmit(values: WizardValues) {
		createMutation.mutate({
			name: values.name,
			currency: values.currency,
			contributionAmount: values.contributionAmount,
			frequency: values.frequency,
			payoutStrategy: values.payoutStrategy,
			durationType: values.durationType,
			cycleCount: values.cycleCount,
			goalAmount: values.goalAmount,
		});
	}

	return (
		<PageContainer width="narrow">
			<PageHeader title={m.dashboard_empty_cta()} />
			<Stepper
				steps={steps}
				currentStep={step}
				mobileLabel={m.wizard_step_progress({
					current: step + 1,
					total: steps.length,
				})}
			/>
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-soft"
				>
					{step === 0 && (
						<div className="flex flex-col gap-4">
							<FormField
								control={form.control}
								name="name"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{m.wizard_name_label()}</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<div className="grid grid-cols-2 gap-4">
								<FormField
									control={form.control}
									name="currency"
									render={({ field }) => (
										<FormItem>
											<FormLabel>{m.wizard_currency_label()}</FormLabel>
											<Select
												value={field.value}
												onValueChange={field.onChange}
											>
												<FormControl>
													<SelectTrigger className="w-full">
														<SelectValue />
													</SelectTrigger>
												</FormControl>
												<SelectContent>
													<SelectItem value="XAF">
														{m.wizard_currency_xaf()}
													</SelectItem>
													<SelectItem value="EUR">EUR</SelectItem>
													<SelectItem value="NGN">NGN</SelectItem>
												</SelectContent>
											</Select>
											<FormMessage />
										</FormItem>
									)}
								/>
								<FormField
									control={form.control}
									name="contributionAmount"
									render={({ field }) => (
										<FormItem>
											<FormLabel>
												{m.wizard_contribution_amount_label()}
											</FormLabel>
											<FormControl>
												<Input type="number" min="0" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>
							<FormField
								control={form.control}
								name="frequency"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{m.wizard_frequency_label()}</FormLabel>
										<Select value={field.value} onValueChange={field.onChange}>
											<FormControl>
												<SelectTrigger className="w-full">
													<SelectValue />
												</SelectTrigger>
											</FormControl>
											<SelectContent>
												<SelectItem value="daily">
													{m.frequency_daily()}
												</SelectItem>
												<SelectItem value="weekly">
													{m.frequency_weekly()}
												</SelectItem>
												<SelectItem value="biweekly">
													{m.frequency_biweekly()}
												</SelectItem>
												<SelectItem value="monthly">
													{m.frequency_monthly()}
												</SelectItem>
												<SelectItem value="quarterly">
													{m.frequency_quarterly()}
												</SelectItem>
												<SelectItem value="yearly">
													{m.frequency_yearly()}
												</SelectItem>
											</SelectContent>
										</Select>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="durationType"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{m.wizard_duration_type_label()}</FormLabel>
										<Select
											value={field.value}
											onValueChange={(value) => {
												field.onChange(value);
												// A hidden field must not keep a value that blocks "Next".
												form.resetField("cycleCount");
												form.resetField("goalAmount");
											}}
										>
											<FormControl>
												<SelectTrigger className="w-full">
													<SelectValue />
												</SelectTrigger>
											</FormControl>
											<SelectContent>
												<SelectItem value="fixed_cycles">
													{m.duration_type_fixed_cycles()}
												</SelectItem>
												<SelectItem value="open_ended">
													{m.duration_type_open_ended()}
												</SelectItem>
												<SelectItem value="goal_based">
													{m.duration_type_goal_based()}
												</SelectItem>
											</SelectContent>
										</Select>
										<FormMessage />
									</FormItem>
								)}
							/>
							{durationType === "fixed_cycles" && (
								<FormField
									control={form.control}
									name="cycleCount"
									render={({ field }) => (
										<FormItem>
											<FormLabel>{m.wizard_cycle_count_label()}</FormLabel>
											<FormControl>
												<Input type="number" min="1" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>
							)}
							{durationType === "goal_based" && (
								<FormField
									control={form.control}
									name="goalAmount"
									render={({ field }) => (
										<FormItem>
											<FormLabel>{m.wizard_goal_amount_label()}</FormLabel>
											<FormControl>
												<Input type="number" min="0" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>
							)}
						</div>
					)}

					{step === 1 && (
						<div className="flex flex-col gap-4">
							<h2 className="text-lg font-semibold">
								{m.wizard_strategy_step_title()}
							</h2>
							<FormField
								control={form.control}
								name="payoutStrategy"
								render={({ field }) => (
									<FormItem>
										<FormControl>
											<RadioGroup
												value={field.value}
												onValueChange={field.onChange}
												className="grid-cols-1 gap-3 sm:grid-cols-2"
											>
												<RadioGroupCardItem value="rotating">
													<StrategyExplainer strategy="rotating" />
												</RadioGroupCardItem>
												<RadioGroupCardItem value="lottery">
													<StrategyExplainer strategy="lottery" />
												</RadioGroupCardItem>
											</RadioGroup>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
					)}

					{step === 2 && <Review values={form.getValues()} />}

					<div className="flex gap-2">
						{step > 0 && (
							<Button type="button" variant="outline" onClick={goBack}>
								{m.wizard_back_cta()}
							</Button>
						)}
						{step < steps.length - 1 && (
							<Button type="button" onClick={goNext}>
								{m.wizard_next_cta()}
							</Button>
						)}
						{step === steps.length - 1 && (
							<Button type="submit" disabled={createMutation.isPending}>
								{m.wizard_submit_cta()}
							</Button>
						)}
					</div>
				</form>
			</Form>
		</PageContainer>
	);
}

function Review({ values }: { values: WizardInput }) {
	const { currency, durationType } = values;
	return (
		<div>
			<h2 className="sr-only">{m.wizard_review_step_title()}</h2>
			<DetailList>
				<DetailRow label={m.wizard_name_label()}>{values.name}</DetailRow>
				<DetailRow label={m.wizard_contribution_amount_label()}>
					<Amount
						value={Number(values.contributionAmount)}
						currency={currency}
					/>
				</DetailRow>
				<DetailRow label={m.wizard_frequency_label()}>
					{FREQUENCY_LABEL[values.frequency]?.()}
				</DetailRow>
				{durationType === "fixed_cycles" ? (
					<DetailRow label={m.wizard_cycle_count_label()}>
						{values.cycleCount}
					</DetailRow>
				) : durationType === "goal_based" ? (
					<DetailRow label={m.wizard_goal_amount_label()}>
						<Amount value={Number(values.goalAmount)} currency={currency} />
					</DetailRow>
				) : (
					<DetailRow label={m.wizard_duration_type_label()}>
						{m.duration_type_open_ended()}
					</DetailRow>
				)}
				<DetailRow label={m.wizard_review_strategy_heading()}>
					{PAYOUT_ORDER_LABEL[values.payoutStrategy]?.()}
				</DetailRow>
			</DetailList>
		</div>
	);
}
