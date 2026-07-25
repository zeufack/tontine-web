// @vitest-environment jsdom
import {
	createMemoryHistory,
	createRootRoute,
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
	loginAction: vi.fn(),
}));

import { loginAction } from "#/lib/session-actions";
import { Route as LoginRouteImport } from "./login";

function renderLoginPage(initialEntry = "/login") {
	const rootRoute = createRootRoute({ component: () => <Outlet /> });
	// `id`/`path` aren't in `.update()`'s public type, only reachable via the
	// same `as any` the generated route tree itself uses to wire file routes.
	const loginRoute = LoginRouteImport.update({
		id: "/login",
		path: "/login",
		getParentRoute: () => rootRoute,
		// biome-ignore lint/suspicious/noExplicitAny: `id`/`path` aren't in .update()'s public type; the generated route tree uses the same cast.
	} as any);
	const routeTree = rootRoute.addChildren([loginRoute]);
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: [initialEntry] }),
	});
	return render(<RouterProvider router={router} />);
}

async function submitLoginForm() {
	fireEvent.change(await screen.findByLabelText(m.login_email_label()), {
		target: { value: "person@example.test" },
	});
	fireEvent.change(screen.getByLabelText(m.login_password_label()), {
		target: { value: "password123" },
	});
	fireEvent.click(screen.getByRole("button", { name: m.login_submit_cta() }));
}

describe("LoginPage", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it("shows the invalid-credentials message on an unauthorized failure", async () => {
		vi.mocked(loginAction).mockRejectedValue({ status: 401 });
		renderLoginPage();

		await submitLoginForm();

		await waitFor(() => {
			expect(screen.getByRole("alert").textContent).toBe(
				m.login_error_invalid_credentials(),
			);
		});
	});

	it("shows the generic error message on a status-less failure", async () => {
		vi.mocked(loginAction).mockRejectedValue(new Error("network down"));
		renderLoginPage();

		await submitLoginForm();

		await waitFor(() => {
			expect(screen.getByRole("alert").textContent).toBe(
				m.login_error_generic(),
			);
		});
	});

	it("renders the confirm-email notice banner when notice=confirm-email", async () => {
		renderLoginPage("/login?notice=confirm-email");

		expect((await screen.findByRole("status")).textContent).toBe(
			m.login_notice_confirm_email(),
		);
	});

	it("renders no notice banner by default", async () => {
		renderLoginPage();

		await screen.findByLabelText(m.login_email_label());
		expect(screen.queryByRole("status")).toBeNull();
	});
});
