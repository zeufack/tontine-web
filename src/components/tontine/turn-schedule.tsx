import { MemberName } from "#/components/tontine/member-identity.tsx";
import { TurnStatusBadge } from "#/components/tontine/status-badges.tsx";
import { Amount } from "#/components/ui/amount.tsx";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/components/ui/table.tsx";
import type { Turn } from "#/features/cycles/api";
import { formatDate } from "#/lib/format";
import { m } from "#/paraglide/messages";

/** Who receives the pot, when, and what they were given so far. */
export function TurnSchedule({
	turns,
	currency,
}: {
	turns: Turn[];
	currency: string;
}) {
	return (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead className="hidden sm:table-cell">
						{m.cycles_table_turn()}
					</TableHead>
					<TableHead>{m.cycles_table_participant()}</TableHead>
					<TableHead className="hidden sm:table-cell">
						{m.cycles_table_scheduled_date()}
					</TableHead>
					<TableHead>{m.cycles_table_status()}</TableHead>
					<TableHead className="hidden text-right sm:table-cell">
						{m.cycles_table_received()}
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{turns.map((turn) => (
					<TableRow key={turn.id}>
						<TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
							{turn.turnNumber}
						</TableCell>
						<TableCell className="whitespace-normal">
							<MemberName
								name={turn.participantName ?? m.deleted_account_name()}
								detail={
									<span className="flex flex-col sm:hidden">
										<span>{m.turn_number({ number: turn.turnNumber })}</span>
										<span>{formatDate(turn.scheduledDate)}</span>
										{turn.amountReceived ? (
											<span>
												{m.cycles_table_received()}{" "}
												<Amount
													value={turn.amountReceived}
													currency={currency}
												/>
											</span>
										) : null}
									</span>
								}
							/>
						</TableCell>
						<TableCell className="hidden sm:table-cell">
							{formatDate(turn.scheduledDate)}
						</TableCell>
						<TableCell>
							<TurnStatusBadge status={turn.status} />
						</TableCell>
						<TableCell className="hidden text-right sm:table-cell">
							{turn.amountReceived ? (
								<Amount value={turn.amountReceived} currency={currency} />
							) : (
								"—"
							)}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
