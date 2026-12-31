import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "#/components/ui/button.tsx";
import { Input } from "#/components/ui/input.tsx";
import { Label } from "#/components/ui/label.tsx";
import { inviteLink } from "#/features/tontines/invite-link";
import { m } from "#/paraglide/messages";

export function InviteLinkField({ tontineId }: { tontineId: string }) {
	const id = useId();
	// The site's address is only known in the browser.
	const [link, setLink] = useState("");
	useEffect(
		() => setLink(inviteLink(window.location.origin, tontineId)),
		[tontineId],
	);

	async function copy() {
		try {
			await navigator.clipboard.writeText(link);
			toast.success(m.invite_link_copied());
		} catch {
			toast.error(m.invite_link_copy_error());
		}
	}

	return (
		<div className="flex w-full flex-col gap-2">
			<Label htmlFor={id}>{m.invite_link_label()}</Label>
			<div className="flex gap-2">
				<Input
					id={id}
					readOnly
					className="text-foreground"
					value={link}
					onFocus={(event) => event.target.select()}
				/>
				<Button
					type="button"
					variant="outline"
					className="text-foreground"
					onClick={copy}
				>
					{m.invite_link_copy_cta()}
				</Button>
			</div>
		</div>
	);
}
