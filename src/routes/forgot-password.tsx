import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { getForgotPasswordErrorMessage } from "#/lib/auth-error-message";
import { forgotPasswordAction } from "#/lib/session-actions";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/forgot-password")({
	component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [submitError, setSubmitError] = useState<string | null>(null);

	const forgotPasswordFormSchema = z.object({
		email: z
			.string()
			.min(1, m.validation_required())
			.email(m.validation_invalid_email()),
	});

	const form = useForm<z.infer<typeof forgotPasswordFormSchema>>({
		resolver: zodResolver(forgotPasswordFormSchema),
		defaultValues: { email: "" },
	});

	async function onSubmit(values: z.infer<typeof forgotPasswordFormSchema>) {
		setSubmitError(null);
		try {
			await forgotPasswordAction({ data: values });
			setSentTo(values.email);
		} catch (error) {
			setSubmitError(getForgotPasswordErrorMessage(error));
		}
	}

	return (
		<AuthLayout>
			<h1 className="text-2xl font-semibold tracking-tight text-balance">
				{m.forgot_password_title()}
			</h1>

			{sentTo ? (
				<Alert role="status" variant="success">
					{m.forgot_password_sent({ email: sentTo })}
				</Alert>
			) : (
				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="flex flex-col gap-4"
					>
						<FormField
							control={form.control}
							name="email"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{m.login_email_label()}</FormLabel>
									<FormControl>
										<Input type="email" autoComplete="email" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						{submitError && (
							<Alert role="alert" variant="destructive">
								{submitError}
							</Alert>
						)}
						<Button
							type="submit"
							size="lg"
							className="w-full"
							disabled={form.formState.isSubmitting}
						>
							{m.forgot_password_submit_cta()}
						</Button>
					</form>
				</Form>
			)}

			<Link
				to="/login"
				search={{ redirect: "/app/home" }}
				className="text-center text-sm font-medium text-brand underline underline-offset-4"
			>
				{m.auth_back_to_login_link()}
			</Link>
		</AuthLayout>
	);
}
