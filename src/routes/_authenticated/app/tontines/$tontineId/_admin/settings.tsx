import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "#/components/layout/page-header.tsx";
import { m } from "#/paraglide/messages";

export const Route = createFileRoute(
	"/_authenticated/app/tontines/$tontineId/_admin/settings",
)({
	component: SettingsPage,
});

function SettingsPage() {
	return (
		<div className="flex flex-col gap-4">
			<PageHeader as="h2" title={m.tontine_tab_settings()} />
			<p className="text-sm text-muted-foreground">
				{m.tontine_settings_placeholder()}
			</p>
		</div>
	);
}
