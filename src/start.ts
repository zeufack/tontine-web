import { createSerializationAdapter } from "@tanstack/react-router";
import { createCsrfMiddleware, createStart } from "@tanstack/react-start";
import { ApiError } from "#/lib/backend-client/api-error";

/**
 * By default only an error's `message` reaches the browser from a server
 * function. This keeps `status` too, which the pages use to tell e.g. a wrong
 * password (401) from an outage.
 */
export const apiErrorAdapter = createSerializationAdapter({
	key: "api-error",
	test: (value): value is ApiError => value instanceof ApiError,
	toSerializable: ({ message, status }) => ({ message, status }),
	fromSerializable: ({ message, status }) => new ApiError(message, status),
});

// TanStack Start adds this by default only when there is no start.ts.
const csrfMiddleware = createCsrfMiddleware({
	filter: (ctx) => ctx.handlerType === "serverFn",
});

export const startInstance = createStart(() => ({
	requestMiddleware: [csrfMiddleware],
	serializationAdapters: [apiErrorAdapter],
}));
