import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { TontineWordmark } from "#/components/brand/logo.tsx";
import LocaleSwitcher from "#/components/LocaleSwitcher.tsx";
import { type Seat, TurnRing } from "#/components/tontine/turn-ring.tsx";
import { m } from "#/paraglide/messages";

// The brand panel shows a group partway through its cycle.
const EXAMPLE_SEATS: Seat[] = [
	["Awa Diallo", "done"],
	["Binta Sow", "done"],
	["Chantal Mbarga", "done"],
	["David Eto", "current"],
	["Emma Kone", "upcoming"],
	["Fatou Ndiaye", "upcoming"],
	["Gaston Biya", "upcoming"],
	["Hawa Traore", "upcoming"],
].map(([name, state]) => ({ id: name, name, state }) as Seat);

/**
 * Split-screen shell shared by the account pages: a dark brand panel beside
 * the form on desktop, a slim bar above it on a phone.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-svh flex-col lg:flex-row lg:bg-card">
			{/* Mobile: the brand panel reduces to a bar, so the form stays above the fold. */}
			<div className="flex shrink-0 items-center bg-brand px-4 py-3 text-brand-foreground lg:hidden">
				<Link
					to="/"
					className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground/70"
				>
					<TontineWordmark className="text-base" />
				</Link>
			</div>

			<aside className="hidden bg-brand p-10 text-brand-foreground lg:flex lg:w-[42%] lg:max-w-[520px] lg:flex-col">
				<Link
					to="/"
					className="w-fit rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground/70"
				>
					<TontineWordmark className="text-xl" />
				</Link>

				<div className="flex flex-1 flex-col justify-center gap-12 py-10">
					<TurnRing
						seats={EXAMPLE_SEATS}
						tone="dark"
						className="w-full max-w-80 self-center"
					/>
					<div className="flex flex-col gap-3">
						{/* Not a heading: it comes before the form's <h1>. */}
						<p className="max-w-md text-xl font-semibold tracking-tight">
							{m.auth_brand_tagline()}
						</p>
						<p className="max-w-md text-brand-muted">
							{m.auth_brand_subtitle()}
						</p>
					</div>
				</div>
			</aside>

			<main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
				<div className="flex w-full max-w-sm flex-col gap-6 [&_input]:h-11">
					{children}
				</div>
				{/* Auth is the one place a visitor can pick a language before a
				    profile exists, so the switcher lives with the form (visible at
				    every breakpoint) rather than in the desktop-only panel. */}
				<LocaleSwitcher />
			</main>
		</div>
	);
}
