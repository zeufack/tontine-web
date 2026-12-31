import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createFileRoute,
	Link,
	redirect,
	useNavigate,
} from "@tanstack/react-router";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Section } from "#/components/layout/section.tsx";
import {
	FREQUENCY_LABEL,
	PAYOUT_ORDER_LABEL,
} from "#/components/tontine/labels.ts";
import { Alert } from "#/components/ui/alert.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import { DetailList, DetailRow } from "#/components/ui/detail-list.tsx";
import { EmptyState } from "#/components/ui/empty-state.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import {
	getTontineMembership,
	type Invitation,
	joinTontine,
	tontineQueries,
} from "#/features/tontines/api";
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
	const query = useQuery({
		...tontineQueries.invitation(tontineId),
		retry: (failures, error) => !isInvalidLink(error) && failures < 3,
	});

	if (query.isError) {
		return (
			<PageContainer width="narrow">
				<PageHeader title={m.join_page_title()} />
				{isInvalidLink(query.error) ? (
					<EmptyState
						title={m.join_by_id_invalid()}
						description={m.join_invalid_help()}
						action={
							<Button asChild variant="outline">
								<Link to="/app/home">{m.not_found_cta()}</Link>
							</Button>
						}
					/>
				) : (
					<ErrorState onRetry={() => void query.refetch()} />
				)}
			</PageContainer>
		);
	}
	if (query.isPending) {
		return (
			<PageContainer width="narrow">
				<PageHeader title={m.join_page_title()} />
				<Skeleton className="h-80 rounded-2xl" />
			</PageContainer>
		);
	}

	const invitation = query.data;
	return (
		<PageContainer width="narrow">
			<PageHeader title={m.join_named_title({ name: invitation.name })} />
			<Section>
				<InvitationDetails invitation={invitation} />
				<JoinAction tontineId={tontineId} invitation={invitation} />
			</Section>
		</PageContainer>
	);
}

/** The backend answers 400 for an id that isn't one, 404 for no tontine. */
function isInvalidLink(error: Error) {
	return (
		error instanceof ApiError && (error.status === 404 || error.status === 400)
	);
}

function InvitationDetails({ invitation }: { invitation: Invitation }) {
	const { organiserName, contributionAmount, currency } = invitation;
	const frequency = FREQUENCY_LABEL[invitation.contributionFrequency];
	const payoutOrder = PAYOUT_ORDER_LABEL[invitation.payoutOrder];
	return (
		<DetailList>
			{organiserName && (
				<DetailRow label={m.join_organiser_label()}>{organiserName}</DetailRow>
			)}
			{contributionAmount && (
				<DetailRow label={m.wizard_contribution_amount_label()}>
					<Amount value={contributionAmount} currency={currency ?? "XAF"} />
				</DetailRow>
			)}
			{frequency && (
				<DetailRow label={m.wizard_frequency_label()}>{frequency()}</DetailRow>
			)}
			{payoutOrder && (
				<DetailRow label={m.wizard_review_strategy_heading()}>
					{payoutOrder()}
				</DetailRow>
			)}
			<DetailRow label={m.members_title()}>{invitation.memberCount}</DetailRow>
		</DetailList>
	);
}

function JoinAction({
	tontineId,
	invitation,
}: {
	tontineId: string;
	invitation: Invitation;
}) {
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
	const status = joinMutation.data?.status ?? invitation.membershipStatus;

	if (status === "pending" || alreadyAsked) {
		return <Alert role="status">{m.join_success_pending()}</Alert>;
	}
	if (status === "suspended") {
		return <Alert variant="warning">{m.join_suspended()}</Alert>;
	}
	if (!invitation.acceptsMembers) {
		return <Alert variant="warning">{m.join_closed()}</Alert>;
	}
	return (
		<div className="flex flex-col items-start gap-4">
			{error && <Alert variant="destructive">{m.join_error()}</Alert>}
			<Button
				disabled={joinMutation.isPending}
				onClick={() => joinMutation.mutate()}
			>
				{m.join_page_cta()}
			</Button>
		</div>
	);
}
