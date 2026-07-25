import { createStatusBadge } from "#/components/ui/status-badge.tsx";
import type {
	BeneficiaryStatus,
	CycleStatus,
	TurnStatus,
} from "#/features/cycles/api";
import type {
	ContributionStatus,
	MembershipRole,
	ParticipantStatus,
	TontineStatus,
} from "#/lib/mock-data/schemas";
import { m } from "#/paraglide/messages";

/**
 * Every status→badge mapping in the app, in one place, so the same conceptual
 * state ("cancelled", "completed") can't pick a different colour depending on
 * which screen you're looking at.
 */

export const TontineStatusBadge = createStatusBadge<TontineStatus>({
	draft: { tone: "neutral", label: m.tontine_status_draft },
	active: { tone: "success", label: m.tontine_status_active },
	paused: { tone: "pending", label: m.tontine_status_paused },
	completed: { tone: "info", label: m.tontine_status_completed },
	cancelled: { tone: "danger", label: m.tontine_status_cancelled },
});

export const ParticipantStatusBadge = createStatusBadge<ParticipantStatus>({
	pending: { tone: "pending", label: m.member_status_pending },
	active: { tone: "success", label: m.member_status_active },
	suspended: { tone: "danger", label: m.member_status_suspended },
	withdrawn: { tone: "neutral", label: m.member_status_withdrawn },
	completed: { tone: "info", label: m.member_status_completed },
});

export const ContributionStatusBadge = createStatusBadge<ContributionStatus>({
	pending: { tone: "pending", label: m.contribution_status_pending },
	validated: { tone: "success", label: m.contribution_status_validated },
	rejected: { tone: "danger", label: m.contribution_status_rejected },
	failed: { tone: "danger", label: m.contribution_status_failed },
	refunded: { tone: "neutral", label: m.contribution_status_refunded },
});

export const CycleStatusBadge = createStatusBadge<CycleStatus>({
	pending: { tone: "neutral", label: m.cycle_status_pending },
	active: { tone: "success", label: m.cycle_status_active },
	completed: { tone: "info", label: m.cycle_status_completed },
	cancelled: { tone: "danger", label: m.cycle_status_cancelled },
});

export const TurnStatusBadge = createStatusBadge<TurnStatus>({
	scheduled: { tone: "neutral", label: m.turn_status_scheduled },
	in_progress: { tone: "pending", label: m.turn_status_in_progress },
	completed: { tone: "success", label: m.turn_status_completed },
	skipped: { tone: "neutral", label: m.turn_status_skipped },
	cancelled: { tone: "danger", label: m.turn_status_cancelled },
	pending_auction: { tone: "neutral", label: m.turn_status_pending_auction },
	auction_open: { tone: "pending", label: m.turn_status_auction_open },
});

export const BeneficiaryStatusBadge = createStatusBadge<BeneficiaryStatus>({
	designated: { tone: "neutral", label: m.beneficiary_status_designated },
	confirmed: { tone: "pending", label: m.beneficiary_status_confirmed },
	paid: { tone: "success", label: m.beneficiary_status_paid },
	cancelled: { tone: "danger", label: m.beneficiary_status_cancelled },
});

/** Role, not status — `info` keeps it visually distinct without a loud fill. */
export const RoleBadge = createStatusBadge<MembershipRole>({
	admin: { tone: "info", label: m.role_admin },
	member: { tone: "neutral", label: m.role_member },
});
