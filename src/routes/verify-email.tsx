import { createFileRoute, Link } from "@tanstack/react-router";

import { AuthLayout } from "#/components/layout/auth-layout.tsx";
import { Alert } from "#/components/ui/alert.tsx";
import { Button } from "#/components/ui/button.tsx";
import { getVerifyEmailErrorMessage } from "#/lib/auth-error-message";
import { verifyEmailAction } from "#/lib/session-actions";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/verify-email")({
	validateSearch: (search: Record<string, unknown>): { token?: string } => ({
		token: typeof search.token === "string" ? search.token : undefined,
	}),
	loaderDeps: ({ search }) => ({ token: search.token }),
	// Confirming twice is harmless, so opening the link (or an email scanner
	// opening it first) can do the work directly.
	loader: async ({ deps }): Promise<{ error: string | null }> => {
		if (!deps.token) return { error: m.verify_email_invalid_link() };
		try {
			await verifyEmailAction({ data: { token: deps.token } });
			return { error: null };
		} catch (error) {
			return { error: getVerifyEmailErrorMessage(error) };
		}
	},
	component: VerifyEmailPage,
});

function VerifyEmailPage() {
	const { error } = Route.useLoaderData();

	return (
		<AuthLayout>
			<h1 className="text-2xl font-semibold tracking-tight">
				{m.verify_email_title()}
			</h1>
			{error ? (
				<Alert role="alert" variant="destructive">
					{error}
				</Alert>
			) : (
				<Alert role="status" variant="success">
					{m.verify_email_success()}
				</Alert>
			)}
			<Button
				asChild
				size="lg"
				variant={error ? "outline" : "default"}
				className="w-full"
			>
				<Link to="/app/home">{m.verify_email_continue_cta()}</Link>
			</Button>
		</AuthLayout>
	);
}
