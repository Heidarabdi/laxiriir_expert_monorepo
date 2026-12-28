import type { BookingDetail } from "@repo/contracts/consultations";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDaysIcon, RefreshCwIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
	CardContent,
	CardDescription,
	CardFooter,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WorkspaceHeading } from "@/components/workspace-heading";
import {
	useCancelBooking,
	useClientBookings,
	useExpertAvailability,
	useRescheduleBooking,
} from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { canChangeBooking, formatTimeRange, messageFrom } from "@/lib/format";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/client/sessions")({
	component: ClientSessionsRoute,
	head: () => ({ meta: [{ title: "My Sessions | Laxiriir Expert" }] }),
});

function ClientSessionsRoute() {
	return (
		<ProtectedPage roles={["client"]}>
			<PageShell>
				<ClientSessions />
			</PageShell>
		</ProtectedPage>
	);
}

export function ClientSessions() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const bookingsQuery = useClientBookings();
	const cancelMutation = useCancelBooking();
	const rescheduleMutation = useRescheduleBooking();
	const [filter, setFilter] = useState<"all" | "upcoming" | "past">("all");
	const [rescheduling, setRescheduling] = useState<BookingDetail | null>(null);
	const availabilityQuery = useExpertAvailability(
		rescheduling?.expert.id ?? null,
	);
	const bookings = bookingsQuery.data?.bookings ?? [];
	const now = Date.now();
	const filtered = bookings.filter((booking) => {
		if (filter === "upcoming")
			return (
				booking.status === "confirmed" &&
				new Date(booking.startsAt).getTime() > now
			);
		if (filter === "past")
			return (
				booking.status === "cancelled" ||
				new Date(booking.endsAt).getTime() <= now
			);
		return true;
	});
	const error =
		bookingsQuery.error ??
		cancelMutation.error ??
		rescheduleMutation.error ??
		availabilityQuery.error;
	const replacementSlots =
		availabilityQuery.data?.slots.filter(
			(slot) =>
				new Date(slot.startsAt).getTime() - now >=
					(rescheduling?.terms?.policy.cancellationHours ?? 24) * 3600000 &&
				(!rescheduling?.terms ||
					Date.parse(slot.endsAt) - Date.parse(slot.startsAt) ===
						rescheduling.terms.service.minutes * 60000),
		) ?? [];

	async function chooseReplacement(availabilitySlotId: number) {
		if (!rescheduling) return;
		await rescheduleMutation.mutateAsync({
			bookingId: rescheduling.id,
			input: { availabilitySlotId },
		});
		setRescheduling(null);
		toast.success(tr("Your session was rescheduled."));
	}

	async function cancelBooking(bookingId: string) {
		await cancelMutation.mutateAsync(bookingId);
		toast.success(tr("Your session was cancelled."));
	}

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
				<WorkspaceHeading
					description={tr("Review, reschedule, or cancel your saved sessions.")}
					eyebrow={tr("Consultations")}
					title={tr("My sessions")}
				/>
				<Button asChild>
					<Link to="/client/experts">{tr("Book a session")}</Link>
				</Button>
			</div>
			{error ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to update your sessions")}</AlertTitle>
					<AlertDescription>
						{messageFrom(error, tr("Please try again."))}
					</AlertDescription>
				</Alert>
			) : null}
			<Tabs
				onValueChange={(value) => setFilter(value as typeof filter)}
				value={filter}
			>
				<TabsList>
					<TabsTrigger value="all">{tr("All")}</TabsTrigger>
					<TabsTrigger value="upcoming">{tr("Upcoming")}</TabsTrigger>
					<TabsTrigger value="past">{tr("Past")}</TabsTrigger>
				</TabsList>
			</Tabs>
			{bookingsQuery.isPending ? (
				<>
					<Skeleton className="h-44" />
					<Skeleton className="h-44" />
				</>
			) : null}
			{!bookingsQuery.isPending && filtered.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<CalendarDaysIcon />
						</EmptyMedia>
						<EmptyTitle>{tr("No sessions found")}</EmptyTitle>
						<EmptyDescription>
							{tr("Book an available expert and the session will appear here.")}
						</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<Button asChild>
							<Link to="/client/experts">{tr("Browse experts")}</Link>
						</Button>
					</EmptyContent>
				</Empty>
			) : null}
			<div className="grid gap-4">
				{filtered.map((booking) => {
					const changeable = canChangeBooking(
						booking.startsAt,
						booking.status,
						booking.terms?.policy.cancellationHours,
					);
					return (
						<Card key={booking.id}>
							<CardHeader className="flex flex-wrap items-start justify-between gap-3">
								<div className="flex items-center gap-3">
									<Avatar>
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
								<Badge
									variant={
										booking.status === "confirmed" ? "default" : "secondary"
									}
								>
									{tr(booking.status)}
								</Badge>
							</CardHeader>
							<CardContent>
								<p className="font-medium">
									{dashboardDate(booking.startsAt, locale, {
										dateStyle: "full",
									})}
								</p>
								<p className="text-muted-foreground text-sm">
									{formatTimeRange(booking.startsAt, booking.endsAt)}
								</p>
								<Button asChild variant="outline" className="mt-3">
									<Link
										to="/client/bookings/$bookingId"
										params={{ bookingId: booking.id }}
									>
										{tr("Session details")}
									</Link>
								</Button>
							</CardContent>
							{changeable ? (
								<CardFooter className="flex-wrap gap-2 max-sm:[&>*]:w-full">
									<Button
										disabled={
											!!booking.terms &&
											(booking.reschedules ?? 0) >=
												booking.terms.policy.reschedules
										}
										onClick={() =>
											setRescheduling(
												rescheduling?.id === booking.id ? null : booking,
											)
										}
										variant="outline"
									>
										<RefreshCwIcon data-icon="inline-start" />
										{rescheduling?.id === booking.id
											? tr("Close times")
											: tr("Reschedule")}
									</Button>
									{!booking.terms && (
										<AlertDialog>
											<AlertDialogTrigger asChild>
												<Button variant="destructive">
													<XIcon data-icon="inline-start" />
													{tr("Cancel")}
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
														onClick={() => void cancelBooking(booking.id)}
														variant="destructive"
													>
														{cancelMutation.isPending ? <Spinner /> : null}
														{tr("Cancel session")}
													</AlertDialogAction>
												</AlertDialogFooter>
											</AlertDialogContent>
										</AlertDialog>
									)}
								</CardFooter>
							) : null}
							{rescheduling?.id === booking.id ? (
								<CardContent className="border-t pt-4">
									<p className="mb-3 text-sm font-medium">
										{tr("Choose a replacement time")}
									</p>
									<div className="grid gap-2 sm:grid-cols-2">
										{availabilityQuery.isPending ? <Spinner /> : null}
										{replacementSlots.map((slot) => (
											<Button
												disabled={rescheduleMutation.isPending}
												key={slot.id}
												onClick={() => void chooseReplacement(slot.id)}
												variant="outline"
											>
												{dashboardDate(slot.startsAt, locale)} ·{" "}
												{formatTimeRange(slot.startsAt, slot.endsAt)}
											</Button>
										))}
										{!availabilityQuery.isPending &&
										replacementSlots.length === 0 ? (
											<p className="text-muted-foreground text-sm sm:col-span-2">
												{tr("No replacement times are currently available.")}
											</p>
										) : null}
									</div>
								</CardContent>
							) : null}
						</Card>
					);
				})}
			</div>
		</div>
	);
}
