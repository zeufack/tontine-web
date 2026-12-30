import { useRouteContext } from "@tanstack/react-router";
import { hasPermission, type TontinePermission } from "./permissions";

/**
 * The caller's role and permissions in the current tontine, as resolved by
 * the backend for the per-tontine route (see `getTontineMembership`). Gate UI
 * with `has(...)`, naming the permission the backend enforces for the action;
 * `role` is for display only.
 */
export function useTontineRole() {
	const { membership } = useRouteContext({
		from: "/_authenticated/app/tontines/$tontineId",
	});
	return {
		role: membership.role,
		has: (permission: TontinePermission) =>
			hasPermission(membership, permission),
	};
}
