import type { ReactNode } from "react";

import { initialsOf } from "#/components/tontine/member-identity.tsx";
import type { Turn } from "#/features/cycles/api";
import { cn } from "#/lib/utils.ts";

type SeatState = "done" | "current" | "upcoming";

export interface Seat {
	id: string;
	name: string;
	state: SeatState;
}

const SEAT_FILL = {
	light: {
		done: "fill-primary text-brand",
		current: "fill-brand text-brand-foreground",
		upcoming: "fill-muted text-muted-foreground",
	},
	dark: {
		done: "fill-primary text-brand",
		current: "fill-white text-brand",
		upcoming: "fill-brand-raised text-brand-muted",
	},
} as const;

const SIZE = 200;
const CENTER = SIZE / 2;
const CURRENT_SCALE = 1.25;
const MAX_WITH_INITIALS = 12;

export function seatsOf(turns: Turn[], currentTurnId?: string): Seat[] {
	return turns.map((turn) => ({
		id: turn.id,
		name: turn.participantName ?? "",
		state:
			turn.status === "completed" || turn.status === "skipped"
				? "done"
				: turn.id === currentTurnId
					? "current"
					: "upcoming",
	}));
}

/**
 * The brand mark brought to life: one seat per member, in turn order,
 * clockwise from the top. Decorative, so every page showing it also gives the
 * same information as text.
 */
export function TurnRing({
	seats,
	tone = "light",
	initials = true,
	children,
	className,
}: {
	seats: Seat[];
	/** The colour of the surface behind the ring. */
	tone?: "light" | "dark";
	/** Turn off where the ring is too small to read them. */
	initials?: boolean;
	/** Shown in the middle. */
	children?: ReactNode;
	className?: string;
}) {
	// Seats shrink as the group grows, so neighbours never touch.
	const seatRadius = Math.min(21, (Math.PI * 76 * 0.78) / seats.length);
	const orbit = CENTER - 21 * CURRENT_SCALE;
	const withInitials = initials && seats.length <= MAX_WITH_INITIALS;

	return (
		<div className={cn("relative aspect-square shrink-0", className)}>
			<svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
				<circle
					cx={CENTER}
					cy={CENTER}
					r={orbit}
					fill="none"
					strokeWidth="2"
					className={tone === "dark" ? "stroke-brand-raised" : "stroke-muted"}
				/>
				{seats.map((seat, index) => {
					const angle = (index / seats.length) * 2 * Math.PI - Math.PI / 2;
					const x = CENTER + orbit * Math.cos(angle);
					const y = CENTER + orbit * Math.sin(angle);
					const r =
						seat.state === "current" ? seatRadius * CURRENT_SCALE : seatRadius;
					return (
						<g
							key={seat.id}
							className={cn(
								"origin-center [transform-box:fill-box] motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:fill-mode-backwards",
								SEAT_FILL[tone][seat.state],
							)}
							style={{ animationDelay: `${Math.min(index * 40, 400)}ms` }}
						>
							<circle cx={x} cy={y} r={r} />
							{withInitials && seat.name ? (
								<text
									x={x}
									y={y}
									dy="0.35em"
									textAnchor="middle"
									fontSize={r * 0.72}
									className="fill-current font-semibold"
								>
									{initialsOf(seat.name)}
								</text>
							) : null}
						</g>
					);
				})}
			</svg>
			{children ? (
				<div className="absolute inset-0 flex flex-col items-center justify-center text-center">
					{children}
				</div>
			) : null}
		</div>
	);
}
