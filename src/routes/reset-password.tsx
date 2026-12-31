import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthLayout } from "#/components/layout/auth-layout.tsx";
import { Alert } from "#/components/ui/alert.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/components/ui/form.tsx";
import { Input } from "#/components/ui/input.tsx";
import { getResetPasswordErrorMessage } from "#/lib/auth-error-message";
import { resetPasswordAction } from "#/lib/session-actions";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/reset-password")({
	validateSearch: (search: Record<string, unknown>): { token?: string } => ({
		token: typeof search.token === "string" ? search.token : undefined,
	}),
	component: ResetPasswordPage,
});

const MIN_PASSWORD_LENGTH = 12;

function ResetPasswordPage() {
	const { token } = Route.useSearch();
	const navigate = useNavigate();
	const [submitError, setSubmitError] = useState<string | null>(
		token ? null : m.reset_password_invalid_link(),
	);

	const resetPasswordFormSchema = z
		.object({
			password: z
				.string()
				.min(
					MIN_PASSWORD_LENGTH,
					m.validation_password_too_short({ minLength: MIN_PASSWORD_LENGTH }),
				),
			confirmPassword: z.string().min(1, m.validation_required()),
		})
		.refine((data) => data.password === data.confirmPassword, {
			message: m.validation_passwords_dont_match(),
			path: ["confirmPassword"],
		});

	const form = useForm<z.infer<typeof resetPasswordFormSchema>>({
		resolver: zodResolver(resetPasswordFormSchema),
		defaultValues: { password: "", confirmPassword: "" },
	});

	async function onSubmit(values: z.infer<typeof resetPasswordFormSchema>) {
		if (!token) return;
		setSubmitError(null);
		try {
			await resetPasswordAction({ data: { token, password: values.password } });
			await navigate({
				to: "/login",
				search: { notice: "password-changed", redirect: "/app/home" },
			});
		} catch (error) {
			setSubmitError(getResetPasswordErrorMessage(error));
		}
	}

	return (
		<AuthLayout>
			<h1 className="text-2xl font-semibold tracking-tight text-balance">
				{m.reset_password_title()}
			</h1>

			{submitError && (
				<Alert role="alert" variant="destructive">
					{submitError}
				</Alert>
			)}

			{token && (
				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="flex flex-col gap-4"
					>
						<FormField
							control={form.control}
							name="password"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{m.reset_password_label()}</FormLabel>
									<FormControl>
										<Input
											type="password"
											autoComplete="new-password"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="confirmPassword"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{m.register_confirm_password_label()}</FormLabel>
									<FormControl>
										<Input
											type="password"
											autoComplete="new-password"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<Button
							type="submit"
							size="lg"
							className="w-full"
							disabled={form.formState.isSubmitting}
						>
							{m.reset_password_submit_cta()}
						</Button>
					</form>
				</Form>
			)}

			{submitError && (
				<Link
					to="/forgot-password"
					className="text-center text-sm font-medium text-brand underline underline-offset-4"
				>
					{m.reset_password_new_link_cta()}
				</Link>
			)}
		</AuthLayout>
	);
}
