import { createFileRoute } from "@tanstack/react-router";
import {
	CalendarClockIcon,
	CircleDollarSignIcon,
	ReceiptTextIcon,
} from "lucide-react";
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
import { useClientBookings } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/client/billing")({
	component: BillingRoute,
	head: () => ({ meta: [{ title: "Billing | Laxiriir Expert" }] }),
});

function BillingRoute() {
	return (
		<ProtectedPage roles={["client"]}>
			<PageShell>
				<ClientBilling />
			</PageShell>
		</ProtectedPage>
	);
}

function ClientBilling() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const bookingsQuery = useClientBookings();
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
	const money = (cents: number) =>
		new Intl.NumberFormat(undefined, {
			currency: "USD",
			maximumFractionDigits: 2,
			style: "currency",
		}).format(cents / 100);
	const bookingValue = (items: typeof bookings) =>
		items.reduce((total, booking) => total + booking.expert.hourlyRateCents, 0);
	const stats = [
		{
			icon: ReceiptTextIcon,
			label: tr("Completed value"),
			value: money(bookingValue(completed)),
		},
		{
			icon: CalendarClockIcon,
			label: tr("Upcoming value"),
			value: money(bookingValue(upcoming)),
		},
		{
			icon: CircleDollarSignIcon,
			label: tr("Total listed value"),
			value: money(
				bookingValue(
					bookings.filter((booking) => booking.status === "confirmed"),
				),
			),
		},
	];
	return (
		<div className="flex flex-col gap-6">
			<WorkspaceHeading
				description={tr(
					"Review the listed value attached to your consultation history.",
				)}
				eyebrow={tr("Account")}
				title={tr("Billing")}
			/>
			<Finance audience="client" />
			{bookingsQuery.isError ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load billing history")}</AlertTitle>
					<AlertDescription>{bookingsQuery.error.message}</AlertDescription>
				</Alert>
			) : null}
			<div className="grid gap-4 md:grid-cols-3">
				{stats.map(({ icon: Icon, label, value }) => (
					<Card key={label}>
						<CardHeader>
							<CardDescription>{label}</CardDescription>
							<CardTitle className="text-3xl tabular-nums">
								{bookingsQuery.isPending ? (
									<Skeleton className="h-9 w-20" />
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
					<CardTitle>{tr("Consultation value history")}</CardTitle>
					<CardDescription>
						{tr(
							"Booked sessions and the profile rate recorded with each expert.",
						)}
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
										<TableHead>{tr("Expert")}</TableHead>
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
											<TableCell mobileLabel={tr("Expert")}>
												<p className="font-medium">
													{booking.expert.displayName}
												</p>
												<p className="text-muted-foreground text-xs">
													{booking.expert.title}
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
												{booking.status === "confirmed"
													? money(booking.expert.hourlyRateCents)
													: money(0)}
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
