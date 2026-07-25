import { Link } from "@tanstack/react-router";
import { BellRingIcon, RefreshCwIcon, ShieldCheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { TontineWordmark } from "#/components/brand/logo.tsx";
import LocaleSwitcher from "#/components/LocaleSwitcher.tsx";
import { m } from "#/paraglide/messages";

// Message accessors are held as references and called during render — calling
// them at module scope would freeze the locale at import time.
const BRAND_VALUES = [
	{
		id: "transparency",
		icon: ShieldCheckIcon,
		title: m.auth_value_transparency_title,
		body: m.auth_value_transparency_body,
	},
	{
		id: "rotation",
		icon: RefreshCwIcon,
		title: m.auth_value_rotation_title,
		body: m.auth_value_rotation_body,
	},
	{
		id: "reminders",
		icon: BellRingIcon,
		title: m.auth_value_reminders_title,
		body: m.auth_value_reminders_body,
	},
] as const;

/**
 * Split-screen shell shared by login and register: an indigo brand panel
 * beside the form on desktop, collapsing to a slim indigo bar above the form
 * on mobile.
 *
 * The form column is a centered `max-w-sm` stack that grows downward, so it
 * holds login's two fields and register's six equally well — the page scrolls
 * rather than the column, which avoids a nested scroll region on mobile.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
	return (
		<div className="flex min-h-svh flex-col lg:flex-row">
			{/* Mobile: the brand panel reduces to a bar, so the form stays above the fold. */}
			<div className="flex shrink-0 items-center bg-primary px-4 py-3 text-primary-foreground lg:hidden">
				<Link
					to="/"
					className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
				>
					<TontineWordmark className="text-base" />
				</Link>
			</div>

			<aside className="hidden bg-primary p-10 text-primary-foreground lg:flex lg:w-[42%] lg:max-w-[520px] lg:flex-col">
				<Link
					to="/"
					className="w-fit rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
				>
					<TontineWordmark className="text-xl" />
				</Link>

				{/* Centred in the space left under the wordmark — pinning this to the
				    bottom with justify-between leaves an unbalanced gap mid-panel. */}
				<div className="flex flex-1 flex-col justify-center gap-8 py-10">
					<div className="flex flex-col gap-3">
						{/* A <p>, not a heading: this precedes the form's <h1> in DOM order,
						    and the brand panel is marketing chrome, not a document section. */}
						<p className="max-w-sm text-2xl font-semibold tracking-tight">
							{m.auth_brand_tagline()}
						</p>
						<p className="max-w-sm text-sm text-primary-foreground/80">
							{m.auth_brand_subtitle()}
						</p>
					</div>

					<ul className="flex flex-col gap-5">
						{BRAND_VALUES.map(({ id, icon: Icon, title, body }) => (
							<li key={id} className="flex items-start gap-3">
								<span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
									<Icon className="size-5" aria-hidden />
								</span>
								<div className="flex flex-col gap-0.5">
									<p className="text-sm font-semibold">{title()}</p>
									<p className="text-sm text-primary-foreground/75">{body()}</p>
								</div>
							</li>
						))}
					</ul>
				</div>
			</aside>

			<main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
				<div className="flex w-full max-w-sm flex-col gap-6">{children}</div>
				{/* Auth is the one place a visitor can pick a language before a
				    profile exists, so the switcher lives with the form (visible at
				    every breakpoint) rather than in the desktop-only panel. */}
				<LocaleSwitcher compact />
			</main>
		</div>
	);
}
