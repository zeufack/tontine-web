import { createFileRoute } from "@tanstack/react-router";
import { UserAppShell } from "#/components/app-shell";

export const Route = createFileRoute("/_authenticated/app")({
	component: UserAppShell,
});
