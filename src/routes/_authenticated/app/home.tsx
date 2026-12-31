import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { TontineCard } from "#/components/tontine/tontine-card.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/components/ui/dialog.tsx";
import { EmptyState } from "#/components/ui/empty-state.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import { QueryState } from "#/components/ui/query-state.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { type Tontine, tontineQueries } from "#/features/tontines/api";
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
	const { session } = Route.useRouteContext();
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
						<Skeleton className="h-52 rounded-2xl" />
						<Skeleton className="h-52 rounded-2xl" />
					</div>
				}
				empty={
					<EmptyState
						title={m.dashboard_empty_title()}
						description={m.dashboard_empty_description()}
					/>
				}
			>
				{(tontines) => (
					<div className={TONTINE_GRID}>
						{activeFirst(tontines).map((tontine) => (
							<TontineCard
								key={tontine.id}
								tontine={tontine}
								userId={session.user.id}
							/>
						))}
					</div>
				)}
			</QueryState>
		</PageContainer>
	);
}

function activeFirst(tontines: Tontine[]) {
	const isActive = ({ status }: Tontine) => status === "active";
	return [
		...tontines.filter(isActive),
		...tontines.filter((tontine) => !isActive(tontine)),
	];
}

const TONTINE_GRID = "grid gap-4 md:grid-cols-2";

function JoinDialog() {
	const [open, setOpen] = useState(false);
	const [invite, setInvite] = useState("");
	const [invalid, setInvalid] = useState(false);
	const tontineId = tontineIdFromInvite(invite);
	const navigate = useNavigate();

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="outline">{m.dashboard_join_cta()}</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{m.join_by_id_dialog_title()}</DialogTitle>
				</DialogHeader>
				<form
					className="flex flex-col gap-4"
					onSubmit={(event) => {
						event.preventDefault();
						if (!tontineId) return setInvalid(true);
						void navigate({
							to: "/app/join/$tontineId",
							params: { tontineId },
						});
					}}
				>
					<div className="flex flex-col gap-2">
						<Label htmlFor="invite-link">{m.join_by_id_label()}</Label>
						<Input
							id="invite-link"
							value={invite}
							aria-invalid={invalid}
							aria-describedby={invalid ? "invite-link-error" : undefined}
							onChange={(event) => {
								setInvite(event.target.value);
								setInvalid(false);
							}}
						/>
						{invalid && (
							<p id="invite-link-error" className="text-sm text-destructive">
								{m.join_by_id_invalid()}
							</p>
						)}
					</div>
					<DialogFooter>
						<Button type="submit" disabled={!invite.trim()}>
							{m.join_open_invitation_cta()}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
