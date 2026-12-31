import { localizeHref } from "#/paraglide/runtime";

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;

export function inviteLink(origin: string, tontineId: string): string {
	return new URL(localizeHref(`/app/join/${tontineId}`), origin).href;
}

/** The tontine id in a pasted invite link, or in the bare id itself. */
export function tontineIdFromInvite(text: string): string | null {
	return text.match(UUID)?.[0] ?? null;
}
