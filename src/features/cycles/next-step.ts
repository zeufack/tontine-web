import type { Turn } from "./api";

export type NextStep =
	| { type: "complete-turn"; turn: Turn }
	| { type: "start-turn"; turn: Turn }
	| { type: "complete-cycle" };

/** What the organiser has to do next to move the cycle forward. */
export function nextStep(turns: Turn[]): NextStep | null {
	if (turns.length === 0) return null;
	const turn = turns.find(
		({ status }) => status !== "completed" && status !== "skipped",
	);
	if (!turn) return { type: "complete-cycle" };
	if (turn.status === "in_progress") return { type: "complete-turn", turn };
	if (turn.status === "scheduled") return { type: "start-turn", turn };
	return null; // waiting for an auction, or cancelled
}

/** The turn in progress or, between two turns, the one coming up. */
export function currentTurn(turns: Turn[]): Turn | undefined {
	return turns.find(
		({ status }) =>
			status !== "completed" && status !== "skipped" && status !== "cancelled",
	);
}
