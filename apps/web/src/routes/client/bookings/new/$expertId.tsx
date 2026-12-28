import type { Policy } from "@repo/contracts/marketplace";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon, CalendarDaysIcon, CheckIcon } from "lucide-react";
import { useState } from "react";
import { Sponsored } from "@/components/marketplace/promotions";
import { useResource } from "@/components/marketplace/shared";
import { PageShell } from "@/components/page-shell";
import { ProtectedPage } from "@/components/protected-page";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WorkspaceHeading } from "@/components/workspace-heading";
import {
	useCreateBooking,
	useExpertAvailability,
	useExperts,
} from "@/hooks/use-consultations";
import { bookingSlots } from "@/lib/booking-slots";
import { dashboardDate } from "@/lib/dashboard-date";
import { formatPrice, formatTimeRange, messageFrom } from "@/lib/format";
import {
	useText as useDashboardText,
	useLanguage,
	useText,
} from "@/lib/language";

export const Route = createFileRoute("/client/bookings/new/$expertId")({
	validateSearch: (search: Record<string, unknown>): { slotId?: number } => {
		const parsed =
			typeof search.slotId === "string" ? Number(search.slotId) : search.slotId;
		return {
			slotId:
				typeof parsed === "number" && Number.isSafeInteger(parsed) && parsed > 0
					? parsed
					: undefined,
		};
	},
	component: NewBookingRoute,
	head: () => ({ meta: [{ title: "Book a Session | Laxiriir Expert" }] }),
});

function NewBookingRoute() {
	return (
		<ProtectedPage roles={["client"]}>
			<PageShell>
				<NewBookingPage />
			</PageShell>
		</ProtectedPage>
	);
}

function NewBookingPage() {
	const locale = useLanguage();
	const tr = useDashboardText();
	const t = useText();
	const { expertId } = Route.useParams();
	const { slotId } = Route.useSearch();
	const navigate = useNavigate();
	const expertsQuery = useExperts();
	const availabilityQuery = useExpertAvailability(expertId, {
		refetchOnMount: "always",
	});
	const bookingMutation = useCreateBooking();
	const expert = expertsQuery.data?.experts.find(
		(item) => item.id === expertId,
	);
	const { slots, selected } = bookingSlots(
		availabilityQuery.data?.slots ?? [],
		expertId,
		slotId,
	);
	const [choice, choose] = useState("");
	const matches =
		expert?.services?.filter(
			(item) =>
				selected &&
				Date.parse(selected.endsAt) - Date.parse(selected.startsAt) ===
					item.minutes * 60000,
		) ?? [];
	const service = matches.find((item) => item.name === choice) ?? matches[0];
	const termsQuery = useResource<{ terms: Policy; revision: number }>("terms");
	const terms = termsQuery.data?.terms;
	const canConfirm =
		terms &&
		(!expert?.services?.length || service) &&
		selected &&
		availabilityQuery.isSuccess &&
		!availabilityQuery.isFetching &&
		!bookingMutation.isPending;
	const error =
		termsQuery.error ??
		expertsQuery.error ??
		availabilityQuery.error ??
		bookingMutation.error;

	async function confirmBooking() {
		if (!canConfirm || !selected) return;
		if (Date.parse(selected.startsAt) <= Date.now()) {
			await availabilityQuery.refetch();
			return;
		}
		const response = await bookingMutation.mutateAsync({
			availabilitySlotId: selected.id,
			policyRevision: termsQuery.data?.revision,
			service,
		});
		await navigate({
			params: { bookingId: response.booking.id },
			to: "/client/bookings/$bookingId",
		});
	}

	if (expertsQuery.isPending) {
		return <Skeleton className="min-h-96" />;
	}

	if (!expert) {
		return (
			<Empty className="bg-card min-h-96 border">
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<CalendarDaysIcon />
					</EmptyMedia>
					<EmptyTitle>{t("Expert not found")}</EmptyTitle>
					<EmptyDescription>
						{t("This expert is no longer available for booking.")}
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					<Button asChild variant="outline">
						<Link to="/client/experts">{t("Browse experts")}</Link>
					</Button>
				</EmptyContent>
			</Empty>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			<Button asChild className="w-fit" variant="ghost">
				<Link to="/client/experts">
					<ArrowLeftIcon data-icon="inline-start" />
					{t("Back to experts")}
				</Link>
			</Button>
			<WorkspaceHeading
				description={t(
					"Choose an available time and confirm the session details.",
				)}
				eyebrow={t("New booking")}
				title={`${t("Book")} ${expert.displayName}`}
			/>
			{error ? (
				<Alert variant="destructive">
					<AlertTitle>{t("Unable to create this booking")}</AlertTitle>
					<AlertDescription>
						{messageFrom(error, tr("Please try again."))}
					</AlertDescription>
				</Alert>
			) : null}
			<div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.8fr)]">
				<Card>
					<CardHeader>
						<div className="flex items-center gap-4">
							<Avatar size="lg">
								<AvatarImage alt={expert.displayName} src={expert.avatarUrl} />
								<AvatarFallback>
									{expert.displayName.slice(0, 2)}
								</AvatarFallback>
							</Avatar>
							<div className="min-w-0">
								<CardTitle className="truncate">{expert.displayName}</CardTitle>
								<CardDescription>{expert.title}</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						<Badge className="w-fit" variant="secondary">
							{t(expert.category)} <Sponsored until={expert.sponsoredUntil} />
						</Badge>
						<p className="text-muted-foreground text-pretty">{expert.bio}</p>
						<div>
							<p className="text-lg font-semibold">
								{expert.services?.length && !service
									? t("Choose a time")
									: formatPrice(service?.priceCents ?? expert.hourlyRateCents)}
							</p>
							{expert.services?.length ? (
								<fieldset className="grid gap-2">
									<legend>{t("Choose a service")}</legend>
									{expert.services.map((item) => (
										<label
											key={item.name}
											className="has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-ring cursor-pointer rounded-xl border p-3 text-sm leading-relaxed transition-colors has-focus-visible:ring-2 has-disabled:cursor-not-allowed has-disabled:opacity-50"
										>
											<input
												className="accent-primary mr-1 size-4 align-middle"
												type="radio"
												name="service"
												disabled={!matches.includes(item)}
												checked={service === item}
												onChange={() => choose(item.name)}
											/>{" "}
											{item.name} · {t(item.format)} · {item.minutes}{" "}
											{t("min ·")} {formatPrice(item.priceCents)}
										</label>
									))}
									<p className="text-sm">
										{t("Select a time with the same duration as your service.")}
									</p>
								</fieldset>
							) : (
								<p>{t("per session")}</p>
							)}
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>{t("Available times")}</CardTitle>
						<CardDescription>
							{t("Times are shown in your local timezone.")}
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-5">
						{slotId &&
						!selected &&
						availabilityQuery.isSuccess &&
						!availabilityQuery.isFetching ? (
							<p className="text-muted-foreground text-sm" role="status">
								{t("That time is no longer available.")}
								{slots.length > 0 ? t(" Choose another time.") : null}
							</p>
						) : null}
						{availabilityQuery.isPending ? (
							<div className="flex flex-col gap-3">
								<Skeleton className="h-11" />
								<Skeleton className="h-11" />
							</div>
						) : null}
						{!availabilityQuery.isPending && slots.length === 0 ? (
							<Empty>
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<CalendarDaysIcon />
									</EmptyMedia>
									<EmptyTitle>{t("No open times")}</EmptyTitle>
									<EmptyDescription>
										{t("This expert has not published upcoming availability.")}
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						) : null}
						{slots.length > 0 ? (
							<ToggleGroup
								className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-1"
								onValueChange={(value) =>
									void navigate({
										from: Route.fullPath,
										replace: true,
										resetScroll: false,
										search: { slotId: value ? Number(value) : undefined },
									})
								}
								type="single"
								value={selected ? String(selected.id) : ""}
								variant="outline"
							>
								{slots.map((slot) => (
									<ToggleGroupItem
										className="h-auto min-w-0 justify-start py-3 text-left"
										key={slot.id}
										value={String(slot.id)}
									>
										<CalendarDaysIcon />
										<span className="flex min-w-0 flex-col items-start text-left whitespace-normal">
											<span>
												{dashboardDate(slot.startsAt, locale, {
													dateStyle: "full",
												})}
											</span>
											<span className="text-xs font-normal opacity-80">
												{formatTimeRange(slot.startsAt, slot.endsAt)}
											</span>
										</span>
									</ToggleGroupItem>
								))}
							</ToggleGroup>
						) : null}
						{terms && (
							<p className="text-muted-foreground text-sm">
								{t("Simulated payments · Cancel at least")}{" "}
								{terms.cancellationHours} {t("hours ahead for a")}{" "}
								{terms.finance.earlyRefund}
								{t("% refund, or later before start for")} {terms.lateRefund}
								{t("%. Expert cancellation refund")}{" "}
								{terms.finance.expertRefund}
								{t("%. Up to")} {terms.reschedules}{" "}
								{t("reschedules. Disputes close")} {terms.disputeHours}{" "}
								{t("hours after the session.")}
							</p>
						)}
						<Button
							disabled={!canConfirm}
							onClick={() => void confirmBooking()}
						>
							{bookingMutation.isPending ? (
								<Spinner data-icon="inline-start" />
							) : (
								<CheckIcon data-icon="inline-start" />
							)}
							{t("Confirm booking")}
						</Button>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
