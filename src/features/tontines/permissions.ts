import type { BackendTontinePermissions } from "#/lib/backend-client/tontines";

/**
 * Mirrors the backend's `Permission` enum (`src/modules/auth/rbac/
 * permission.enum.ts`). Gate UI by these, not by role names (DESIGN.md §4):
 * each check should name the permission the backend enforces for the action.
 */
export const TONTINE_PERMISSIONS = {
	TONTINE_VIEW: "tontine:view",
	TONTINE_EDIT: "tontine:edit",
	TONTINE_DELETE: "tontine:delete",
	MEMBER_MANAGE: "member:manage",
	POSITION_REQUEST_APPROVE: "position_request:approve",
	CYCLE_MANAGE: "cycle:manage",
	FUNDS_DISTRIBUTE: "funds:distribute",
	REPORT_VIEW: "report:view",
	AUCTION_PARTICIPATE: "auction:participate",
} as const;
export type TontinePermission =
	(typeof TONTINE_PERMISSIONS)[keyof typeof TONTINE_PERMISSIONS];

/** Mirrors the backend's per-tontine `Role` enum (`rbac/role.enum.ts`). */
export const TONTINE_ROLES = [
	"creator",
	"super_admin",
	"admin",
	"treasurer",
	"moderator",
	"observer",
	"participant",
] as const;
export type TontineRole = (typeof TONTINE_ROLES)[number];

/**
 * - A backend role name.
 * - `"public-viewer"`: no role; read-only access because the tontine is public.
 * - `"unknown"`: a role this app doesn't know yet. Its permissions still
 *   apply, since gating never depends on the label.
 */
export type TontineRoleLabel = TontineRole | "public-viewer" | "unknown";

export interface TontineMembership {
	role: TontineRoleLabel;
	permissions: TontinePermission[];
}

const KNOWN_PERMISSIONS = new Set<string>(Object.values(TONTINE_PERMISSIONS));
const KNOWN_ROLES = new Set<string>(TONTINE_ROLES);

/**
 * Maps `GET /tontines/:id/me/permissions` to the membership the UI gates on.
 * The backend is the single source of truth: this only narrows strings to the
 * values this app understands. Unknown permissions are dropped, which can
 * only hide a control (fail closed); the backend still enforces every action.
 */
export function toTontineMembership(
	response: BackendTontinePermissions,
): TontineMembership {
	const permissions = response.permissions.filter(
		(permission): permission is TontinePermission =>
			KNOWN_PERMISSIONS.has(permission),
	);

	let role: TontineRoleLabel;
	if (response.role === null) {
		role = "public-viewer";
	} else if (KNOWN_ROLES.has(response.role)) {
		role = response.role as TontineRole;
	} else {
		role = "unknown";
	}

	return { role, permissions };
}

export function hasPermission(
	membership: TontineMembership,
	permission: TontinePermission,
): boolean {
	return membership.permissions.includes(permission);
}
