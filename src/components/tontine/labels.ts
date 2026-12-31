import { m } from "#/paraglide/messages";

/** Keyed by plain strings: the backend may know values this app doesn't. */
export const FREQUENCY_LABEL: Record<string, () => string> = {
	daily: m.frequency_daily,
	weekly: m.frequency_weekly,
	biweekly: m.frequency_biweekly,
	monthly: m.frequency_monthly,
	quarterly: m.frequency_quarterly,
	yearly: m.frequency_yearly,
};

export const PAYOUT_ORDER_LABEL: Record<string, () => string> = {
	rotating: m.strategy_rotating_title,
	lottery: m.strategy_lottery_title,
	bidding: m.strategy_bidding_title,
};
