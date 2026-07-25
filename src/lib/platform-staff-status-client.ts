import { useQuery } from "@tanstack/react-query";
import { getPlatformStaffStatus } from "#/lib/get-platform-staff-status";

export const platformStaffStatusQueryKey = ["platform-staff-status"] as const;

/**
 * Fails closed: a query error (e.g. the server-fn RPC itself failing) is
 * treated the same as `isStaff: false`, on top of `getPlatformStaffStatus`
 * already resolving `false` for backend-side failures.
 */
export function usePlatformStaffStatus() {
	const { data, isPending, isError } = useQuery({
		queryKey: platformStaffStatusQueryKey,
		queryFn: () => getPlatformStaffStatus(),
	});

	return {
		isStaff: !isError && (data?.isStaff ?? false),
		isPending,
	};
}
