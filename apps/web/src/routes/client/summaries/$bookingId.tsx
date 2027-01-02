import type { RoomView } from "@repo/contracts/room";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	CalendarDaysIcon,
	ClockIcon,
	FileTextIcon,
} from "lucide-react";
import { request } from "@/components/marketplace/shared";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { useCurrentUser } from "@/hooks/use-auth";
import { useClientBookings } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { formatTimeRange } from "@/lib/format";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/client/summaries/$bookingId")({
	component: SummaryRoute,
	head: () => ({ meta: [{ title: "Session Summary | Laxiriir Expert" }] }),
});

function SummaryRoute() {
	return (
		<ProtectedPage roles={["client"]}>
			<PageShell>
				<SessionSummary />
			</PageShell>
		</ProtectedPage>
	);
}

function SessionSummary() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const { bookingId } = Route.useParams();
	const { data: user } = useCurrentUser();
	const bookingsQuery = useClientBookings();
	const booking = bookingsQuery.data?.bookings.find(
		(item) => item.id === bookingId,
	);
	const summaryQuery = useQuery({
		queryKey: ["session-summary", user?.userId, bookingId],
		enabled: !!user && !!booking,
		queryFn: async () => {
			const status = await request<RoomView>(
				"rooms/" + encodeURIComponent(bookingId),
				"POST",
				{ action: "status" },
			);
			return status.summary ?? null;
		},
		gcTime: 0,
		retry: false,
	});
	const summary = summaryQuery.data;
	return (
		<div className="flex flex-col gap-6">
			<div>
				<Button asChild className="mb-4" size="sm" variant="ghost">
					<Link to="/client/bookings">
						<ArrowLeftIcon data-icon="inline-start" />
						{tr("Back to bookings")}
					</Link>
				</Button>
				<WorkspaceHeading
					description={tr(
						"Review the consultation record and available post-session material.",
					)}
					eyebrow={tr("Consultation")}
					title={tr("Session summary")}
				/>
			</div>
			{bookingsQuery.isError ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load summary")}</AlertTitle>
					<AlertDescription>{bookingsQuery.error.message}</AlertDescription>
				</Alert>
			) : null}
			{bookingsQuery.isPending ? <Skeleton className="h-96" /> : null}
			{bookingsQuery.isSuccess && !booking ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Booking not found")}</AlertTitle>
					<AlertDescription>
						{tr("This consultation is not part of your account.")}
					</AlertDescription>
				</Alert>
			) : null}
			{booking ? (
				<div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(19rem,0.8fr)]">
					<Card>
						<CardHeader>
							<div className="flex items-center gap-4">
								<Avatar className="size-14">
									<AvatarImage
										alt={booking.expert.displayName}
										src={booking.expert.avatarUrl}
									/>
									<AvatarFallback>
										{booking.expert.displayName.slice(0, 2)}
									</AvatarFallback>
								</Avatar>
								<div>
									<CardTitle>{booking.expert.displayName}</CardTitle>
									<CardDescription>{booking.expert.title}</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent className="grid gap-4 sm:grid-cols-2">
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
						</CardContent>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<FileTextIcon /> {tr("Expert notes")}
							</CardTitle>
						</CardHeader>
						<CardContent>
							{summaryQuery.isPending ? (
								<Skeleton className="h-20" />
							) : summaryQuery.isError ? (
								<p role="alert">
									{tr("Unable to load summary")}{" "}
									<Button
										variant="outline"
										onClick={() => void summaryQuery.refetch()}
									>
										{tr("Refresh")}
									</Button>
								</p>
							) : summary ? (
								<div className="grid gap-3">
									<time
										className="text-muted-foreground text-sm"
										dateTime={new Date(summary.sharedAt).toISOString()}
									>
										{dashboardDate(new Date(summary.sharedAt), locale, {
											dateStyle: "medium",
											timeStyle: "short",
										})}
									</time>
									<p className="break-words whitespace-pre-wrap">
										{summary.text}
									</p>
								</div>
							) : (
								<div className="grid gap-3">
									<p>
										{tr("No expert summary has been shared for this session.")}
									</p>
									<Button
										variant="outline"
										onClick={() => void summaryQuery.refetch()}
									>
										{tr("Refresh")}
									</Button>
								</div>
							)}
						</CardContent>
					</Card>
				</div>
			) : null}
		</div>
	);
}
