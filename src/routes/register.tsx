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
import { getRegisterErrorMessage } from "#/lib/auth-error-message";
import { sanitizeRedirect } from "#/lib/sanitize-redirect";
import { registerAction } from "#/lib/session-actions";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/register")({
	// Optional, so that plain links to /register don't have to pass it.
	validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
		search.redirect ? { redirect: sanitizeRedirect(search.redirect) } : {},
	component: RegisterPage,
});

const MIN_PASSWORD_LENGTH = 12;

function RegisterPage() {
	const { redirect = "/app/home" } = Route.useSearch();
	const navigate = useNavigate();
	const [submitError, setSubmitError] = useState<string | null>(null);

	const registerFormSchema = z
		.object({
			firstName: z.string().min(1, m.validation_required()),
			lastName: z.string().min(1, m.validation_required()),
			email: z
				.string()
				.min(1, m.validation_required())
				.email(m.validation_invalid_email()),
			phoneNumber: z.string().optional(),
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

	const form = useForm<z.infer<typeof registerFormSchema>>({
		resolver: zodResolver(registerFormSchema),
		defaultValues: {
			firstName: "",
			lastName: "",
			email: "",
			phoneNumber: "",
			password: "",
			confirmPassword: "",
		},
	});

	async function onSubmit(values: z.infer<typeof registerFormSchema>) {
		setSubmitError(null);
		try {
			const result = await registerAction({
				data: {
					email: values.email,
					password: values.password,
					firstName: values.firstName,
					lastName: values.lastName,
					phoneNumber: values.phoneNumber || undefined,
				},
			});
			if (result.status === "needs-confirmation") {
				await navigate({
					to: "/login",
					search: { notice: "confirm-email", redirect },
				});
			} else {
				await navigate({ href: redirect });
			}
		} catch (error) {
			setSubmitError(getRegisterErrorMessage(error));
		}
	}

	return (
		<AuthLayout>
			<div className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight">
					{m.register_title()}
				</h1>
				<p className="text-sm text-muted-foreground">{m.register_subtitle()}</p>
			</div>

			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className="flex flex-col gap-4"
				>
					{/* Paired once there's room — six stacked fields is a long column
					    on anything wider than a phone. */}
					<div className="grid gap-4 sm:grid-cols-2">
						<FormField
							control={form.control}
							name="firstName"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{m.register_first_name_label()}</FormLabel>
									<FormControl>
										<Input autoComplete="given-name" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="lastName"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{m.register_last_name_label()}</FormLabel>
									<FormControl>
										<Input autoComplete="family-name" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
					</div>
					<FormField
						control={form.control}
						name="email"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{m.register_email_label()}</FormLabel>
								<FormControl>
									<Input type="email" autoComplete="email" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="phoneNumber"
						render={({ field }) => (
							<FormItem>
								<FormLabel>{m.register_phone_label()}</FormLabel>
								<FormControl>
									<Input type="tel" autoComplete="tel" {...field} />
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
								<FormLabel>{m.register_password_label()}</FormLabel>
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
						{m.register_submit_cta()}
					</Button>
				</form>
			</Form>

			<p className="text-center text-sm text-muted-foreground">
				{m.register_have_account_prompt()}{" "}
				<Link
					to="/login"
					search={{ redirect }}
					className="font-medium text-primary underline-offset-4 hover:underline"
				>
					{m.register_login_cta()}
				</Link>
			</p>
		</AuthLayout>
	);
}
