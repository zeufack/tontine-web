import { describe, expect, it } from "vitest";
import type { Turn } from "./api";
import { potOf } from "./pot";

const turn = (payoutAmount: number | null) =>
	({ contributionAmount: 5000, payoutAmount }) as Turn;

describe("potOf", () => {
	it("counts one contribution per member until the payout is known", () => {
		const turns = [turn(null), turn(null), turn(null)];
		expect(potOf(turns[0], turns)).toBe(15_000);
	});

	it("uses the real payout once the turn is completed", () => {
		const completed = turn(10_000);
		expect(potOf(completed, [completed, turn(null), turn(null)])).toBe(10_000);
	});
});
