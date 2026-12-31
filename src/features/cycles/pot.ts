import type { Turn } from "./api";

/** What the turn's beneficiary receives when everyone pays. */
export function potOf(turn: Turn, turns: Turn[]): number {
	return turn.payoutAmount || turn.contributionAmount * turns.length;
}
