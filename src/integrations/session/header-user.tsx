import { Link } from "@tanstack/react-router";
import { LogOutIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "#/components/ui/avatar.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu.tsx";
import { Skeleton } from "#/components/ui/skeleton.tsx";
import { useSession, useSignOut } from "#/lib/session-client";
import { m } from "#/paraglide/messages";

function initialsOf(firstName?: string, lastName?: string): string {
	return (
		`${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase() ||
		"U"
	);
}

/**
 * `sidebar` — avatar, name and email stacked with an explicit sign-out button,
 * for the desktop rail's footer.
 * `compact` — avatar-only dropdown trigger, for the mobile top bar where
 * there's no room for a name.
 */
export default function SessionHeader({
	variant = "sidebar",
	isStaff = false,
}: {
	variant?: "sidebar" | "compact";
	isStaff?: boolean;
}) {
	const { data: session, isPending } = useSession();
	const signOut = useSignOut();

	function handleSignOut() {
		signOut().catch((error) => {
			console.error("Sign out failed", error);
		});
	}

	if (isPending) {
		return variant === "compact" ? (
			<Skeleton className="size-8 rounded-full" />
		) : (
			<div className="flex items-center gap-2">
				<Skeleton className="size-8 shrink-0 rounded-full" />
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<Skeleton className="h-3 w-24" />
					<Skeleton className="h-3 w-32" />
				</div>
			</div>
		);
	}

	if (!session?.user) return null;

	const { firstName, lastName, email } = session.user;
	const initials = initialsOf(firstName, lastName);
	const fullName = [firstName, lastName].filter(Boolean).join(" ");

	if (variant === "compact") {
		return (
			<DropdownMenu>
				<DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
					<Avatar className="size-8">
						<AvatarFallback className="text-xs">{initials}</AvatarFallback>
					</Avatar>
					<span className="sr-only">{fullName || email}</span>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end" className="w-56">
					<div className="flex flex-col gap-0.5 px-2 py-1.5">
						{fullName ? (
							<span className="truncate text-sm font-medium">{fullName}</span>
						) : null}
						<span className="truncate text-xs text-muted-foreground">
							{email}
						</span>
					</div>
					<DropdownMenuSeparator />
					<DropdownMenuItem asChild>
						<Link to="/app/profile">{m.nav_profile_link()}</Link>
					</DropdownMenuItem>
					{isStaff ? (
						<DropdownMenuItem asChild>
							<Link to="/admin">{m.nav_backoffice_link()}</Link>
						</DropdownMenuItem>
					) : null}
					<DropdownMenuSeparator />
					<DropdownMenuItem onSelect={handleSignOut}>
						<LogOutIcon className="size-4" />
						{m.session_sign_out_cta()}
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		);
	}

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center gap-2">
				<Avatar className="size-8 shrink-0">
					<AvatarFallback className="text-xs">{initials}</AvatarFallback>
				</Avatar>
				<div className="flex min-w-0 flex-col">
					{fullName ? (
						<span className="truncate text-sm font-medium">{fullName}</span>
					) : null}
					<span className="truncate text-xs text-muted-foreground">
						{email}
					</span>
				</div>
			</div>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				className="w-full justify-start text-muted-foreground"
				onClick={handleSignOut}
			>
				<LogOutIcon className="size-4" />
				{m.session_sign_out_cta()}
			</Button>
		</div>
	);
}
