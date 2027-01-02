import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheckIcon, Clock3Icon, MailIcon } from "lucide-react";
import { ApplicationForm } from "@/components/marketplace/applications";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { WorkspaceHeading } from "@/components/workspace-heading";
import { useCurrentUser } from "@/hooks/use-auth";
import { useText as useDashboardText } from "@/lib/language";

export const Route = createFileRoute("/expert/pending")({
	component: ExpertPendingRoute,
	head: () => ({ meta: [{ title: "Expert Review | Laxiriir Expert" }] }),
});

function ExpertPendingRoute() {
	return (
		<ProtectedPage roles={["expert"]}>
			<PageShell>
				<ExpertPending />
			</PageShell>
		</ProtectedPage>
	);
}

function ExpertPending() {
	const tr = useDashboardText();
	const { data: user } = useCurrentUser();
	const status = user?.expertStatus ?? "pending_review";
	const copy =
		status === "rejected"
			? tr(
					"Your application was not approved. Contact support if you need clarification.",
				)
			: status === "suspended"
				? tr(
						"Your expert access is suspended. Contact support to resolve the account review.",
					)
				: tr("Only approved experts can publish services and open slots.");
	const isBlocked = status === "rejected" || status === "suspended";
	return (
		<div className="mx-auto flex max-w-2xl flex-col gap-6">
			<WorkspaceHeading
				description={tr(
					"Your account is active; expert tools unlock after approval.",
				)}
				eyebrow={tr("Expert application")}
				title={tr("Review status")}
			/>
			{status !== "suspended" && <ApplicationForm />}
			<Card>
				<CardHeader className="items-center text-center">
					<div className="bg-accent text-accent-foreground rounded-xl p-4">
						{status === "approved" ? (
							<BadgeCheckIcon className="size-8" />
						) : (
							<Clock3Icon className="size-8" />
						)}
					</div>
					<CardTitle className="capitalize">
						{status.replace("_", " ")}
					</CardTitle>
					<CardDescription>{copy}</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col items-center gap-4 text-center">
					<Badge variant={isBlocked ? "destructive" : "secondary"}>
						{user?.email}
					</Badge>
					<div className="bg-muted/40 text-muted-foreground flex max-w-md items-start gap-3 rounded-xl border p-4 text-left text-sm">
						<MailIcon className="text-primary mt-0.5 shrink-0" />
						<p>
							{tr(
								"You can sign out and return later. We save the review status to your account and show the updated result when you come back.",
							)}
						</p>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
