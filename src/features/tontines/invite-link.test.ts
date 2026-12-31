import { expect, it } from "vitest";
import { inviteLink, tontineIdFromInvite } from "./invite-link";

const ID = "0b7e1c9a-1f2d-4c3b-8a5e-6d7f8a9b0c1d";

it("reads back the tontine from the link it creates", () => {
	const link = inviteLink("https://tontine.example", ID);
	expect(link).toBe(`https://tontine.example/fr/app/join/${ID}`);
	expect(tontineIdFromInvite(` ${link}\n`)).toBe(ID);
});

it("accepts a bare id and refuses anything else", () => {
	expect(tontineIdFromInvite(ID)).toBe(ID);
	expect(tontineIdFromInvite("https://tontine.example/fr/app/home")).toBeNull();
});
