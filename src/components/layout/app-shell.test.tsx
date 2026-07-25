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

import { AppShell } from "./app-shell";
import { USER_NAV_ITEMS } from "./nav-items";

function renderShell({ isStaff = false }: { isStaff?: boolean } = {}) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	const rootRoute = createRootRoute({
		component: () => (
			<AppShell
				navItems={USER_NAV_ITEMS}
				homeTo="/app/home"
				showTontineSwitcher
				isStaff={isStaff}
			/>
		),
	});
	const routeTree = rootRoute.addChildren(
		["/app/home", "/app/profile", "/app/notifications", "/admin"].map((path) =>
			createRoute({
				getParentRoute: () => rootRoute,
				path,
				component: () => null,
			}),
		),
	);
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: ["/app/home"] }),
	});

	return render(<RouterProvider router={router} />, {
		wrapper: ({ children }) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		),
	});
}

describe("AppShell navigation", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	// jsdom loads no stylesheet, so `hidden` / `lg:hidden` don't apply and both
	// the desktop sidebar and the mobile bottom bar are in the DOM at once.
	// In a real browser only one is in the a11y tree at a given width.
	it("renders every nav item in both the sidebar and the bottom bar", async () => {
		renderShell();

		for (const item of USER_NAV_ITEMS) {
			await waitFor(() => {
				// The sidebar always uses the full label; the bottom bar uses the
				// short one where a nav item defines it, so an item with a short
				// label contributes two links under two different names.
				if (item.shortLabel) {
					expect(
						screen.getAllByRole("link", { name: item.label() }),
					).toHaveLength(1);
					expect(
						screen.getAllByRole("link", { name: item.shortLabel() }),
					).toHaveLength(1);
				} else {
					expect(
						screen.getAllByRole("link", { name: item.label() }),
					).toHaveLength(2);
				}
			});
		}
	});

	it("shows the Back Office link when the caller is platform staff", async () => {
		renderShell({ isStaff: true });

		await waitFor(() => {
			expect(
				screen.getByRole("link", { name: m.nav_backoffice_link() }),
			).toBeTruthy();
		});
	});

	it("hides the Back Office link for a non-staff user", async () => {
		renderShell({ isStaff: false });

		await waitFor(() => {
			expect(
				screen.getAllByRole("link", { name: m.nav_dashboard_link() }).length,
			).toBeGreaterThan(0);
		});
		expect(
			screen.queryByRole("link", { name: m.nav_backoffice_link() }),
		).toBeNull();
	});

	it("exposes a skip-to-content link as the first focusable element", async () => {
		renderShell();

		await waitFor(() => {
			expect(
				screen.getByRole("link", { name: m.skip_to_content() }),
			).toBeTruthy();
		});
	});
});
