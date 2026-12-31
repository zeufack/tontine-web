interface NamedUser {
	email: string;
	firstName: string | null;
	lastName: string | null;
}

/** The address the backend gives an account once it is deleted. */
const DELETED_EMAIL = /@deleted\.invalid$/;

export function isDeletedAccount({ email }: Pick<NamedUser, "email">) {
	return DELETED_EMAIL.test(email);
}

/** Null for a deleted account, so that the page can say so in its language. */
export function personName(user: NamedUser): string | null {
	const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
	return name || (isDeletedAccount(user) ? null : user.email);
}
