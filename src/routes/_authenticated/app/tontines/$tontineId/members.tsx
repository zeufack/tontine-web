import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	type ColumnDef,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Section } from "#/components/layout/section.tsx";
import { InviteLinkField } from "#/components/tontine/invite-link-field.tsx";
import { MemberIdentity } from "#/components/tontine/member-identity.tsx";
import { ParticipantStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/components/ui/dialog.tsx";
import { EmptyState } from "#/components/ui/empty-state.tsx";
import { QueryState } from "#/components/ui/query-state.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table.tsx";
import { TableSkeleton } from "#/components/ui/table-skeleton.tsx";
import {
	activateMember,
	type Member,
	memberQueries,
	suspendMember,
} from "#/features/members/api";
import { TONTINE_PERMISSIONS } from "#/features/tontines/permissions";
import { useTontineRole } from "#/features/tontines/use-tontine-role";
import { formatDate } from "#/lib/format";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/members",
)({
	component: MembersPage,
});

/** Columns hidden on a phone, so the actions stay in view. */
const WIDE_ONLY = new Set(["joinedAt"]);

function SortableHeader({
	label,
	sorted,
	onClick,
}: {
	label: string;
	sorted: false | "asc" | "desc";
	onClick: () => void;
}) {
	const Icon =
		sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
	return (
		<button
			type="button"
			onClick={onClick}
			className="flex items-center gap-1 font-medium"
		>
			{label}
			<Icon className="size-3.5 text-muted-foreground" />
		</button>
	);
}

function MembersPage() {
	const { tontineId } = Route.useParams();
	// Approve/suspend: the backend requires `member:manage`.
	const { has } = useTontineRole();
	const canManageMembers = has(TONTINE_PERMISSIONS.MEMBER_MANAGE);
	const { session } = Route.useRouteContext();
	const queryClient = useQueryClient();
	const [suspending, setSuspending] = useState<Member | null>(null);
	const [sorting, setSorting] = useState<SortingState>([]);

	const membersQuery = useQuery(memberQueries.list(tontineId));
	const members = membersQuery.data;

	async function invalidateMembers() {
		await queryClient.invalidateQueries({
			queryKey: ["tontine", tontineId, "members"],
		});
	}

	const activateMutation = useMutation({
		mutationFn: activateMember,
		onSuccess: invalidateMembers,
		onError: () => {
			toast.error(m.members_action_error());
		},
	});

	const suspendMutation = useMutation({
		mutationFn: suspendMember,
		onSuccess: async () => {
			await invalidateMembers();
			setSuspending(null);
		},
		onError: () => {
			toast.error(m.members_action_error());
		},
	});

	const pendingMembers = useMemo(
		() => (members ?? []).filter((member) => member.status === "pending"),
		[members],
	);

	// Whoever can approve them sees them in their own panel above.
	const listed = useMemo(
		() =>
			(members ?? []).filter(
				(member) => !canManageMembers || member.status !== "pending",
			),
		[members, canManageMembers],
	);

	const columns = useMemo<ColumnDef<Member>[]>(() => {
		const base: ColumnDef<Member>[] = [
			{
				id: "name",
				accessorKey: "name",
				header: ({ column }) => (
					<SortableHeader
						label={m.members_table_member()}
						sorted={column.getIsSorted()}
						onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
					/>
				),
				cell: ({ row }) => (
					<div className="flex flex-col items-start gap-1">
						<MemberIdentity
							name={row.original.name ?? m.deleted_account_name()}
							email={row.original.email}
						/>
						{row.original.status === "active" ? null : (
							<ParticipantStatusBadge status={row.original.status} />
						)}
					</div>
				),
			},
			{
				id: "joinedAt",
				accessorKey: "joinedAt",
				header: ({ column }) => (
					<SortableHeader
						label={m.members_table_joined()}
						sorted={column.getIsSorted()}
						onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
					/>
				),
				cell: ({ row }) => formatDate(row.original.joinedAt),
			},
		];

		if (canManageMembers) {
			base.push({
				id: "actions",
				header: () => (
					<span className="sr-only">{m.members_table_actions()}</span>
				),
				enableSorting: false,
				cell: ({ row }) => (
					<div className="flex justify-end gap-2">
						{row.original.status === "suspended" && (
							<Button
								size="sm"
								variant="outline"
								disabled={activateMutation.isPending}
								onClick={() => activateMutation.mutate(row.original.id)}
							>
								{m.members_reactivate_cta()}
							</Button>
						)}
						{row.original.status === "active" &&
							row.original.userId !== session.user.id && (
								<Button
									size="sm"
									variant="outline"
									onClick={() => setSuspending(row.original)}
								>
									{m.members_suspend_cta()}
								</Button>
							)}
					</div>
				),
			});
		}

		return base;
	}, [canManageMembers, session.user.id, activateMutation]);

	const table = useReactTable({
		data: listed,
		columns,
		state: { sorting },
		onSortingChange: setSorting,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	});

	return (
		<div className="flex flex-col gap-4">
			<h2 className="sr-only">{m.members_title()}</h2>

			{canManageMembers && (
				<Section title={m.overview_invite_title()}>
					<InviteLinkField tontineId={tontineId} />
				</Section>
			)}

			{canManageMembers && pendingMembers.length > 0 && (
				<Section title={m.members_pending_section_title()}>
					<ul className="flex flex-col divide-y">
						{pendingMembers.map((member) => (
							<li
								key={member.id}
								className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
							>
								<MemberIdentity
									name={member.name ?? m.deleted_account_name()}
									email={member.email}
								/>
								<Button
									size="sm"
									variant="outline"
									disabled={activateMutation.isPending}
									onClick={() => activateMutation.mutate(member.id)}
								>
									{m.members_approve_cta()}
								</Button>
							</li>
						))}
					</ul>
				</Section>
			)}

			<Section title={m.members_title()}>
				<QueryState
					query={membersQuery}
					isEmpty={(list) => list.length === 0}
					skeleton={<TableSkeleton rows={5} cols={canManageMembers ? 3 : 2} />}
					empty={<EmptyState title={m.members_empty_title()} />}
				>
					{() => (
						<Table>
							<TableHeader>
								{table.getHeaderGroups().map((headerGroup) => (
									<TableRow key={headerGroup.id}>
										{headerGroup.headers.map((header) => (
											<TableHead
												key={header.id}
												className={
													WIDE_ONLY.has(header.id)
														? "hidden sm:table-cell"
														: undefined
												}
											>
												{header.isPlaceholder
													? null
													: flexRender(
															header.column.columnDef.header,
															header.getContext(),
														)}
											</TableHead>
										))}
									</TableRow>
								))}
							</TableHeader>
							<TableBody>
								{table.getRowModel().rows.map((row) => (
									<TableRow key={row.id}>
										{row.getVisibleCells().map((cell) => (
											<TableCell
												key={cell.id}
												className={
													WIDE_ONLY.has(cell.column.id)
														? "hidden sm:table-cell"
														: undefined
												}
											>
												{flexRender(
													cell.column.columnDef.cell,
													cell.getContext(),
												)}
											</TableCell>
										))}
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</QueryState>
			</Section>

			<Dialog
				open={suspending !== null}
				onOpenChange={(open) => {
					if (!open) setSuspending(null);
				}}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>
							{m.members_suspend_title({ name: suspending?.name ?? "" })}
						</DialogTitle>
						<DialogDescription>
							{m.members_suspend_consequence()}
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							variant="destructive"
							disabled={suspendMutation.isPending}
							onClick={() =>
								suspending && suspendMutation.mutate(suspending.id)
							}
						>
							{m.members_suspend_cta()}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
