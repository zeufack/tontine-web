import { describe, expect, it } from "vitest";
import {
	hasPermission,
	TONTINE_PERMISSIONS,
	toTontineMembership,
} from "./permissions";

const ALL_PERMISSIONS = Object.values(TONTINE_PERMISSIONS);
const tontineId = "6f1c2a9e-1b7d-4a53-9a1e-2f3b4c5d6e7f";

// Response bodies recorded from the real backend (seeded roles, real
// PermissionsGuard/AuthorizationService) for zeufack/totine#17.
const responses = {
	creator: {
		tontineId,
		role: "creator",
		permissions: [...ALL_PERMISSIONS].sort(),
	},
	treasurer: {
		tontineId,
		role: "treasurer",
		permissions: [
			"auction:participate",
			"funds:distribute",
			"report:view",
			"tontine:view",
		],
	},
	participant: {
		tontineId,
		role: "participant",
		permissions: ["auction:participate", "tontine:view"],
	},
	publicViewer: { tontineId, role: null, permissions: ["tontine:view"] },
};

describe("toTontineMembership", () => {
	it("keeps the creator's role and full permission set", () => {
		const membership = toTontineMembership(responses.creator);
		expect(membership.role).toBe("creator");
		expect([...membership.permissions].sort()).toEqual(
			[...ALL_PERMISSIONS].sort(),
		);
	});

	it("resolves an assigned admin-tier role with exactly its bundle", () => {
		const membership = toTontineMembership(responses.treasurer);
		expect(membership.role).toBe("treasurer");
		expect(
			hasPermission(membership, TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE),
		).toBe(true);
		expect(hasPermission(membership, TONTINE_PERMISSIONS.MEMBER_MANAGE)).toBe(
			false,
		);
		expect(hasPermission(membership, TONTINE_PERMISSIONS.CYCLE_MANAGE)).toBe(
			false,
		);
	});

	it.each([
		"super_admin",
		"admin",
		"treasurer",
		"moderator",
		"observer",
	] as const)("recognizes the %s role", (role) => {
		expect(toTontineMembership({ tontineId, role, permissions: [] }).role).toBe(
			role,
		);
	});

	it("keeps an active participant's view + auction bundle", () => {
		const membership = toTontineMembership(responses.participant);
		expect(membership.role).toBe("participant");
		expect([...membership.permissions].sort()).toEqual(
			[
				TONTINE_PERMISSIONS.AUCTION_PARTICIPATE,
				TONTINE_PERMISSIONS.TONTINE_VIEW,
			].sort(),
		);
	});

	it("maps a null role to a read-only public viewer", () => {
		const membership = toTontineMembership(responses.publicViewer);
		expect(membership).toEqual({
			role: "public-viewer",
			permissions: [TONTINE_PERMISSIONS.TONTINE_VIEW],
		});
	});

	it("drops permissions this app doesn't know instead of failing", () => {
		const membership = toTontineMembership({
			tontineId,
			role: "admin",
			permissions: ["tontine:view", "tontine:archive"],
		});
		expect(membership.permissions).toEqual([TONTINE_PERMISSIONS.TONTINE_VIEW]);
	});

	it("labels an unrecognized role as unknown but keeps its permissions", () => {
		const membership = toTontineMembership({
			tontineId,
			role: "auditor",
			permissions: ["report:view"],
		});
		expect(membership).toEqual({
			role: "unknown",
			permissions: [TONTINE_PERMISSIONS.REPORT_VIEW],
		});
	});
});
