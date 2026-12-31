import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { TontineStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/components/ui/card.tsx";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog.tsx";
import { EmptyState } from "#/components/ui/empty-state.tsx";
import { Input } from "#/components/ui/input.tsx";
import { QueryState } from "#/components/ui/query-state.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { joinTontine, tontineQueries } from "#/features/tontines/api";
import { tontineIdFromInvite } from "#/features/tontines/invite-link";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute("/_authenticated/app/home")({
	// Optional, not `boolean` — a required search param would force every
	// `<Link to="/app/home">` in the app to pass `search={{ unauthorized: false }}`.
	validateSearch: (
		search: Record<string, unknown>,
	): { unauthorized?: true } => ({
		unauthorized: search.unauthorized === true ? true : undefined,
	}),
	component: DashboardPage,
});

function DashboardPage() {
	const { unauthorized } = Route.useSearch();
	const navigate = useNavigate();
	const tontinesQuery = useQuery(tontineQueries.mine());

	useEffect(() => {
		if (unauthorized) {
			toast.error(m.unauthorized_section_toast());
			void navigate({
				to: "/app/home",
				search: { unauthorized: undefined },
				replace: true,
			});
		}
	}, [unauthorized, navigate]);

	return (
		<PageContainer>
			<PageHeader
				title={m.dashboard_title()}
				actions={
					<>
						<JoinDialog />
						<Button asChild>
							<Link to="/app/tontines/new">{m.dashboard_empty_cta()}</Link>
						</Button>
					</>
				}
			/>

			<QueryState
				query={tontinesQuery}
				isEmpty={(tontines) => tontines.length === 0}
				skeleton={
					<div className={TONTINE_GRID}>
						<Skeleton className="h-44" />
						<Skeleton className="h-44" />
						<Skeleton className="h-44" />
					</div>
				}
				empty={
					<EmptyState
						icon={Wallet}
						title={m.dashboard_empty_title()}
						description={m.dashboard_empty_description()}
						action={
							<Button asChild size="sm">
								<Link to="/app/tontines/new">{m.dashboard_empty_cta()}</Link>
							</Button>
						}
					/>
				}
			>
				{(tontines) => (
					<div className={TONTINE_GRID}>
						{tontines.map((tontine) => (
							<Card key={tontine.id}>
								<CardHeader>
									<div className="flex items-start justify-between gap-2">
										<CardTitle asChild>
											<h2 className="min-w-0 truncate">{tontine.name}</h2>
										</CardTitle>
										<TontineStatusBadge status={tontine.status} />
									</div>
								</CardHeader>
								<CardContent>
									<p className="text-sm text-muted-foreground">
										{m.dashboard_participant_count({
											count: tontine.participantCount,
										})}
									</p>
								</CardContent>
								<CardFooter>
									<Button asChild size="sm" variant="outline">
										<Link
											to="/app/tontines/$tontineId/overview"
											params={{ tontineId: tontine.id }}
										>
											{m.dashboard_view_details_cta()}
										</Link>
									</Button>
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</QueryState>
		</PageContainer>
	);
}

const TONTINE_GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

function JoinDialog() {
	const [open, setOpen] = useState(false);
	const [invite, setInvite] = useState("");
	const tontineId = tontineIdFromInvite(invite);
	const navigate = useNavigate();
	const queryClient = useQueryClient();

	const joinMutation = useMutation({
		mutationFn: joinTontine,
		onSuccess: async (result, joinedId) => {
			await queryClient.invalidateQueries({ queryKey: ["tontines", "mine"] });
			setOpen(false);
			setInvite("");
			if (result.status === "active") {
				toast.success(m.join_success_active_generic());
				await navigate({
					to: "/app/tontines/$tontineId/overview",
					params: { tontineId: joinedId },
				});
			} else {
				toast.success(m.join_success_pending());
			}
		},
		onError: (error) => {
			toast.error(error instanceof Error ? error.message : m.join_error());
		},
	});

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button size="sm">{m.dashboard_join_cta()}</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{m.join_by_id_dialog_title()}</DialogTitle>
					<DialogDescription>
						{m.join_by_id_dialog_description()}
					</DialogDescription>
				</DialogHeader>
				<Input
					value={invite}
					onChange={(event) => setInvite(event.target.value)}
					placeholder={m.join_by_id_label()}
				/>
				<DialogFooter>
					<Button
						disabled={!tontineId || joinMutation.isPending}
						onClick={() => tontineId && joinMutation.mutate(tontineId)}
					>
						{m.join_by_id_submit_cta()}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
