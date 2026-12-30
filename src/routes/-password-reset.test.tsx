// @vitest-environment jsdom
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";

vi.mock("#/lib/session-actions", () => ({
	forgotPasswordAction: vi.fn(),
	resetPasswordAction: vi.fn(),
	verifyEmailAction: vi.fn(),
}));

import {
	forgotPasswordAction,
	resetPasswordAction,
	verifyEmailAction,
} from "#/lib/session-actions";
import { Route as ForgotPasswordRoute } from "./forgot-password";
import { Route as ResetPasswordRoute } from "./reset-password";
import { Route as VerifyEmailRoute } from "./verify-email";

function renderAt(initialEntry: string) {
	const rootRoute = createRootRoute({ component: () => <Outlet /> });
	const fileRoutes = [
		{ path: "/forgot-password", route: ForgotPasswordRoute },
		{ path: "/reset-password", route: ResetPasswordRoute },
		{ path: "/verify-email", route: VerifyEmailRoute },
	].map(({ path, route }) =>
		// biome-ignore lint/suspicious/noExplicitAny: `id`/`path` aren't in .update()'s public type; the generated route tree uses the same cast.
		(route as any).update({ id: path, path, getParentRoute: () => rootRoute }),
	);
	const loginRoute = createRoute({
		path: "/login",
		getParentRoute: () => rootRoute,
		component: () => <p>login page</p>,
	});
	const router = createRouter({
		routeTree: rootRoute.addChildren([...fileRoutes, loginRoute]),
		history: createMemoryHistory({ initialEntries: [initialEntry] }),
	});
	render(<RouterProvider router={router} />);
	return router;
}

async function submitNewPassword(password: string, confirmation = password) {
	fireEvent.change(await screen.findByLabelText(m.reset_password_label()), {
		target: { value: password },
	});
	fireEvent.change(screen.getByLabelText(m.register_confirm_password_label()), {
		target: { value: confirmation },
	});
	fireEvent.click(
		screen.getByRole("button", { name: m.reset_password_submit_cta() }),
	);
}

afterEach(() => {
	cleanup();
	vi.resetAllMocks();
});

describe("ForgotPasswordPage", () => {
	it("confirms without saying whether the account exists", async () => {
		renderAt("/forgot-password");
		fireEvent.change(await screen.findByLabelText(m.login_email_label()), {
			target: { value: "person@example.test" },
		});
		fireEvent.click(
			screen.getByRole("button", { name: m.forgot_password_submit_cta() }),
		);

		expect((await screen.findByRole("status")).textContent).toBe(
			m.forgot_password_sent({ email: "person@example.test" }),
		);
		expect(forgotPasswordAction).toHaveBeenCalledWith({
			data: { email: "person@example.test" },
		});
	});
});

describe("ResetPasswordPage", () => {
	it("changes the password, then goes to login with a notice", async () => {
		const router = renderAt("/reset-password?token=abc");
		await submitNewPassword("a-new-password-1");

		await screen.findByText("login page");
		expect(resetPasswordAction).toHaveBeenCalledWith({
			data: { token: "abc", password: "a-new-password-1" },
		});
		expect(router.state.location.search).toMatchObject({
			notice: "password-changed",
		});
	});

	it("offers a new link when this one no longer works", async () => {
		vi.mocked(resetPasswordAction).mockRejectedValue({ status: 400 });
		renderAt("/reset-password?token=used");
		await submitNewPassword("a-new-password-1");

		expect((await screen.findByRole("alert")).textContent).toBe(
			m.reset_password_invalid_link(),
		);
		screen.getByRole("link", { name: m.reset_password_new_link_cta() });
	});

	it("does not submit passwords that differ", async () => {
		renderAt("/reset-password?token=abc");
		await submitNewPassword("a-new-password-1", "a-new-password-2");

		await screen.findByText(m.validation_passwords_dont_match());
		expect(resetPasswordAction).not.toHaveBeenCalled();
	});

	it("shows no form without a token", async () => {
		renderAt("/reset-password");
		await screen.findByRole("alert");
		expect(screen.queryByLabelText(m.reset_password_label())).toBeNull();
	});
});

describe("VerifyEmailPage", () => {
	it("confirms the address from the link's token", async () => {
		renderAt("/verify-email?token=abc");
		expect((await screen.findByRole("status")).textContent).toBe(
			m.verify_email_success(),
		);
		expect(verifyEmailAction).toHaveBeenCalledWith({ data: { token: "abc" } });
	});

	it("reports a bad link", async () => {
		vi.mocked(verifyEmailAction).mockRejectedValue({ status: 400 });
		renderAt("/verify-email?token=bad");
		await waitFor(() =>
			expect(screen.getByRole("alert").textContent).toBe(
				m.verify_email_invalid_link(),
			),
		);
	});

	it("does not blame the link for an outage", async () => {
		vi.mocked(verifyEmailAction).mockRejectedValue({ status: 500 });
		renderAt("/verify-email?token=abc");
		await waitFor(() =>
			expect(screen.getByRole("alert").textContent).toBe(
				m.login_error_generic(),
			),
		);
	});
});
