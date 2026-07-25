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
			<div className="flex min-w-0 flex-col">
				<span className="truncate font-medium">{name}</span>
				<span className="truncate text-xs text-muted-foreground">{email}</span>
			</div>
		</div>
	);
}

export { MemberIdentity, initialsOf };
