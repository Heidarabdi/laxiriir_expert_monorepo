import { createFileRoute } from "@tanstack/react-router";
import {
	CalendarCheckIcon,
	ChartNoAxesCombinedIcon,
	UserRoundPlusIcon,
	UsersIcon,
} from "lucide-react";
import {
	ActivityBarChart,
	StatusDonutChart,
} from "@/components/dashboard-charts";
import { BookingReport } from "@/components/marketplace/reports";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceHeading } from "@/components/workspace-heading";
import { useAdminExperts, useAdminUsers } from "@/hooks/use-auth";
import { useAdminBookings } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/admin/analytics")({
	component: AdminAnalyticsRoute,
	head: () => ({ meta: [{ title: "Analytics | Laxiriir Expert" }] }),
});

function AdminAnalyticsRoute() {
	return (
		<ProtectedPage roles={["admin"]}>
			<PageShell>
				<AdminAnalytics />
			</PageShell>
		</ProtectedPage>
	);
}

function AdminAnalytics() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const usersQuery = useAdminUsers();
	const expertsQuery = useAdminExperts();
	const bookingsQuery = useAdminBookings();
	const users = usersQuery.data?.users ?? [];
	const experts = expertsQuery.data?.experts ?? [];
	const bookings = bookingsQuery.data?.bookings ?? [];
	const loading =
		usersQuery.isPending || expertsQuery.isPending || bookingsQuery.isPending;
	const error = usersQuery.error ?? expertsQuery.error ?? bookingsQuery.error;
	const confirmed = bookings.filter(
		(booking) => booking.status === "confirmed",
	);
	const cancelled = bookings.filter(
		(booking) => booking.status === "cancelled",
	);
	const approved = experts.filter(
		(expert) => expert.expertStatus === "approved",
	);
	const monthly = Array.from({ length: 6 }, (_, index) => {
		const date = new Date();
		date.setDate(1);
		date.setMonth(date.getMonth() - 5 + index);
		const sameMonth = (value: string) => {
			const candidate = new Date(value);
			return (
				candidate.getMonth() === date.getMonth() &&
				candidate.getFullYear() === date.getFullYear()
			);
		};
		return {
			label: dashboardDate(date, locale, { month: "short" }),
			primary: users.filter((user) => sameMonth(user.createdAt)).length,
			secondary: bookings.filter((booking) => sameMonth(booking.createdAt))
				.length,
		};
	});
	const stats = [
		{ icon: UsersIcon, label: tr("Users"), value: users.length },
		{
			icon: UserRoundPlusIcon,
			label: tr("Approved experts"),
			value: approved.length,
		},
		{ icon: CalendarCheckIcon, label: tr("Bookings"), value: bookings.length },
		{
			icon: ChartNoAxesCombinedIcon,
			label: tr("Cancellation rate"),
			value:
				bookings.length === 0
					? "0%"
					: `${Math.round((cancelled.length / bookings.length) * 100)}%`,
		},
	];

	return (
		<div className="flex flex-col gap-6">
			<WorkspaceHeading
				description={tr(
					"Measure account growth, marketplace activity, and booking outcomes from live platform records.",
				)}
				eyebrow={tr("Intelligence")}
				title={tr("Analytics")}
			/>
			{error ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load analytics")}</AlertTitle>
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			) : null}
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{stats.map(({ icon: Icon, label, value }) => (
					<Card key={label}>
						<CardHeader>
							<CardDescription>{label}</CardDescription>
							<CardTitle className="text-3xl tabular-nums">
								{loading ? <Skeleton className="h-9 w-14" /> : value}
							</CardTitle>
							<CardAction className="bg-accent text-accent-foreground rounded-lg p-3">
								<Icon />
							</CardAction>
						</CardHeader>
					</Card>
				))}
			</div>
			{!loading && !bookingsQuery.error && (
				<BookingReport bookings={bookings} />
			)}
			<div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(20rem,1fr)]">
				<Card>
					<CardHeader>
						<CardTitle>{tr("Marketplace activity")}</CardTitle>
						<CardDescription>
							{tr("New users and bookings created during the last six months.")}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ActivityBarChart
							data={monthly}
							primaryLabel={tr("New users")}
							secondaryLabel={tr("Bookings")}
						/>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>{tr("Booking outcomes")}</CardTitle>
						<CardDescription>
							{tr("Current confirmed and cancelled booking mix.")}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<StatusDonutChart
							data={[
								{ label: tr("Confirmed"), value: confirmed.length },
								{ label: tr("Cancelled"), value: cancelled.length },
							]}
						/>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
