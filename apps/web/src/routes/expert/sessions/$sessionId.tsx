import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	CalendarDaysIcon,
	ClockIcon,
	UserRoundIcon,
} from "lucide-react";
import { ConsultationRoom } from "@/components/marketplace/room";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceHeading } from "@/components/workspace-heading";
import { useExpertBookings } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { formatTimeRange } from "@/lib/format";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/expert/sessions/$sessionId")({
	component: ExpertSessionDetailRoute,
	head: () => ({ meta: [{ title: "Session Details | Laxiriir Expert" }] }),
});

function ExpertSessionDetailRoute() {
	return (
		<ProtectedPage requireApprovedExpert roles={["expert"]}>
			<PageShell>
				<ExpertSessionDetail />
			</PageShell>
		</ProtectedPage>
	);
}

function ExpertSessionDetail() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const { sessionId } = Route.useParams();
	const upcomingQuery = useExpertBookings("upcoming");
	const pastQuery = useExpertBookings("past");
	const booking = [
		...(upcomingQuery.data?.bookings ?? []),
		...(pastQuery.data?.bookings ?? []),
	].find((item) => item.id === sessionId);
	const loading = upcomingQuery.isPending || pastQuery.isPending;
	const error = upcomingQuery.error ?? pastQuery.error;
	return (
		<div className="flex flex-col gap-6">
			<div>
				<Button asChild className="mb-4" size="sm" variant="ghost">
					<Link to="/expert/sessions">
						<ArrowLeftIcon data-icon="inline-start" />
						{tr("Back to sessions")}
					</Link>
				</Button>
				<WorkspaceHeading
					description={tr(
						"Review the client, schedule, and current consultation state.",
					)}
					eyebrow={tr("Consultation")}
					title={tr("Session details")}
				/>
			</div>
			{error ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load session")}</AlertTitle>
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			) : null}
			{loading ? <Skeleton className="h-96" /> : null}
			{!loading && !booking ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Session not found")}</AlertTitle>
					<AlertDescription>
						{tr("This booking is not part of your consultation history.")}
					</AlertDescription>
				</Alert>
			) : null}
			{booking ? (
				<div className="grid min-w-0 gap-6">
					<Card>
						<CardHeader>
							<CardTitle>
								{booking.client.displayName ?? tr("Client consultation")}
							</CardTitle>
							<CardDescription>
								{tr("Booking ID")} {booking.id}
							</CardDescription>
						</CardHeader>
						<CardContent className="grid gap-4 sm:grid-cols-2">
							<div className="bg-muted flex gap-3 rounded-xl p-4">
								<UserRoundIcon className="text-primary" />
								<div>
									<p className="text-muted-foreground text-xs">
										{tr("Client")}
									</p>
									<p className="font-medium">
										{booking.client.displayName ?? tr("Client")}
									</p>
								</div>
							</div>
							<div className="bg-muted flex gap-3 rounded-xl p-4">
								<CalendarDaysIcon className="text-primary" />
								<div>
									<p className="text-muted-foreground text-xs">{tr("Date")}</p>
									<p className="font-medium">
										{dashboardDate(booking.startsAt, locale, {
											dateStyle: "full",
										})}
									</p>
								</div>
							</div>
							<div className="bg-muted flex gap-3 rounded-xl p-4">
								<ClockIcon className="text-primary" />
								<div>
									<p className="text-muted-foreground text-xs">{tr("Time")}</p>
									<p className="font-medium">
										{formatTimeRange(booking.startsAt, booking.endsAt)}
									</p>
								</div>
							</div>
							<div className="bg-muted rounded-xl p-4">
								<p className="text-muted-foreground text-xs">{tr("Status")}</p>
								<Badge
									className="mt-2"
									variant={
										booking.status === "confirmed" ? "default" : "outline"
									}
								>
									{tr(booking.status)}
								</Badge>
							</div>
						</CardContent>
					</Card>
					<ConsultationRoom id={booking.id} key={booking.id} />
				</div>
			) : null}
		</div>
	);
}
