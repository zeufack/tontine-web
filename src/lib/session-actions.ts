import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { BackendUser } from "#/lib/backend-client";
import {
	backendForgotPassword,
	backendLogin,
	backendLogout,
	backendRegister,
	backendResetPassword,
	backendVerifyEmail,
} from "#/lib/backend-client";
import {
	clearSessionCookie,
	readSessionCookie,
	writeSessionCookie,
} from "#/lib/session-cookie";

export type RegisterResult =
	| { status: "logged-in"; user: BackendUser }
	| { status: "needs-confirmation" };

const loginSchema = z.object({
	email: z.string().email(),
	password: z.string().min(1),
});

export const loginAction = createServerFn({ method: "POST" })
	.validator(loginSchema)
	.handler(async ({ data }) => {
		const result = await backendLogin(data);
		writeSessionCookie(result);
		return result.user;
	});

const registerSchema = z.object({
	email: z.string().email(),
	password: z.string().min(12),
	firstName: z.string().min(1),
	lastName: z.string().min(1),
	phoneNumber: z.string().optional(),
});

export const registerAction = createServerFn({ method: "POST" })
	.validator(registerSchema)
	.handler(async ({ data }): Promise<RegisterResult> => {
		// A real registration failure (validation, duplicate email, server
		// error) — let it throw, handled by the register page's error mapping.
		await backendRegister(data);

		// POST /auth/register returns the created User, not a session — log in
		// immediately after with the same credentials to establish one. This
		// can fail even though the account was created (e.g. the project
		// requires email confirmation before a session can start) — that's not
		// a registration failure, so it's reported as a distinct outcome
		// instead of being allowed to throw.
		try {
			const result = await backendLogin({
				email: data.email,
				password: data.password,
			});
			writeSessionCookie(result);
			return { status: "logged-in", user: result.user };
		} catch {
			return { status: "needs-confirmation" };
		}
	});

export const logoutAction = createServerFn({ method: "POST" }).handler(
	async () => {
		const session = readSessionCookie();
		clearSessionCookie();
		if (!session) return;
		try {
			await backendLogout(session.accessToken);
		} catch (error) {
			// The user is signed out here either way (the session may simply have
			// expired already), so this shouldn't surface as a failed logout.
			console.warn("Backend logout failed", error);
		}
	},
);

export const forgotPasswordAction = createServerFn({ method: "POST" })
	.validator(z.object({ email: z.string().email() }))
	.handler(({ data }) => backendForgotPassword(data.email));

export const resetPasswordAction = createServerFn({ method: "POST" })
	.validator(
		z.object({ token: z.string().min(1), password: z.string().min(12) }),
	)
	.handler(async ({ data }) => {
		await backendResetPassword(data);
		// The backend just ended every session, including this browser's.
		clearSessionCookie();
	});

export const verifyEmailAction = createServerFn({ method: "POST" })
	.validator(z.object({ token: z.string().min(1) }))
	.handler(({ data }) => backendVerifyEmail(data.token));
