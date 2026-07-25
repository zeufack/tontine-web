// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getPlatformStaffStatus } from "#/lib/get-platform-staff-status";
import { usePlatformStaffStatus } from "./platform-staff-status-client";

vi.mock("#/lib/get-platform-staff-status", () => ({
	getPlatformStaffStatus: vi.fn(),
}));

function createWrapper() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	});
	return function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);
	};
}

describe("usePlatformStaffStatus", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	it("resolves isStaff: true for a platform staff user", async () => {
		vi.mocked(getPlatformStaffStatus).mockResolvedValue({ isStaff: true });

		const { result } = renderHook(() => usePlatformStaffStatus(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => expect(result.current.isPending).toBe(false));
		expect(result.current.isStaff).toBe(true);
	});

	it("resolves isStaff: false for a non-staff user", async () => {
		vi.mocked(getPlatformStaffStatus).mockResolvedValue({ isStaff: false });

		const { result } = renderHook(() => usePlatformStaffStatus(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => expect(result.current.isPending).toBe(false));
		expect(result.current.isStaff).toBe(false);
	});

	it("fails closed to isStaff: false when the query itself rejects", async () => {
		vi.mocked(getPlatformStaffStatus).mockRejectedValue(new Error("boom"));

		const { result } = renderHook(() => usePlatformStaffStatus(), {
			wrapper: createWrapper(),
		});

		await waitFor(() => expect(result.current.isPending).toBe(false));
		expect(result.current.isStaff).toBe(false);
	});

	it("reports isStaff: false while the query is still pending", () => {
		vi.mocked(getPlatformStaffStatus).mockReturnValue(new Promise(() => {}));

		const { result } = renderHook(() => usePlatformStaffStatus(), {
			wrapper: createWrapper(),
		});

		expect(result.current.isPending).toBe(true);
		expect(result.current.isStaff).toBe(false);
	});
});
