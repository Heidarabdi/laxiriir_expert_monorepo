import { createFileRoute } from "@tanstack/react-router";
import {
	BanknoteIcon,
	CircleDollarSignIcon,
	Clock3Icon,
	ReceiptTextIcon,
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
import { useExpertBookings, useExpertProfile } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { useText as useDashboardText, useLanguage } from "@/lib/language";

export const Route = createFileRoute("/expert/earnings")({
	component: ExpertEarningsRoute,
	head: () => ({ meta: [{ title: "Earnings | Laxiriir Expert" }] }),
});

function ExpertEarningsRoute() {
	return (
		<ProtectedPage requireApprovedExpert roles={["expert"]}>
			<PageShell>
				<ExpertEarnings />
			</PageShell>
		</ProtectedPage>
	);
}

function ExpertEarnings() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const profileQuery = useExpertProfile();
	const upcomingQuery = useExpertBookings("upcoming");
	const pastQuery = useExpertBookings("past");
	const rate = profileQuery.data?.expert.hourlyRateCents ?? 0;
	const upcoming = upcomingQuery.data?.bookings ?? [];
	const history = pastQuery.data?.bookings ?? [];
	const gross = (rows: typeof history) =>
		rows.reduce((sum, b) => sum + (b.terms?.service.priceCents ?? rate), 0);
	const completed = history.filter((booking) => booking.status === "confirmed");
	const cancelled = history.filter((booking) => booking.status === "cancelled");
	const error = profileQuery.error ?? upcomingQuery.error ?? pastQuery.error;
	const loading =
		profileQuery.isPending || upcomingQuery.isPending || pastQuery.isPending;
	const money = (cents: number) =>
		new Intl.NumberFormat(undefined, {
			currency: "USD",
			maximumFractionDigits: 2,
			style: "currency",
		}).format(cents / 100);
	const monthly = Array.from({ length: 6 }, (_, index) => {
		const date = new Date();
		date.setDate(1);
		date.setMonth(date.getMonth() - 5 + index);
		const sessions = completed.filter((booking) => {
			const sessionDate = new Date(booking.startsAt);
			return (
				sessionDate.getMonth() === date.getMonth() &&
				sessionDate.getFullYear() === date.getFullYear()
			);
		});
		return {
			label: dashboardDate(date, locale, { month: "short" }),
			primary: gross(sessions) / 100,
		};
	});
	const stats = [
		{
			icon: CircleDollarSignIcon,
			label: tr("Completed value"),
			value: money(gross(completed)),
		},
		{
			icon: Clock3Icon,
			label: tr("Upcoming value"),
			value: money(gross(upcoming)),
		},
		{
			icon: ReceiptTextIcon,
			label: tr("Completed sessions"),
			value: completed.length,
		},
		{ icon: BanknoteIcon, label: tr("Session rate"), value: money(rate) },
	];

	return (
		<div className="flex flex-col gap-6">
			<WorkspaceHeading
				description={tr(
					"Track the listed value of completed and upcoming consultations from booking records.",
				)}
				eyebrow={tr("Business")}
				title={tr("Earnings")}
			/>
			<Finance audience="expert" />
			{error ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load earnings")}</AlertTitle>
					<AlertDescription>{error.message}</AlertDescription>
				</Alert>
			) : null}
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{stats.map(({ icon: Icon, label, value }) => (
					<Card key={label}>
						<CardHeader>
							<CardDescription>{label}</CardDescription>
							<CardTitle className="text-3xl tabular-nums">
								{loading ? <Skeleton className="h-9 w-16" /> : value}
							</CardTitle>
							<CardAction className="bg-accent text-accent-foreground rounded-lg p-3">
								<Icon />
							</CardAction>
						</CardHeader>
					</Card>
				))}
			</div>
			<div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(22rem,1fr)]">
				<Card>
					<CardHeader>
						<CardTitle>{tr("Completed value trend")}</CardTitle>
						<CardDescription>
							{tr("Listed consultation value over the last six months.")}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ActivityBarChart data={monthly} primaryLabel={tr("USD value")} />
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>{tr("Outcome summary")}</CardTitle>
						<CardDescription>
							{tr("How consultation history affects listed earnings.")}
						</CardDescription>
					</CardHeader>
					<CardContent className="grid grid-cols-2 gap-4">
						<div className="bg-muted rounded-xl p-4">
							<p className="text-muted-foreground text-xs">{tr("Completed")}</p>
							<p className="mt-1 text-2xl font-semibold">{completed.length}</p>
						</div>
						<div className="bg-muted rounded-xl p-4">
							<p className="text-muted-foreground text-xs">{tr("Cancelled")}</p>
							<p className="mt-1 text-2xl font-semibold">{cancelled.length}</p>
						</div>
					</CardContent>
				</Card>
			</div>
			<Card>
				<CardHeader>
					<CardTitle>{tr("Consultation ledger")}</CardTitle>
					<CardDescription>
						{tr("Completed and cancelled sessions used in these figures.")}
					</CardDescription>
				</CardHeader>
				<CardContent>
					{loading ? (
						<Skeleton className="h-64" />
					) : (
						<div className="overflow-x-auto">
							<Table className="record-table">
								<TableHeader>
									<TableRow>
										<TableHead>{tr("Client")}</TableHead>
										<TableHead>{tr("Date")}</TableHead>
										<TableHead>{tr("Status")}</TableHead>
										<TableHead className="text-right">
											{tr("Listed value")}
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{history.map((booking) => (
										<TableRow key={booking.id}>
											<TableCell mobileLabel={tr("Client")}>
												{booking.client.displayName ?? tr("Client")}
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
													{booking.status === "confirmed"
														? tr("Completed")
														: tr("Cancelled")}
												</Badge>
											</TableCell>
											<TableCell
												mobileLabel={tr("Listed value")}
												className="text-right"
											>
												{booking.status === "confirmed"
													? money(booking.terms?.service.priceCents ?? rate)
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
