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
	registerAction: vi.fn(),
}));

import { registerAction } from "#/lib/session-actions";
import { Route as RegisterRouteImport } from "./register";

function renderRegisterPage() {
	const rootRoute = createRootRoute({ component: () => <Outlet /> });
	// `id`/`path` aren't in `.update()`'s public type, only reachable via the
	// same `as any` the generated route tree itself uses to wire file routes.
	const registerRoute = RegisterRouteImport.update({
		id: "/register",
		path: "/register",
		getParentRoute: () => rootRoute,
		// biome-ignore lint/suspicious/noExplicitAny: `id`/`path` aren't in .update()'s public type; the generated route tree uses the same cast.
	} as any);
	// A stub destination so register's needs-confirmation navigation resolves
	// against a real route in this test's tree.
	const loginRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/login",
		validateSearch: (search: Record<string, unknown>) => ({
			notice: search.notice as string | undefined,
		}),
		component: () => null,
	});
	const routeTree = rootRoute.addChildren([registerRoute, loginRoute]);
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/register"] }),
	});
	return { ...render(<RouterProvider router={router} />), router };
}

async function submitRegisterForm() {
	fireEvent.change(
		await screen.findByLabelText(m.register_first_name_label()),
		{
			target: { value: "Ada" },
		},
	);
	fireEvent.change(screen.getByLabelText(m.register_last_name_label()), {
		target: { value: "Lovelace" },
	});
	fireEvent.change(screen.getByLabelText(m.register_email_label()), {
		target: { value: "ada@example.test" },
	});
	fireEvent.change(screen.getByLabelText(m.register_password_label()), {
		target: { value: "supersecretpassword" },
	});
	fireEvent.change(screen.getByLabelText(m.register_confirm_password_label()), {
		target: { value: "supersecretpassword" },
	});
	fireEvent.click(
		screen.getByRole("button", { name: m.register_submit_cta() }),
	);
}

describe("RegisterPage", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it("shows the email-taken message on a conflict failure", async () => {
		vi.mocked(registerAction).mockRejectedValue({ status: 409 });
		renderRegisterPage();

		await submitRegisterForm();

		await waitFor(() => {
			expect(screen.getByRole("alert").textContent).toBe(
				m.register_error_email_taken(),
			);
		});
	});

	it("shows the generic error message on a status-less failure", async () => {
		vi.mocked(registerAction).mockRejectedValue(new Error("network down"));
		renderRegisterPage();

		await submitRegisterForm();

		await waitFor(() => {
			expect(screen.getByRole("alert").textContent).toBe(
				m.register_error_generic(),
			);
		});
	});

	it("navigates to login with a confirm-email notice on needs-confirmation", async () => {
		vi.mocked(registerAction).mockResolvedValue({
			status: "needs-confirmation",
		});
		const { router } = renderRegisterPage();

		await submitRegisterForm();

		await waitFor(() => {
			expect(router.state.location.pathname).toBe("/login");
			expect(router.state.location.search).toMatchObject({
				notice: "confirm-email",
			});
		});
	});
});
