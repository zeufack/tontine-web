import { cn } from "#/lib/utils.ts";
import { getLocale } from "#/paraglide/runtime";

type AmountProps = {
	value: number;
	currency: string;
	locale?: string;
	/** `display` for the headline figure on a stat card; `inline` everywhere else. */
	size?: "inline" | "display";
	className?: string;
};

/**
 * The only way money renders in this app.
 *
 * Never colour-coded: an amount is always `--foreground`, and its state lives
 * in the badge beside it. Green amounts would imply "confirmed money", which
 * is a trust lie in a manually-validated tontine with no payment gateway.
 */
function Amount({
	value,
	currency,
	locale,
	size = "inline",
	className,
}: AmountProps) {
	const formatted = new Intl.NumberFormat(locale ?? getLocale(), {
		style: "currency",
		currency,
	}).format(value);

	return (
		<span
			className={cn(
				"tabular-nums",
				size === "display"
					? "text-2xl font-semibold tracking-tight"
					: "font-medium",
				className,
			)}
		>
			{formatted}
		</span>
	);
}

export { Amount };
