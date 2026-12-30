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
import { getLoginErrorMessage } from "#/lib/auth-error-message";
import { loginAction } from "#/lib/session-actions";
import { m } from "#/paraglide/messages";

function sanitizeRedirect(value: unknown): string {
	if (
		typeof value !== "string" ||
		!value.startsWith("/") ||
		value.startsWith("//")
	) {
		return "/app/home";
	}
	return value;
}

type LoginNotice = "confirm-email" | "password-changed";

function sanitizeNotice(value: unknown): LoginNotice | undefined {
	return value === "confirm-email" || value === "password-changed"
		? value
		: undefined;
}

export const Route = createFileRoute("/login")({
	validateSearch: (
		search: Record<string, unknown>,
	): { redirect: string; notice?: LoginNotice } => ({
		redirect: sanitizeRedirect(search.redirect),
		notice: sanitizeNotice(search.notice),
	}),
	component: LoginPage,
});

function LoginPage() {
	const { redirect, notice } = Route.useSearch();
	const navigate = useNavigate();
	const [submitError, setSubmitError] = useState<string | null>(null);

	const loginFormSchema = z.object({
		email: z
			.string()
			.min(1, m.validation_required())
			.email(m.validation_invalid_email()),
		password: z.string().min(1, m.validation_required()),
	});

	const form = useForm<z.infer<typeof loginFormSchema>>({
		resolver: zodResolver(loginFormSchema),
		defaultValues: { email: "", password: "" },
	});

	async function onSubmit(values: z.infer<typeof loginFormSchema>) {
		setSubmitError(null);
		try {
			await loginAction({ data: values });
			await navigate({ href: redirect });
		} catch (error) {
			setSubmitError(getLoginErrorMessage(error));
		}
	}

	return (
		<AuthLayout>
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight">
					{m.login_title()}
				</h1>
				<p className="text-sm text-muted-foreground">{m.login_subtitle()}</p>
			</div>

			{notice === "confirm-email" && (
				<Alert role="status" variant="info">
					{m.login_notice_confirm_email()}
				</Alert>
			)}

			{notice === "password-changed" && (
				<Alert role="status" variant="success">
					{m.login_notice_password_changed()}
				</Alert>
			)}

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
					<FormField
						control={form.control}
						name="password"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{m.login_password_label()}</FormLabel>
								<FormControl>
									<Input
										type="password"
										autoComplete="current-password"
										{...field}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<Link
						to="/forgot-password"
						className="self-start text-sm font-medium text-primary underline-offset-4 hover:underline"
					>
						{m.login_forgot_password_link()}
					</Link>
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
						{m.login_submit_cta()}
					</Button>
				</form>
			</Form>

			{/* A sentence, not a second full-width button — registering is a
			    secondary path and shouldn't compete with the submit CTA. */}
			<p className="text-center text-sm text-muted-foreground">
				{m.login_no_account_prompt()}{" "}
				<Link
					to="/register"
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					{m.login_register_cta()}
				</Link>
			</p>
		</AuthLayout>
	);
}
