import { expect, it, vi } from "vitest";

vi.mock("./api-fetch", () => ({ apiFetch: vi.fn() }));

import { apiFetch } from "./api-fetch";
import { fetchCurrentCycle } from "./cycles";

it("reports no current cycle when the backend answers with nothing", async () => {
	vi.mocked(apiFetch).mockResolvedValue(undefined);
	expect(await fetchCurrentCycle("token", "tontine")).toBeNull();
});
