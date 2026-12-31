import { z } from "zod";
import { apiFetch } from "./api-fetch";

export const turnStatusSchema = z.enum([
	"scheduled",
	"in_progress",
	"completed",
	"skipped",
	"cancelled",
	"pending_auction",
	"auction_open",
]);
export type TurnStatus = z.infer<typeof turnStatusSchema>;

export const beneficiaryStatusSchema = z.enum([
	"designated",
	"confirmed",
	"paid",
	"cancelled",
]);
export type BeneficiaryStatus = z.infer<typeof beneficiaryStatusSchema>;

const backendTurnParticipantSchema = z.object({
	user: z
		.object({
			id: z.string(),
			firstName: z.string().nullable(),
			lastName: z.string().nullable(),
		})
		.nullish(),
});

const backendTurnBeneficiarySchema = z.object({
	status: beneficiaryStatusSchema,
	// `numeric` Postgres columns come back as strings through node-postgres —
	// z.coerce.number() accepts either that or a real number uniformly.
	amountReceived: z.coerce.number(),
});

export const backendTurnSchema = z.object({
	id: z.string(),
	turnNumber: z.number(),
	scheduledDate: z.string(),
	actualDate: z.string().nullable(),
	status: turnStatusSchema,
	contributionAmount: z.coerce.number(),
	// An auction winner's bid, shared out: what everyone else pays less.
	discountPerMember: z.coerce.number().default(0),
	participantId: z.string().nullish(),
	payoutAmount: z.coerce.number().nullable(),
	participant: backendTurnParticipantSchema.nullish(),
	beneficiary: backendTurnBeneficiarySchema.nullish(),
});
export type BackendTurn = z.infer<typeof backendTurnSchema>;

/**
 * Turn schedule for a cycle, ordered by turn number — already carries the
 * participant's name and beneficiary/payout status per turn (no separate
 * `GET /beneficiaries/turn/:id` calls needed).
 */
export async function fetchTurnsForCycle(
	accessToken: string,
	cycleId: string,
): Promise<BackendTurn[]> {
	const raw = await apiFetch(`/turns/cycle/${cycleId}`, accessToken);
	return z.array(backendTurnSchema).parse(raw);
}

const outstandingItemSchema = z.object({
	turnId: z.string(),
	turnNumber: z.number(),
	cycleNumber: z.number(),
	participantId: z.string(),
	userId: z.string(),
	name: z.string(),
	amount: z.number(),
});

const outstandingSchema = z.object({
	payments: z.array(
		outstandingItemSchema.extend({
			/** The turn ended without this payment, so it is a debt. */
			overdue: z.boolean(),
			/** Sent by the member, waiting for approval. */
			submitted: z.boolean(),
		}),
	),
	payouts: z.array(outstandingItemSchema),
});
export type Outstanding = z.infer<typeof outstandingSchema>;

/**
 * Payments to receive and payouts to hand over, across every cycle. Callers
 * without `funds:distribute` only get their own.
 */
export async function fetchOutstanding(
	accessToken: string,
	tontineId: string,
): Promise<Outstanding> {
	return outstandingSchema.parse(
		await apiFetch(`/turns/tontine/${tontineId}/outstanding`, accessToken),
	);
}

/** scheduled -> in_progress; refused while an earlier turn is unfinished. */
export async function startTurn(
	accessToken: string,
	turnId: string,
): Promise<void> {
	await apiFetch(`/turns/${turnId}/start`, accessToken, { method: "POST" });
}

/** in_progress -> completed; missing payments are recorded as owed. */
export async function completeTurn(
	accessToken: string,
	turnId: string,
): Promise<void> {
	await apiFetch(`/turns/${turnId}/complete`, accessToken, { method: "POST" });
}

/** `amount` must be what is still to be paid out (409 otherwise). */
export async function recordPayout(
	accessToken: string,
	turnId: string,
	amount: number,
): Promise<void> {
	await apiFetch(`/turns/${turnId}/payout`, accessToken, {
		method: "POST",
		body: JSON.stringify({ amount }),
	});
}
