import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	CalendarDaysIcon,
	RefreshCwIcon,
	XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Finance } from "@/components/marketplace/finance";
import { ConsultationRoom } from "@/components/marketplace/room";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { WorkspaceHeading } from "@/components/workspace-heading";
import { useCancelBooking, useClientBookings } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import {
	canChangeBooking,
	formatPrice,
	formatTimeRange,
	messageFrom,
} from "@/lib/format";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/client/bookings/$bookingId")({
	component: BookingDetailRoute,
	head: () => ({ meta: [{ title: "Session Details | Laxiriir Expert" }] }),
});

function BookingDetailRoute() {
	return (
		<ProtectedPage roles={["client"]}>
			<PageShell>
				<BookingDetailPage />
			</PageShell>
		</ProtectedPage>
	);
}

function BookingDetailPage() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const { bookingId } = Route.useParams();
	const navigate = useNavigate();
	const bookingsQuery = useClientBookings();
	const cancelMutation = useCancelBooking();
	const booking = bookingsQuery.data?.bookings.find(
		(item) => item.id === bookingId,
	);
	const error = bookingsQuery.error ?? cancelMutation.error;

	async function cancelBooking() {
		await cancelMutation.mutateAsync(bookingId);
		toast.success(tr("Your session was cancelled."));
		await navigate({ to: "/client/bookings" });
	}

	if (bookingsQuery.isPending) {
		return <Skeleton className="min-h-96" />;
	}

	if (!booking) {
		return (
			<Empty className="bg-card min-h-96 border">
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<CalendarDaysIcon />
					</EmptyMedia>
					<EmptyTitle>{tr("Session not found")}</EmptyTitle>
					<EmptyDescription>
						{tr(
							"This booking does not exist or no longer belongs to your account.",
						)}
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					<Button asChild variant="outline">
						<Link to="/client/bookings">{tr("Return to sessions")}</Link>
					</Button>
				</EmptyContent>
			</Empty>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<Button asChild className="w-fit" variant="ghost">
				<Link to="/client/bookings">
					<ArrowLeftIcon data-icon="inline-start" />
					{tr("Back to sessions")}
				</Link>
			</Button>
			<WorkspaceHeading
				description={tr(
					"Review the schedule, expert, and current booking status.",
				)}
				eyebrow={tr("Session details")}
				title={dashboardDate(booking.startsAt, locale, { dateStyle: "full" })}
			/>
			{error ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to update this session")}</AlertTitle>
					<AlertDescription>
						{messageFrom(error, tr("Please try again."))}
					</AlertDescription>
				</Alert>
			) : null}
			<ConsultationRoom id={booking.id} key={booking.id} />
			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
				<Card>
					<CardHeader>
						<div className="flex items-center gap-4">
							<Avatar size="lg">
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
						<CardAction>
							<Badge
								variant={
									booking.status === "confirmed" ? "default" : "secondary"
								}
							>
								{tr(booking.status)}
							</Badge>
						</CardAction>
					</CardHeader>
					<CardContent className="flex flex-col gap-5">
						<div className="grid gap-4 sm:grid-cols-2">
							<div>
								<p className="text-muted-foreground text-sm">{tr("Date")}</p>
								<p className="font-medium">
									{dashboardDate(booking.startsAt, locale, {
										dateStyle: "full",
									})}
								</p>
							</div>
							<div>
								<p className="text-muted-foreground text-sm">{tr("Time")}</p>
								<p className="font-medium">
									{formatTimeRange(booking.startsAt, booking.endsAt)}
								</p>
							</div>
							<div>
								<p className="text-muted-foreground text-sm">
									{tr("Session fee")}
								</p>
								{booking.terms && (
									<p className="text-sm">
										{booking.terms.service.name} ·{" "}
										{booking.terms.service.format} ·{" "}
										{booking.terms.service.minutes} {tr("min · Changes close")}{" "}
										{booking.terms.policy.cancellationHours}{" "}
										{tr("hours before start ·")}{" "}
										{booking.terms.policy.reschedules -
											(booking.reschedules ?? 0)}{" "}
										{tr("reschedules left")}
									</p>
								)}
								<p className="font-medium">
									{formatPrice(booking.expert.hourlyRateCents)}
								</p>
							</div>
							<div>
								<p className="text-muted-foreground text-sm">{tr("Booked")}</p>
								<p className="font-medium">
									{dashboardDate(booking.createdAt, locale)}
								</p>
							</div>
						</div>
						<Separator />
						<div className="flex flex-wrap gap-3">
							<Button asChild variant="outline">
								<Link params={{ id: booking.expert.id }} to="/experts/$id">
									{tr("View expert profile")}
								</Link>
							</Button>
							{canChangeBooking(
								booking.startsAt,
								booking.status,
								booking.terms?.policy.cancellationHours,
							) &&
							(!booking.terms ||
								(booking.reschedules ?? 0) <
									booking.terms.policy.reschedules) ? (
								<Button asChild variant="outline">
									<Link to="/client/bookings">
										<RefreshCwIcon data-icon="inline-start" />
										{tr("Reschedule")}
									</Link>
								</Button>
							) : null}
							{!booking.terms &&
							canChangeBooking(booking.startsAt, booking.status) ? (
								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button variant="destructive">
											<XIcon data-icon="inline-start" />
											{tr("Cancel session")}
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle>
												{tr("Cancel this session?")}
											</AlertDialogTitle>
											<AlertDialogDescription>
												{tr(
													"The time becomes available to other clients. This cannot be undone.",
												)}
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel>
												{tr("Keep session")}
											</AlertDialogCancel>
											<AlertDialogAction
												disabled={cancelMutation.isPending}
												onClick={() => void cancelBooking()}
												variant="destructive"
											>
												{cancelMutation.isPending ? (
													<Spinner data-icon="inline-start" />
												) : null}
												{tr("Cancel session")}
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>
							) : null}
						</div>
					</CardContent>
				</Card>

				<Finance audience="client" account={booking.id} />
			</div>
		</div>
	);
}
