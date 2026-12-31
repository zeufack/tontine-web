import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Section } from "#/components/layout/section.tsx";
import { Button } from "#/components/ui/button.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
} from "#/components/ui/form.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { Switch } from "#/components/ui/switch.tsx";
import {
	type NotificationPreferences,
	notificationPreferencesQueries,
	updateNotificationPreferencesForCurrentUser,
} from "#/features/notification-preferences/api";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_authenticated/app/notifications")({
	component: NotificationsPage,
});

const CHANNEL_TOGGLES = [
	{ key: "email", label: m.notifications_email_label },
	{ key: "push", label: m.notifications_push_label },
	{ key: "inApp", label: m.notifications_in_app_label },
	{ key: "sms", label: m.notifications_sms_label },
] as const;

const EVENT_TOGGLES = [
	{ key: "tontineUpdates", label: m.notifications_tontine_updates_label },
	{
		key: "contributionReminders",
		label: m.notifications_contribution_reminders_label,
	},
	{
		key: "beneficiaryNotifications",
		label: m.notifications_beneficiary_notifications_label,
	},
	{ key: "participantJoined", label: m.notifications_participant_joined_label },
	{ key: "paymentReceived", label: m.notifications_payment_received_label },
] as const;

const quietHoursFormSchema = z.object({
	quietHoursStart: z.string(),
	quietHoursEnd: z.string(),
	timezone: z.string(),
});
type QuietHoursFormValues = z.infer<typeof quietHoursFormSchema>;

function NotificationsPage() {
	const queryClient = useQueryClient();
	const preferencesQuery = useQuery(notificationPreferencesQueries.mine());
	const preferences = preferencesQuery.data;

	const toggleMutation = useMutation({
		mutationFn: updateNotificationPreferencesForCurrentUser,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: ["user", "notification-preferences"],
			});
		},
		onError: () => {
			toast.error(m.notifications_toggle_error());
		},
	});

	const quietHoursForm = useForm<QuietHoursFormValues>({
		resolver: zodResolver(quietHoursFormSchema),
		values: preferences
			? {
					quietHoursStart: preferences.quietHoursStart ?? "",
					quietHoursEnd: preferences.quietHoursEnd ?? "",
					timezone: preferences.timezone ?? "",
				}
			: undefined,
	});

	const quietHoursMutation = useMutation({
		mutationFn: updateNotificationPreferencesForCurrentUser,
		onSuccess: async () => {
			await queryClient.invalidateQueries({
				queryKey: ["user", "notification-preferences"],
			});
			toast.success(m.notifications_save_success());
		},
		onError: () => {
			toast.error(m.notifications_save_error());
		},
	});

	if (preferencesQuery.isError) {
		return (
			<PageContainer width="narrow">
				<PageHeader title={m.notifications_title()} />
				<ErrorState onRetry={() => void preferencesQuery.refetch()} />
			</PageContainer>
		);
	}
	if (!preferences) {
		return (
			<PageContainer width="narrow">
				<PageHeader title={m.notifications_title()} />
				<Skeleton className="h-40" />
				<Skeleton className="h-40" />
			</PageContainer>
		);
	}

	function handleToggle(key: keyof NotificationPreferences, value: boolean) {
		toggleMutation.mutate({ [key]: value });
	}

	function onSubmitQuietHours(values: QuietHoursFormValues) {
		quietHoursMutation.mutate(values);
	}

	return (
		<PageContainer width="narrow">
			<PageHeader title={m.notifications_title()} />

			<Section as="h2" title={m.notifications_channels_title()}>
				{CHANNEL_TOGGLES.map(({ key, label }) => (
					<div key={key} className="flex items-center justify-between">
						<Label htmlFor={key}>{label()}</Label>
						<Switch
							id={key}
							checked={preferences[key]}
							onCheckedChange={(checked) => handleToggle(key, checked)}
						/>
					</div>
				))}
			</Section>

			<Section as="h2" title={m.notifications_events_title()}>
				{EVENT_TOGGLES.map(({ key, label }) => (
					<div key={key} className="flex items-center justify-between">
						<Label htmlFor={key}>{label()}</Label>
						<Switch
							id={key}
							checked={preferences[key]}
							onCheckedChange={(checked) => handleToggle(key, checked)}
						/>
					</div>
				))}
			</Section>

			<Section as="h2" title={m.notifications_quiet_hours_title()}>
				<Form {...quietHoursForm}>
					<form
						onSubmit={quietHoursForm.handleSubmit(onSubmitQuietHours)}
						className="flex flex-col gap-4"
					>
						<FormField
							control={quietHoursForm.control}
							name="quietHoursStart"
							render={({ field }) => (
								<FormItem>
									<FormLabel>
										{m.notifications_quiet_hours_start_label()}
									</FormLabel>
									<FormControl>
										<Input type="time" {...field} />
									</FormControl>
								</FormItem>
							)}
						/>
						<FormField
							control={quietHoursForm.control}
							name="quietHoursEnd"
							render={({ field }) => (
								<FormItem>
									<FormLabel>
										{m.notifications_quiet_hours_end_label()}
									</FormLabel>
									<FormControl>
										<Input type="time" {...field} />
									</FormControl>
								</FormItem>
							)}
						/>
						<FormField
							control={quietHoursForm.control}
							name="timezone"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{m.notifications_timezone_label()}</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
								</FormItem>
							)}
						/>
						<Button
							type="submit"
							className="self-start"
							disabled={quietHoursMutation.isPending}
						>
							{m.notifications_save_cta()}
						</Button>
					</form>
				</Form>
			</Section>
		</PageContainer>
	);
}
