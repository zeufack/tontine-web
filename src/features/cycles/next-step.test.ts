import { expect, it } from "vitest";
import type { Turn, TurnStatus } from "./api";
import { currentTurn, nextStep } from "./next-step";

const turns = (...statuses: TurnStatus[]) =>
	statuses.map((status, index) => ({ status, turnNumber: index + 1 }) as Turn);

it.each([
	[["in_progress", "scheduled"], "complete-turn", 1],
	[["completed", "scheduled", "scheduled"], "start-turn", 2],
	[["skipped", "completed", "in_progress"], "complete-turn", 3],
	[["completed", "skipped"], "complete-cycle", undefined],
] as const)("%j leads to %s", (statuses, type, turnNumber) => {
	const step = nextStep(turns(...statuses));
	expect(step?.type).toBe(type);
	expect(step && "turn" in step ? step.turn.turnNumber : undefined).toBe(
		turnNumber,
	);
});

it("offers nothing while an auction decides the turn", () => {
	expect(nextStep(turns("completed", "auction_open"))).toBeNull();
	expect(nextStep([])).toBeNull();
});

it("shows the turn under way, or the next one between two turns", () => {
	const current = (...statuses: TurnStatus[]) =>
		currentTurn(turns(...statuses))?.turnNumber;
	expect(current("completed", "in_progress", "scheduled")).toBe(2);
	expect(current("completed", "skipped", "scheduled")).toBe(3);
	expect(current("completed", "completed")).toBeUndefined();
});
