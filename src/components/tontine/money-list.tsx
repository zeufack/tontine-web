import type { ReactNode } from "react";

import { Amount } from "#/components/ui/amount.tsx";

/** Amounts owed, one per row; a row's action wraps below it on a phone. */
export function MoneyList({ children }: { children: ReactNode }) {
	return <ul className="flex flex-col divide-y">{children}</ul>;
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
		<li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
			<div className="flex min-w-0 flex-col">
				<span className="font-medium">{title}</span>
				{detail && (
					<span className="text-sm text-muted-foreground">{detail}</span>
				)}
			</div>
			<div className="flex items-center gap-4">
				<Amount value={amount} currency={currency} />
				{action}
			</div>
		</li>
	);
}
