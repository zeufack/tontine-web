import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import {
	type BackendCycle,
	type CycleStatus,
	completeCycle as completeCycleOnBackend,
	createCycle as createCycleOnBackend,
	fetchCurrentCycle,
	fetchCyclesForTontine,
	startCycle as startCycleOnBackend,
} from "#/lib/backend-client/cycles";
import {
	type BackendTurn,
	type BeneficiaryStatus,
	completeTurn as completeTurnOnBackend,
	fetchOutstanding,
	fetchTurnsForCycle,
	type Outstanding,
	recordPayout as recordPayoutOnBackend,
	startTurn as startTurnOnBackend,
	type TurnStatus,
} from "#/lib/backend-client/turns";
import { readSessionCookie } from "#/lib/session-cookie";

export type { BeneficiaryStatus, CycleStatus, Outstanding, TurnStatus };

export interface Cycle {
	id: string;
	cycleNumber: number;
	status: CycleStatus;
	startDate: string;
	endDate: string | null;
	totalContributions: number;
	totalDistributed: number;
	participantCount: number;
	turnCount: number;
	averageContribution: number;
	completionPercentage: number;
}

export interface Turn {
	id: string;
	turnNumber: number;
	scheduledDate: string;
	status: TurnStatus;
	contributionAmount: number;
	payoutAmount: number | null;
	participantName: string | null;
	/** The account of the member receiving this turn's pot. */
	userId: string | null;
	beneficiaryStatus: BeneficiaryStatus | null;
	amountReceived: number | null;
}

function toCycle(backendCycle: BackendCycle): Cycle {
	return {
		id: backendCycle.id,
		cycleNumber: backendCycle.cycleNumber,
		status: backendCycle.status,
		startDate: backendCycle.startDate,
		endDate: backendCycle.endDate,
		totalContributions: backendCycle.statistics.totalContributions,
		totalDistributed: backendCycle.statistics.totalDistributed,
		participantCount: backendCycle.statistics.participantCount,
		turnCount: backendCycle.statistics.turnCount,
		averageContribution: backendCycle.statistics.averageContribution,
		completionPercentage: backendCycle.statistics.completionPercentage,
	};
}

function toTurn(backendTurn: BackendTurn): Turn {
	const user = backendTurn.participant?.user;
	const participantName = user
		? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || null
		: null;
	return {
		id: backendTurn.id,
		turnNumber: backendTurn.turnNumber,
		scheduledDate: backendTurn.scheduledDate,
		status: backendTurn.status,
		contributionAmount: backendTurn.contributionAmount,
		payoutAmount: backendTurn.payoutAmount,
		participantName,
		userId: user?.id ?? null,
		beneficiaryStatus: backendTurn.beneficiary?.status ?? null,
		amountReceived: backendTurn.beneficiary?.amountReceived ?? null,
	};
}

export interface CurrentCycleView {
	cycle: Cycle | null;
	turns: Turn[];
}

const fetchCurrentCycleFromBackend = createServerFn({ method: "GET" })
	.validator((tontineId: string) => tontineId)
	.handler(async ({ data: tontineId }): Promise<CurrentCycleView> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");

		const backendCycle = await fetchCurrentCycle(
			session.accessToken,
			tontineId,
		);
		if (!backendCycle) {
			return { cycle: null, turns: [] };
		}

		const backendTurns = await fetchTurnsForCycle(
			session.accessToken,
			backendCycle.id,
		);
		return {
			cycle: toCycle(backendCycle),
			turns: backendTurns
				.map(toTurn)
				.sort((a, b) => a.turnNumber - b.turnNumber),
		};
	});

export async function getCurrentCycle(
	tontineId: string,
): Promise<CurrentCycleView> {
	return fetchCurrentCycleFromBackend({ data: tontineId });
}

const fetchCycleHistoryFromBackend = createServerFn({ method: "GET" })
	.validator((tontineId: string) => tontineId)
	.handler(async ({ data: tontineId }): Promise<Cycle[]> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		const { cycles } = await fetchCyclesForTontine(
			session.accessToken,
			tontineId,
		);
		return cycles.map(toCycle);
	});

export async function listCycleHistory(tontineId: string): Promise<Cycle[]> {
	return fetchCycleHistoryFromBackend({ data: tontineId });
}

export interface CreateCycleInput {
	tontineId: string;
	/** ISO date string (yyyy-mm-dd). */
	startDate: string;
}

const createCycleOnServer = createServerFn({ method: "POST" })
	.validator((input: CreateCycleInput) => input)
	.handler(async ({ data: input }): Promise<Cycle> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		const cycle = await createCycleOnBackend(session.accessToken, input);
		return toCycle(cycle);
	});

export async function createCycle(input: CreateCycleInput): Promise<Cycle> {
	return createCycleOnServer({ data: input });
}

const startCycleOnServer = createServerFn({ method: "POST" })
	.validator((cycleId: string) => cycleId)
	.handler(async ({ data: cycleId }): Promise<Cycle> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		const cycle = await startCycleOnBackend(session.accessToken, cycleId);
		return toCycle(cycle);
	});

export async function startCycle(cycleId: string): Promise<Cycle> {
	return startCycleOnServer({ data: cycleId });
}

const completeCycleOnServer = createServerFn({ method: "POST" })
	.validator((cycleId: string) => cycleId)
	.handler(async ({ data: cycleId }): Promise<void> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		await completeCycleOnBackend(session.accessToken, cycleId);
	});

export async function completeCycle(cycleId: string): Promise<void> {
	return completeCycleOnServer({ data: cycleId });
}

const startTurnOnServer = createServerFn({ method: "POST" })
	.validator((turnId: string) => turnId)
	.handler(async ({ data: turnId }): Promise<void> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		await startTurnOnBackend(session.accessToken, turnId);
	});

export async function startTurn(turnId: string): Promise<void> {
	return startTurnOnServer({ data: turnId });
}

const completeTurnOnServer = createServerFn({ method: "POST" })
	.validator((turnId: string) => turnId)
	.handler(async ({ data: turnId }): Promise<void> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		await completeTurnOnBackend(session.accessToken, turnId);
	});

/** Payments still missing are recorded as owed. */
export async function completeTurn(turnId: string): Promise<void> {
	return completeTurnOnServer({ data: turnId });
}

const recordPayoutOnServer = createServerFn({ method: "POST" })
	.validator((input: { turnId: string; amount: number }) => input)
	.handler(async ({ data: { turnId, amount } }): Promise<void> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		await recordPayoutOnBackend(session.accessToken, turnId, amount);
	});

export async function recordPayout(input: {
	turnId: string;
	amount: number;
}): Promise<void> {
	return recordPayoutOnServer({ data: input });
}

const fetchOutstandingFromBackend = createServerFn({ method: "GET" })
	.validator((tontineId: string) => tontineId)
	.handler(async ({ data: tontineId }): Promise<Outstanding> => {
		const session = readSessionCookie();
		if (!session) throw new Error("Not authenticated");
		return fetchOutstanding(session.accessToken, tontineId);
	});

export const cycleQueries = {
	/** Payments and payouts still to be made, in every cycle. */
	outstanding: (tontineId: string) =>
		queryOptions({
			queryKey: ["tontine", tontineId, "outstanding"] as const,
			queryFn: () => fetchOutstandingFromBackend({ data: tontineId }),
		}),

	current: (tontineId: string) =>
		queryOptions({
			queryKey: ["tontine", tontineId, "cycle"] as const,
			queryFn: () => getCurrentCycle(tontineId),
		}),

	history: (tontineId: string) =>
		queryOptions({
			queryKey: ["tontine", tontineId, "cycles"] as const,
			queryFn: () => listCycleHistory(tontineId),
		}),
};
