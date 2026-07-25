import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { ArrowLeftIcon, ChevronDownIcon } from "lucide-react";
import type { ReactNode } from "react";

import { TontineWordmark } from "#/components/brand/logo.tsx";
import type { NavItem } from "#/components/layout/nav-items.ts";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu.tsx";
import { Separator } from "#/components/ui/separator.tsx";
import { tontineQueries } from "#/features/tontines/api";
import SessionHeader from "#/integrations/session/header-user";
import { cn } from "#/lib/utils.ts";
import { m } from "#/paraglide/messages";

const SIDEBAR_LINK_BASE =
	"flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground";
const SIDEBAR_LINK_ACTIVE = "bg-primary/10 text-primary hover:bg-primary/10";

const BOTTOM_LINK_BASE =
	"flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-muted-foreground transition-colors";
const BOTTOM_LINK_ACTIVE = "text-primary";

/**
 * The authenticated chrome: a sticky sidebar rail from `lg` up, a slim top bar
 * plus a fixed bottom tab bar below it — the pattern DESIGN.md §3 specifies.
 *
 * Deliberately no drawer/Sheet: a bottom tab bar removes the hamburger, which
 * removes the focus trap and scroll lock, which is the right trade on the
 * low-end Android / 2G target in DESIGN.md §1.
 *
 * One component serves both the user app and the Back Office (DESIGN.md §3.1
 * — BO shares the design system rather than having its own).
 */
export function AppShell({
	navItems,
	homeTo,
	showTontineSwitcher = false,
	isStaff = false,
	footer,
}: {
	navItems: NavItem[];
	homeTo: NavItem["to"];
	showTontineSwitcher?: boolean;
	isStaff?: boolean;
	footer?: ReactNode;
}) {
	return (
		<div className="min-h-svh lg:grid lg:grid-cols-[16rem_1fr]">
			<a
				href="#main"
				className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
			>
				{m.skip_to_content()}
			</a>

			{/* Desktop rail. `border-r` rather than a shadow — only things floating
			    over the page get elevation. */}
			<aside className="hidden border-r bg-card lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
				<Link
					to={homeTo}
					className="flex items-center border-b px-4 py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<TontineWordmark />
				</Link>

				{showTontineSwitcher ? <TontineSwitcher /> : null}

				<nav
					aria-label={m.nav_primary_label()}
					className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3"
				>
					{navItems.map(({ to, label, icon: Icon }) => (
						<Link
							key={to}
							to={to}
							className={SIDEBAR_LINK_BASE}
							activeProps={{ className: SIDEBAR_LINK_ACTIVE }}
						>
							<Icon className="size-4 shrink-0" />
							<span className="truncate">{label()}</span>
						</Link>
					))}

					{isStaff ? (
						<>
							<Separator className="my-2" />
							<Link
								to="/admin"
								className={SIDEBAR_LINK_BASE}
								activeProps={{ className: SIDEBAR_LINK_ACTIVE }}
							>
								<span className="truncate">{m.nav_backoffice_link()}</span>
							</Link>
						</>
					) : null}

					{footer ? (
						<div className="mt-auto pt-2">
							<Separator className="mb-2" />
							{footer}
						</div>
					) : null}
				</nav>

				<div className="border-t px-3 py-3">
					<SessionHeader variant="sidebar" />
				</div>
			</aside>

			{/* Mobile top bar: brand + account only. Navigation lives at the bottom. */}
			<header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b bg-background px-4 lg:hidden">
				<Link
					to={homeTo}
					className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					<TontineWordmark className="text-base" />
				</Link>
				<SessionHeader variant="compact" isStaff={isStaff} />
			</header>

			<main
				id="main"
				tabIndex={-1}
				className="min-w-0 pb-[calc(4rem+env(safe-area-inset-bottom))] outline-none lg:pb-0"
			>
				<Outlet />
			</main>

			{/* The inset padding needs `viewport-fit=cover` on the viewport meta to
			    resolve to anything — see __root.tsx. */}
			<nav
				aria-label={m.nav_primary_label()}
				className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] shadow-soft-lg lg:hidden"
			>
				<ul className="grid grid-cols-3">
					{navItems.map(({ to, label, shortLabel, icon: Icon }) => (
						<li key={to} className="min-w-0">
							<Link
								to={to}
								className={BOTTOM_LINK_BASE}
								activeProps={{ className: BOTTOM_LINK_ACTIVE }}
							>
								<Icon className="size-5 shrink-0" />
								<span className="w-full truncate px-1 text-center">
									{(shortLabel ?? label)()}
								</span>
							</Link>
						</li>
					))}
				</ul>
			</nav>
		</div>
	);
}

/**
 * Desktop-only: there's no room for it on a 360px bar, and its mobile
 * equivalent is the "back to my tontines" link in the tontine page header.
 */
function TontineSwitcher() {
	const { data: tontines } = useQuery(tontineQueries.mine());

	if (!tontines || tontines.length === 0) return null;

	return (
		<div className="px-3 pt-3">
			<DropdownMenu>
				<DropdownMenuTrigger className="flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-accent">
					<span className="truncate">{m.tontine_switcher_label()}</span>
					<ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="w-56">
					<DropdownMenuLabel>{m.tontine_switcher_label()}</DropdownMenuLabel>
					<DropdownMenuSeparator />
					{tontines.map((tontine) => (
						<DropdownMenuItem key={tontine.id} asChild>
							<Link
								to="/app/tontines/$tontineId/overview"
								params={{ tontineId: tontine.id }}
							>
								<span className="truncate">{tontine.name}</span>
							</Link>
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}

/** Sidebar footer link out of the Back Office and back into the member app. */
export function BackToAppLink() {
	return (
		<Link to="/app/home" className={cn(SIDEBAR_LINK_BASE)}>
			<ArrowLeftIcon className="size-4 shrink-0" />
			<span className="truncate">{m.backoffice_back_to_app()}</span>
		</Link>
	);
}
