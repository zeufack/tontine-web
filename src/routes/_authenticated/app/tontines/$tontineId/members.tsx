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
import { ArrowDown, ArrowUp, ArrowUpDown, UsersIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "#/components/layout/page-header.tsx";
import { InviteLinkField } from "#/components/tontine/invite-link-field.tsx";
import { MemberIdentity } from "#/components/tontine/member-identity.tsx";
import { ParticipantStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/components/ui/card.tsx";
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
	const queryClient = useQueryClient();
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
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.members_action_error(),
			);
		},
	});

	const suspendMutation = useMutation({
		mutationFn: suspendMember,
		onSuccess: invalidateMembers,
		onError: (error) => {
			toast.error(
				error instanceof Error ? error.message : m.members_action_error(),
			);
		},
	});

	const pendingMembers = useMemo(
		() => (members ?? []).filter((member) => member.status === "pending"),
		[members],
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
					<MemberIdentity name={row.original.name} email={row.original.email} />
				),
			},
			{
				id: "status",
				accessorKey: "status",
				header: ({ column }) => (
					<SortableHeader
						label={m.members_table_status()}
						sorted={column.getIsSorted()}
						onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
					/>
				),
				cell: ({ row }) => (
					<ParticipantStatusBadge status={row.original.status} />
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
				header: () => m.members_table_actions(),
				enableSorting: false,
				cell: ({ row }) => (
					<div className="flex justify-end gap-2">
						{row.original.status === "active" && (
							<Button
								size="sm"
								variant="outline"
								disabled={suspendMutation.isPending}
								onClick={() => suspendMutation.mutate(row.original.id)}
							>
								{m.members_suspend_cta()}
							</Button>
						)}
					</div>
				),
			});
		}

		return base;
	}, [canManageMembers, suspendMutation]);

	const table = useReactTable({
		data: members ?? [],
		columns,
		state: { sorting },
		onSortingChange: setSorting,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	});

	return (
		<div className="flex flex-col gap-6">
			<PageHeader as="h2" title={m.members_title()} />

			{canManageMembers && <InviteLinkField tontineId={tontineId} />}

			{canManageMembers && pendingMembers.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>{m.members_pending_section_title()}</CardTitle>
						<CardDescription>
							{m.members_pending_section_description()}
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-2">
						{pendingMembers.map((member) => (
							<div
								key={member.id}
								className="flex items-center justify-between rounded-lg border px-3 py-2"
							>
								<MemberIdentity name={member.name} email={member.email} />
								<Button
									size="sm"
									disabled={activateMutation.isPending}
									onClick={() => activateMutation.mutate(member.id)}
								>
									{m.members_approve_cta()}
								</Button>
							</div>
						))}
					</CardContent>
				</Card>
			)}

			{/* Previously this table had no pending branch at all: it rendered an
			    empty <TableBody> until data arrived, then popped. */}
			<QueryState
				query={membersQuery}
				isEmpty={(list) => list.length === 0}
				skeleton={<TableSkeleton rows={5} cols={canManageMembers ? 4 : 3} />}
				empty={<EmptyState icon={UsersIcon} title={m.members_empty_title()} />}
			>
				{() => (
					<Table>
						<TableHeader>
							{table.getHeaderGroups().map((headerGroup) => (
								<TableRow key={headerGroup.id}>
									{headerGroup.headers.map((header) => (
										<TableHead key={header.id}>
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
										<TableCell key={cell.id}>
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
		</div>
	);
}
