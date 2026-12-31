import type { ReactNode } from "react";

import { Avatar, AvatarFallback } from "#/components/ui/avatar.tsx";

function initialsOf(name: string): string {
	return (
		name
			.split(" ")
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase())
			.join("") || "?"
	);
}

/** Avatar + name + email, previously duplicated verbatim inside members.tsx. */
function MemberIdentity({ name, email }: { name: string; email: string }) {
	return (
		<div className="flex items-center gap-2">
			<Avatar className="size-8 shrink-0">
				<AvatarFallback className="text-xs">{initialsOf(name)}</AvatarFallback>
			</Avatar>
			<div className="flex max-w-28 min-w-0 flex-col sm:max-w-none">
				<span className="truncate font-medium">{name}</span>
				<span className="truncate text-xs text-muted-foreground">{email}</span>
			</div>
		</div>
	);
}

/** Avatar + name, for a row where the email would be noise. */
function MemberName({ name, detail }: { name: string; detail?: ReactNode }) {
	return (
		<span className="flex items-center gap-2 font-medium">
			<Avatar aria-hidden className="size-7">
				<AvatarFallback className="text-xs">{initialsOf(name)}</AvatarFallback>
			</Avatar>
			<span className="flex flex-col">
				{name}
				{detail ? (
					<span className="text-xs font-normal text-muted-foreground">
						{detail}
					</span>
				) : null}
			</span>
		</span>
	);
}

export { MemberIdentity, MemberName, initialsOf };
