import { createFileRoute } from "@tanstack/react-router";
import { NotificationsWorkspace } from "@/components/notifications-workspace";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { useText as useDashboardText } from "@/lib/language";

export const Route = createFileRoute("/admin/notifications")({
	component: AdminNotificationsRoute,
	head: () => ({ meta: [{ title: "Admin Notifications | Laxiriir Expert" }] }),
});

function AdminNotificationsRoute() {
	const tr = useDashboardText();
	return (
		<ProtectedPage roles={["admin"]}>
			<PageShell>
				<NotificationsWorkspace
					description={tr(
						"Review account and operations activity that needs administrator attention.",
					)}
				/>
			</PageShell>
		</ProtectedPage>
	);
}
