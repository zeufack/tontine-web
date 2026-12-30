import { describe, expect, it } from "vitest";
import { ApiError } from "#/lib/backend-client/api-fetch";
import { apiErrorAdapter, startInstance } from "./start";

describe("start", () => {
	it("keeps an API error's status on its way to the browser", () => {
		const sent = JSON.parse(
			JSON.stringify(
				apiErrorAdapter.toSerializable(new ApiError("Unauthorized", 401)),
			),
		);
		expect(apiErrorAdapter.fromSerializable(sent)).toMatchObject({
			message: "Unauthorized",
			status: 401,
		});
	});

	it("keeps cross-site request protection on", async () => {
		const options = await startInstance.getOptions();
		expect(options.requestMiddleware).toHaveLength(1);
	});
});
