import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import {
	hasPermission,
	TONTINE_PERMISSIONS,
} from "#/features/tontines/permissions";

/**
 * Guards the placeholder /validation and /settings pages. Lets in anyone
 * holding what either page needs (funds:distribute or tontine:edit), matching
 * the tabs shown in the tontine shell. DESIGN.md §3/§4 plans to replace this
 * route-level guard with inline, per-field permission checks.
 */
export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/_admin",
)({
	beforeLoad: ({ context, params }) => {
		const { membership } = context;
		const allowed =
			hasPermission(membership, TONTINE_PERMISSIONS.FUNDS_DISTRIBUTE) ||
			hasPermission(membership, TONTINE_PERMISSIONS.TONTINE_EDIT);
		if (!allowed) {
			throw redirect({
				to: "/app/tontines/$tontineId/overview",
				params: { tontineId: params.tontineId },
				search: { unauthorized: true },
			});
		}
	},
	component: () => <Outlet />,
});
