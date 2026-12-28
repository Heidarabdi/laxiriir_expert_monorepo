import { createFileRoute } from "@tanstack/react-router";
import {
	BanknoteIcon,
	CalendarClockIcon,
	CircleDollarSignIcon,
	RotateCcwIcon,
} from "lucide-react";
import { ActivityBarChart } from "@/components/dashboard-charts";
import { Finance } from "@/components/marketplace/finance";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { WorkspaceHeading } from "@/components/workspace-heading";
import { useAdminBookings } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/admin/finance")({
	component: AdminFinanceRoute,
	head: () => ({ meta: [{ title: "Finance | Laxiriir Expert" }] }),
});

const money = (cents: number) =>
	new Intl.NumberFormat(undefined, {
		currency: "USD",
		maximumFractionDigits: 2,
		style: "currency",
	}).format(cents / 100);

function AdminFinanceRoute() {
	return (
		<ProtectedPage roles={["admin"]}>
			<PageShell>
				<Finance audience="admin" />
				<AdminFinance />
			</PageShell>
		</ProtectedPage>
	);
}

function AdminFinance() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const bookingsQuery = useAdminBookings();
	const bookings = bookingsQuery.data?.bookings ?? [];
	const now = new Date();
	const completed = bookings.filter(
		(booking) =>
			booking.status === "confirmed" && new Date(booking.endsAt) <= now,
	);
	const upcoming = bookings.filter(
		(booking) =>
			booking.status === "confirmed" && new Date(booking.startsAt) > now,
	);
	const cancelled = bookings.filter(
		(booking) => booking.status === "cancelled",
	);
	const bookingValue = (items: typeof bookings) =>
		items.reduce((total, booking) => total + booking.expert.hourlyRateCents, 0);
	const monthly = Array.from({ length: 6 }, (_, index) => {
		const date = new Date();
		date.setDate(1);
		date.setMonth(date.getMonth() - 5 + index);
		const items = completed.filter((booking) => {
			const session = new Date(booking.startsAt);
			return (
				session.getMonth() === date.getMonth() &&
				session.getFullYear() === date.getFullYear()
			);
		});
		return {
			label: dashboardDate(date, locale, { month: "short" }),
			primary: bookingValue(items) / 100,
		};
	});
	const stats = [
		{
			icon: CircleDollarSignIcon,
			label: tr("Completed value"),
			value: money(bookingValue(completed)),
		},
		{
			icon: CalendarClockIcon,
			label: tr("Upcoming value"),
			value: money(bookingValue(upcoming)),
		},
		{
			icon: RotateCcwIcon,
			label: tr("Cancelled value"),
			value: money(bookingValue(cancelled)),
		},
		{
			icon: BanknoteIcon,
			label: tr("Settled payouts"),
			value: "Not connected",
		},
	];

	return (
		<div className="flex flex-col gap-6">
			<WorkspaceHeading
				description={tr(
					"Review marketplace value from booking records and prepare for payment settlement.",
				)}
				eyebrow={tr("Operations")}
				title={tr("Finance")}
			/>
			<Alert>
				<AlertTitle>{tr("Listed session values")}</AlertTitle>
				<AlertDescription>
					{tr(
						"Booking values below are real profile rates, but they do not represent captured payments, fees, refunds, or expert payouts.",
					)}
				</AlertDescription>
			</Alert>
			{bookingsQuery.isError ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load finance data")}</AlertTitle>
					<AlertDescription>{bookingsQuery.error.message}</AlertDescription>
				</Alert>
			) : null}
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{stats.map(({ icon: Icon, label, value }) => (
					<Card key={label}>
						<CardHeader>
							<CardDescription>{label}</CardDescription>
							<CardTitle className="text-2xl tabular-nums">
								{bookingsQuery.isPending ? (
									<Skeleton className="h-8 w-20" />
								) : (
									value
								)}
							</CardTitle>
							<CardAction className="bg-accent text-accent-foreground rounded-lg p-3">
								<Icon />
							</CardAction>
						</CardHeader>
					</Card>
				))}
			</div>
			<Card>
				<CardHeader>
					<CardTitle>{tr("Completed booking value")}</CardTitle>
					<CardDescription>
						{tr("Listed session value over the last six months.")}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<ActivityBarChart data={monthly} primaryLabel={tr("USD value")} />
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>{tr("Value ledger")}</CardTitle>
					<CardDescription>
						{tr("Every booking and the expert rate attached to it.")}
					</CardDescription>
				</CardHeader>
				<CardContent>
					{bookingsQuery.isPending ? (
						<Skeleton className="h-64" />
					) : (
						<div className="overflow-x-auto">
							<Table className="record-table">
								<TableHeader>
									<TableRow>
										<TableHead>{tr("Booking")}</TableHead>
										<TableHead>{tr("Participants")}</TableHead>
										<TableHead>{tr("Date")}</TableHead>
										<TableHead>{tr("Status")}</TableHead>
										<TableHead className="text-right">
											{tr("Listed value")}
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{bookings.map((booking) => (
										<TableRow key={booking.id}>
											<TableCell
												mobileLabel={tr("Booking")}
												className="font-mono text-xs"
											>
												{booking.id.slice(0, 8)}
											</TableCell>
											<TableCell mobileLabel={tr("Participants")}>
												<p>{booking.client.displayName}</p>
												<p className="text-muted-foreground text-xs">
													{tr("with")} {booking.expert.displayName}
												</p>
											</TableCell>
											<TableCell mobileLabel={tr("Date")}>
												{dashboardDate(booking.startsAt, locale)}
											</TableCell>
											<TableCell mobileLabel={tr("Status")}>
												<Badge
													variant={
														booking.status === "confirmed"
															? "default"
															: "outline"
													}
												>
													{tr(booking.status)}
												</Badge>
											</TableCell>
											<TableCell
												mobileLabel={tr("Listed value")}
												className="text-right"
											>
												{money(booking.expert.hourlyRateCents)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
