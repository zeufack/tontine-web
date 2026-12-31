import { useQuery } from "@tanstack/react-query";
import { createLazyFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { PageContainer } from "#/components/layout/page-container.tsx";
import { PageHeader } from "#/components/layout/page-header.tsx";
import { Section } from "#/components/layout/section.tsx";
import { Amount } from "#/components/ui/amount.tsx";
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
import type { PayoutStrategy } from "#/lib/mock-data/schemas";
import { m } from "#/paraglide/messages";

export const Route = createLazyFileRoute(
	"/_authenticated/_platformStaff/admin/tontines",
)({
	component: AdminTontinesPage,
});

const STRATEGY_LABEL: Record<PayoutStrategy, () => string> = {
	rotating: m.strategy_rotating_title,
	lottery: m.strategy_lottery_title,
	bidding: m.strategy_bidding_title,
};

function AdminTontinesPage() {
	const listQuery = useQuery(platformQueries.tontines());
	const tontines = listQuery.data;
	const { q: search = "" } = Route.useSearch();
	const navigate = Route.useNavigate();

	const filtered = useMemo(() => {
		const query = search.trim().toLowerCase();
		if (!query) return tontines ?? [];
		return (tontines ?? []).filter((tontine) =>
			tontine.name.toLowerCase().includes(query),
		);
	}, [tontines, search]);

	return (
		<PageContainer>
			<PageHeader title={m.admin_tontines_title()} />

			<Section>
				<div className="max-w-sm">
					<Label htmlFor="admin-search" className="sr-only">
						{m.admin_tontines_search_placeholder()}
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
						placeholder={m.admin_tontines_search_placeholder()}
					/>
				</div>

				{listQuery.isPending ? (
					<TableSkeleton rows={5} cols={4} />
				) : listQuery.isError ? (
					<ErrorState onRetry={() => void listQuery.refetch()} />
				) : filtered.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						{m.admin_tontines_empty()}
					</p>
				) : (
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>{m.admin_tontines_table_name()}</TableHead>
								<TableHead>{m.admin_tontines_table_members()}</TableHead>
								<TableHead>{m.admin_tontines_table_pot()}</TableHead>
								<TableHead className="hidden sm:table-cell">
									{m.admin_tontines_table_strategy()}
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{filtered.map((tontine) => (
								<TableRow key={tontine.id}>
									<TableCell className="font-medium whitespace-normal">
										{tontine.name}
									</TableCell>
									<TableCell>{tontine.memberCount}</TableCell>
									<TableCell>
										<Amount value={tontine.potTotal} currency="XAF" />
									</TableCell>
									<TableCell className="hidden sm:table-cell">
										{STRATEGY_LABEL[tontine.payoutStrategy]()}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</Section>
		</PageContainer>
	);
}
