// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { m } from "#/paraglide/messages";
import { UserAppShell } from "./app-shell";

vi.mock("#/integrations/session/header-user", () => ({
	default: () => null,
}));

vi.mock("#/features/tontines/api", () => ({
	tontineQueries: {
		mine: () => ({
			queryKey: ["tontines", "mine"] as const,
			queryFn: async () => [],
		}),
	},
}));

vi.mock("#/lib/platform-staff-status-client", () => ({
	usePlatformStaffStatus: vi.fn(),
}));

import { usePlatformStaffStatus } from "#/lib/platform-staff-status-client";

function renderShell() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	const rootRoute = createRootRoute({ component: UserAppShell });
	const routeTree = rootRoute.addChildren([
		createRoute({
			getParentRoute: () => rootRoute,
			path: "/app/home",
			component: () => null,
		}),
		createRoute({
			getParentRoute: () => rootRoute,
			path: "/app/profile",
			component: () => null,
		}),
		createRoute({
			getParentRoute: () => rootRoute,
			path: "/app/notifications",
			component: () => null,
		}),
		createRoute({
			getParentRoute: () => rootRoute,
			path: "/admin",
			component: () => null,
		}),
	]);
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/"] }),
	});

	return render(<RouterProvider router={router} />, {
		wrapper: ({ children }) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		),
	});
}

describe("UserAppShell nav", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it("shows the Back Office link when the caller is platform staff", async () => {
		vi.mocked(usePlatformStaffStatus).mockReturnValue({
			isStaff: true,
			isPending: false,
		});

		renderShell();

		await waitFor(() => {
			expect(
				screen.getByRole("link", { name: m.nav_backoffice_link() }),
			).toBeTruthy();
		});
	});

	it("hides the Back Office link for a non-staff user", async () => {
		vi.mocked(usePlatformStaffStatus).mockReturnValue({
			isStaff: false,
			isPending: false,
		});

		renderShell();

		await waitFor(() => {
			expect(
				screen.getByRole("link", { name: m.nav_dashboard_link() }),
			).toBeTruthy();
		});
		expect(
			screen.queryByRole("link", { name: m.nav_backoffice_link() }),
		).toBeNull();
	});

	it("hides the Back Office link while staff status is still pending", async () => {
		vi.mocked(usePlatformStaffStatus).mockReturnValue({
			isStaff: false,
			isPending: true,
		});

		renderShell();

		await waitFor(() => {
			expect(
				screen.getByRole("link", { name: m.nav_dashboard_link() }),
			).toBeTruthy();
		});
		expect(
			screen.queryByRole("link", { name: m.nav_backoffice_link() }),
		).toBeNull();
	});
});
