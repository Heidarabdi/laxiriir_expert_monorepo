import type { ExpertBookingScope } from "@repo/contracts/consultations";
import {
	createFileRoute,
	Link,
	Outlet,
	useChildMatches,
} from "@tanstack/react-router";
import { CalendarCheckIcon, ClockIcon } from "lucide-react";
import { useState } from "react";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WorkspaceHeading } from "@/components/workspace-heading";
import {
	useExpertBookings,
	useExpertDashboardSummary,
} from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { formatTimeRange } from "@/lib/format";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/expert/sessions")({
	component: ExpertSessionsRoute,
	head: () => ({ meta: [{ title: "Expert Sessions | Laxiriir Expert" }] }),
});

function ExpertSessionsRoute() {
	const children = useChildMatches();
	if (children.length) return <Outlet />;
	return (
		<ProtectedPage requireApprovedExpert roles={["expert"]}>
			<PageShell>
				<ExpertSessions />
			</PageShell>
		</ProtectedPage>
	);
}

function ExpertSessions() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const [scope, setScope] = useState<ExpertBookingScope>("upcoming");
	const bookingsQuery = useExpertBookings(scope);
	const summaryQuery = useExpertDashboardSummary();
	const bookings = bookingsQuery.data?.bookings ?? [];

	return (
		<div className="flex flex-col gap-6">
			<WorkspaceHeading
				description={tr(
					"See confirmed upcoming consultations and your completed or cancelled history.",
				)}
				eyebrow={tr("Expert workspace")}
				title={tr("Sessions")}
			/>
			<Tabs
				onValueChange={(value) =>
					setScope(value === "past" ? "past" : "upcoming")
				}
				value={scope}
			>
				<TabsList>
					<TabsTrigger value="upcoming">
						{tr("Upcoming (")}
						{summaryQuery.data?.upcomingBookings ?? 0})
					</TabsTrigger>
					<TabsTrigger value="past">
						{tr("Past (")}
						{summaryQuery.data?.pastBookings ?? 0})
					</TabsTrigger>
				</TabsList>
			</Tabs>
			{bookingsQuery.isError ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load sessions")}</AlertTitle>
					<AlertDescription>{bookingsQuery.error.message}</AlertDescription>
				</Alert>
			) : null}
			<div className="flex flex-col gap-3">
				{bookingsQuery.isPending ? (
					<>
						<Skeleton className="h-28" />
						<Skeleton className="h-28" />
					</>
				) : null}
				{!bookingsQuery.isPending && bookings.length === 0 ? (
					<Empty className="bg-card min-h-72 border shadow-sm">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<CalendarCheckIcon />
							</EmptyMedia>
							<EmptyTitle>
								{tr("No")} {scope} {tr("sessions")}
							</EmptyTitle>
							<EmptyDescription>
								{scope === "upcoming"
									? tr("Confirmed client bookings will appear here.")
									: tr("Completed and cancelled sessions will appear here.")}
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : null}
				{bookings.map((booking) => (
					<Card key={booking.id}>
						<CardHeader>
							<CardTitle className="flex items-center gap-3">
								<Avatar>
									<AvatarFallback>
										{(booking.client.displayName ?? tr("Client"))
											.slice(0, 2)
											.toUpperCase()}
									</AvatarFallback>
								</Avatar>
								<span>{booking.client.displayName ?? tr("Client")}</span>
							</CardTitle>
							<CardDescription>
								{booking.terms ? (
									<>
										{booking.terms.service.name} ·{" "}
										{booking.terms.service.minutes} {tr("min ·")}{" "}
										{booking.terms.service.format}
									</>
								) : (
									"Consultation with a confirmed client"
								)}
							</CardDescription>
							<CardAction>
								<Badge
									variant={
										booking.status === "cancelled" ? "secondary" : "default"
									}
								>
									{booking.status === "cancelled"
										? tr("Cancelled")
										: scope === "past"
											? tr("Ended")
											: tr("Confirmed")}
								</Badge>
							</CardAction>
						</CardHeader>
						<CardContent>
							<div className="bg-muted/40 grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_auto] sm:items-center">
								<div className="flex items-center gap-3">
									<div className="bg-accent text-accent-foreground rounded-lg p-2.5">
										<CalendarCheckIcon />
									</div>
									<div className="flex flex-col gap-0.5">
										<p className="font-medium">
											{dashboardDate(booking.startsAt, locale, {
												dateStyle: "full",
											})}
										</p>
										<p className="text-muted-foreground text-xs">
											{tr("Your local timezone")}
										</p>
									</div>
								</div>
								<p className="flex items-center gap-2 text-sm font-medium">
									<ClockIcon className="text-primary" />
									{formatTimeRange(booking.startsAt, booking.endsAt)}
								</p>
							</div>
							<Link
								className="text-primary mt-3 inline-block underline"
								to="/expert/sessions/$sessionId"
								params={{ sessionId: booking.id }}
							>
								{tr("Session details")}
							</Link>
						</CardContent>
					</Card>
				))}
			</div>
		</div>
	);
}
