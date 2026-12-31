import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Alert } from "#/components/ui/alert.tsx";
import { Button } from "#/components/ui/button.tsx";
import { getTontineMembership, joinTontine } from "#/features/tontines/api";
import { ApiError } from "#/lib/backend-client/api-error";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_authenticated/app/join/$tontineId")({
	beforeLoad: async ({ params }) => {
		const membership = await getTontineMembership(params.tontineId).catch(
			() => null, // no access yet, as expected of someone just invited
		);
		if (membership && membership.role !== "public-viewer") {
			throw redirect({ to: "/app/tontines/$tontineId/overview", params });
		}
	},
	component: JoinPage,
});

function JoinPage() {
	const { tontineId } = Route.useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const joinMutation = useMutation({
		mutationFn: () => joinTontine(tontineId),
		onSuccess: async ({ status }) => {
			await queryClient.invalidateQueries({ queryKey: ["tontines", "mine"] });
			if (status === "active") {
				await navigate({
					to: "/app/tontines/$tontineId/overview",
					params: { tontineId },
				});
			}
		},
	});

	const { error } = joinMutation;
	const alreadyAsked = error instanceof ApiError && error.status === 409;
	const waiting = joinMutation.data?.status === "pending" || alreadyAsked;

	return (
		<PageContainer width="narrow">
			<PageHeader title={m.join_page_title()} />
			{waiting ? (
				<Alert role="status">{m.join_success_pending()}</Alert>
			) : (
				<div className="flex flex-col items-start gap-4">
					{error && <Alert variant="destructive">{m.join_error()}</Alert>}
					<Button
						disabled={joinMutation.isPending}
						onClick={() => joinMutation.mutate()}
					>
						{m.join_page_cta()}
					</Button>
				</div>
			)}
		</PageContainer>
	);
}
