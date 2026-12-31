import { Children, type ReactNode, useState } from "react";

import { Amount } from "#/components/ui/amount.tsx";
import { Button } from "#/components/ui/button.tsx";
import { m } from "#/paraglide/messages";

const SHOWN_AT_FIRST = 5;

/** Amounts owed, one per row; a row's action wraps below it on a phone. */
export function MoneyList({ children }: { children: ReactNode }) {
	const [expanded, setExpanded] = useState(false);
	const items = Children.toArray(children);
	const shown = expanded ? items : items.slice(0, SHOWN_AT_FIRST);
	return (
		<>
			<ul className="flex flex-col divide-y">{shown}</ul>
			{shown.length < items.length ? (
				<Button
					variant="outline"
					size="sm"
					className="self-start"
					onClick={() => setExpanded(true)}
				>
					{m.show_more({ count: items.length - shown.length })}
				</Button>
			) : null}
		</>
	);
}

export function MoneyListItem({
	title,
	detail,
	amount,
	currency,
	action,
}: {
	title: ReactNode;
	detail?: ReactNode;
	amount: number;
	currency: string;
	action?: ReactNode;
}) {
	return (
		<li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0">
			<div className="flex min-w-0 flex-col">
				<span className="font-medium">{title}</span>
				{detail && (
					<span className="text-sm text-muted-foreground">{detail}</span>
				)}
			</div>
			<div className="flex grow items-center justify-end gap-4">
				<Amount value={amount} currency={currency} />
				{action}
			</div>
		</li>
	);
}
