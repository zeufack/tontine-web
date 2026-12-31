import { useQuery } from "@tanstack/react-query";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";

import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Section } from "#/components/layout/section.tsx";
import { ErrorState } from "#/components/ui/error-state.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table.tsx";
import { TableSkeleton } from "#/components/ui/table-skeleton.tsx";
import { platformQueries } from "#/features/platform-admin/api";
import { m } from "#/paraglide/messages";

export const Route = createLazyFileRoute(
	"/_authenticated/_platformStaff/admin/users",
)({
	component: AdminUsersPage,
});

function AdminUsersPage() {
	const listQuery = useQuery(platformQueries.users());
	const users = listQuery.data;
	const { q: search = "" } = Route.useSearch();
	const navigate = Route.useNavigate();

	const filtered = useMemo(() => {
		const query = search.trim().toLowerCase();
		if (!query) return users ?? [];
		return (users ?? []).filter(
			(user) =>
				user.name.toLowerCase().includes(query) ||
				user.email.toLowerCase().includes(query),
		);
	}, [users, search]);

	return (
		<PageContainer>
			<PageHeader title={m.admin_users_title()} />

			<Section>
				<div className="max-w-sm">
					<Label htmlFor="admin-search" className="sr-only">
						{m.admin_users_search_placeholder()}
					</Label>
					<Input
						id="admin-search"
						type="search"
						value={search}
						onChange={(event) =>
							void navigate({
								search: { q: event.target.value || undefined },
								replace: true,
							})
						}
						placeholder={m.admin_users_search_placeholder()}
					/>
				</div>

				{listQuery.isPending ? (
					<TableSkeleton rows={5} cols={3} />
				) : listQuery.isError ? (
					<ErrorState onRetry={() => void listQuery.refetch()} />
				) : filtered.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						{m.admin_users_empty()}
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{m.admin_users_table_name()}</TableHead>
								<TableHead className="hidden sm:table-cell">
									{m.admin_users_table_email()}
								</TableHead>
								<TableHead>{m.admin_users_table_tontine_count()}</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{filtered.map((user) => (
								<TableRow key={user.id}>
									<TableCell className="font-medium whitespace-normal">
										{user.name}
										<span className="block text-xs font-normal break-all text-muted-foreground sm:hidden">
											{user.email}
										</span>
									</TableCell>
									<TableCell className="hidden sm:table-cell">
										{user.email}
									</TableCell>
									<TableCell>{user.tontineCount}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</Section>
		</PageContainer>
	);
}
