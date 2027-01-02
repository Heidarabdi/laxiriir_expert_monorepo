import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeftIcon,
	ArrowRightIcon,
	BookmarkCheckIcon,
	BookmarkIcon,
	CalendarDaysIcon,
	ClockIcon,
	MessageSquareIcon,
	ShieldCheckIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Sponsored } from "@/components/marketplace/promotions";
import { PublicShell } from "@/components/public-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-auth";
import { useExpertAvailability, useExperts } from "@/hooks/use-consultations";
import {
	useRemoveSavedExpert,
	useSavedExperts,
	useSaveExpert,
} from "@/hooks/use-engagements";
import {
	formatDate,
	formatPrice,
	formatTimeRange,
	messageFrom,
} from "@/lib/format";
import { useText } from "@/lib/language";

export const Route = createFileRoute("/experts/$id")({
	component: ExpertProfilePage,
	head: () => ({
		meta: [
			{ title: "Expert Profile | Laxiriir Expert" },
			{
				name: "description",
				content:
					"Review expert background, specialty, session rate, and upcoming consultation times.",
			},
		],
	}),
});

const consultationHighlights = [
	{
		icon: ShieldCheckIcon,
		title: "Approved specialist profile",
		description:
			"Every listed practitioner is reviewed before their profile and schedule appear in the public directory.",
	},
	{
		icon: MessageSquareIcon,
		title: "Private booking conversation",
		description:
			"Once booked, share context and questions directly with your expert in a dedicated workspace thread.",
	},
	{
		icon: ClockIcon,
		title: "Booking changes",
		description:
			"Check your booking for its change deadline and remaining reschedules.",
	},
] as const;

function ExpertProfilePage() {
	const t = useText();
	const { id } = Route.useParams();
	const expertsQuery = useExperts();
	const availabilityQuery = useExpertAvailability(id);
	const { data: user } = useCurrentUser();
	const isClient = user?.primaryRole === "client";
	const savedExpertsQuery = useSavedExperts(isClient);
	const saveExpertMutation = useSaveExpert();
	const removeSavedExpertMutation = useRemoveSavedExpert();
	const expert = expertsQuery.data?.experts.find((item) => item.id === id);
	const slots = availabilityQuery.data?.slots ?? [];
	const isSaved = savedExpertsQuery.data?.savedExperts.some(
		(saved) => saved.expert.id === id,
	);

	async function toggleSavedExpert() {
		try {
			if (isSaved) {
				await removeSavedExpertMutation.mutateAsync(id);
				toast.success("Expert removed from saved experts.");
			} else {
				await saveExpertMutation.mutateAsync(id);
				toast.success("Expert saved.");
			}
		} catch (error) {
			toast.error(messageFrom(error, "Unable to update saved experts."));
		}
	}

	return (
		<PublicShell>
			<main
				id="main-content"
				className="landing-revised revised-container min-h-[75svh] py-10 md:py-16"
			>
				<div className="mb-6">
					<Button asChild className="-ml-3 w-fit" variant="ghost">
						<Link to="/experts">
							<ArrowLeftIcon data-icon="inline-start" />
							{t("Back to directory")}
						</Link>
					</Button>
				</div>

				{expertsQuery.isPending ? (
					<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
						<Skeleton className="h-96 rounded-xl" />
						<Skeleton className="h-80 rounded-xl" />
					</div>
				) : !expert ? (
					<Empty className="bg-card border py-16">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<CalendarDaysIcon />
							</EmptyMedia>
							<EmptyTitle>{t("Expert profile not found")}</EmptyTitle>
							<EmptyDescription>
								{t(
									"This specialist profile may have been moved or is not currently accepting public bookings.",
								)}
							</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button asChild variant="outline">
								<Link to="/experts">{t("Browse expert directory")}</Link>
							</Button>
						</EmptyContent>
					</Empty>
				) : (
					<div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
						<div className="flex flex-col gap-6">
							<Card className="shadow-none">
								<CardHeader className="gap-5">
									{isClient ? (
										<CardAction>
											<Button
												disabled={
													saveExpertMutation.isPending ||
													removeSavedExpertMutation.isPending
												}
												onClick={() => void toggleSavedExpert()}
												size="sm"
												variant={isSaved ? "secondary" : "outline"}
											>
												{isSaved ? (
													<BookmarkCheckIcon data-icon="inline-start" />
												) : (
													<BookmarkIcon data-icon="inline-start" />
												)}
												{isSaved ? t("Saved") : t("Save expert")}
											</Button>
										</CardAction>
									) : null}

									<div className="flex flex-col gap-4 sm:flex-row sm:items-center">
										<Avatar className="size-20 shrink-0 rounded-2xl">
											<AvatarImage
												alt={expert.displayName}
												className="object-cover"
												src={expert.avatarUrl}
											/>
											<AvatarFallback className="bg-accent text-accent-foreground rounded-2xl text-2xl font-medium">
												{expert.displayName.slice(0, 2).toUpperCase()}
											</AvatarFallback>
										</Avatar>
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<Badge variant="secondary">
													{t(expert.category)}{" "}
													<Sponsored until={expert.sponsoredUntil} />
												</Badge>
											</div>
											<h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
												{expert.displayName}
											</h1>
											<p className="text-primary mt-1 text-base font-medium">
												{expert.title}
											</p>
										</div>
									</div>
								</CardHeader>

								<CardContent className="flex flex-col gap-6">
									<Separator />
									<div>
										<h2 className="text-base font-semibold tracking-tight">
											{t("About")}
											{expert.displayName}
										</h2>
										<p className="text-muted-foreground mt-3 leading-relaxed text-pretty whitespace-pre-line">
											{expert.bio}
										</p>
										<p className="my-3">
											{[expert.languages, expert.location]
												.filter(Boolean)
												.join(" · ")}
										</p>
										{expert.credentialsChecked && (
											<Badge>{t("Identity and credentials reviewed")}</Badge>
										)}
										{expert.reviews?.length ? (
											<section className="grid gap-3 py-4">
												<h3 className="font-semibold">
													Verified consultations ·{" "}
													{(
														expert.reviews.reduce(
															(sum, r) => sum + r.stars,
															0,
														) / expert.reviews.length
													).toFixed(1)}{" "}
													/ 5 ({expert.reviews.length})
												</h3>
												{expert.reviews.slice(0, 5).map((r) => (
													<blockquote
														key={r.at}
														className="rounded-xl border p-4 break-words"
													>
														<strong>{r.stars} / 5</strong>
														<p>{r.comment}</p>
													</blockquote>
												))}
											</section>
										) : null}
										{expert.services?.map((item) => (
											<div
												className="mt-3 rounded-xl border p-4"
												key={item.name}
											>
												<strong>{item.name}</strong>
												<p>
													{t(item.format)} · {item.minutes} {t("min ·")}{" "}
													{formatPrice(item.priceCents)}
												</p>
											</div>
										))}
									</div>
								</CardContent>
							</Card>

							<Card className="border bg-[var(--revised-section)] shadow-none">
								<CardHeader>
									<CardTitle className="text-lg">
										{t("What comes with every consultation")}
									</CardTitle>
									<CardDescription>
										{t(
											"Clear expectations from booking through your conversation.",
										)}
									</CardDescription>
								</CardHeader>
								<CardContent className="grid gap-5 sm:grid-cols-3">
									{consultationHighlights.map((item) => {
										const Icon = item.icon;
										return (
											<div className="flex flex-col gap-2" key={item.title}>
												<span className="bg-background text-primary flex size-9 items-center justify-center rounded-lg border">
													<Icon className="size-4" />
												</span>
												<h3 className="text-sm font-semibold">
													{t(item.title)}
												</h3>
												<p className="text-muted-foreground text-xs leading-relaxed">
													{t(item.description)}
												</p>
											</div>
										);
									})}
								</CardContent>
							</Card>
						</div>

						<Card className="shadow-none lg:sticky lg:top-8">
							<CardHeader className="border-b pb-5">
								<div className="flex items-baseline justify-between gap-4">
									<div>
										<p className="text-muted-foreground text-xs tracking-wider uppercase">
											{t("Listed rate")}
										</p>
										<CardTitle className="mt-1 text-2xl tabular-nums">
											{expert.services?.length ? t("From ") : ""}
											{formatPrice(expert.hourlyRateCents)}
											<span className="text-muted-foreground ml-1 text-sm font-normal">
												{t("/ session")}
											</span>
										</CardTitle>
									</div>
									<Badge variant="outline">
										{slots.length}{" "}
										{slots.length === 1 ? t("open slot") : t("open slots")}
									</Badge>
								</div>
								<CardDescription className="mt-2">
									{t(
										"Times are shown in your local timezone. Select a time below to continue.",
									)}
								</CardDescription>
							</CardHeader>

							<CardContent className="flex flex-col gap-2.5 pt-5">
								{availabilityQuery.isPending ? (
									<div className="flex flex-col gap-2.5">
										<Skeleton className="h-14 rounded-lg" />
										<Skeleton className="h-14 rounded-lg" />
										<Skeleton className="h-14 rounded-lg" />
									</div>
								) : slots.length === 0 ? (
									<Empty className="border border-dashed py-8">
										<EmptyHeader>
											<EmptyMedia variant="icon">
												<CalendarDaysIcon />
											</EmptyMedia>
											<EmptyTitle className="text-base">
												{t("No open times right now")}
											</EmptyTitle>
											<EmptyDescription className="text-xs">
												{t(
													"Save this profile or check back soon for newly published availability.",
												)}
											</EmptyDescription>
										</EmptyHeader>
									</Empty>
								) : (
									slots.map((slot) => (
										<Button
											asChild
											className="h-auto justify-between px-4 py-3 text-left"
											key={slot.id}
											variant="outline"
										>
											{isClient ? (
												<Link
													params={{ expertId: expert.id }}
													search={{ slotId: slot.id }}
													to="/client/bookings/new/$expertId"
												>
													<span className="flex items-center gap-3">
														<CalendarDaysIcon className="text-primary shrink-0" />
														<span className="flex flex-col">
															<span className="text-sm font-medium">
																{formatDate(slot.startsAt, "full")}
															</span>
															<span className="text-muted-foreground text-xs font-normal">
																{formatTimeRange(slot.startsAt, slot.endsAt)}
															</span>
														</span>
													</span>
													<ArrowRightIcon className="text-muted-foreground shrink-0" />
												</Link>
											) : (
												<Link
													to="/login"
													disabled={import.meta.env.MODE === "workers"}
												>
													<span className="flex items-center gap-3">
														<CalendarDaysIcon className="text-primary shrink-0" />
														<span className="flex flex-col">
															<span className="text-sm font-medium">
																{formatDate(slot.startsAt, "full")}
															</span>
															<span className="text-muted-foreground text-xs font-normal">
																{formatTimeRange(slot.startsAt, slot.endsAt)}
															</span>
														</span>
													</span>
													<ArrowRightIcon className="text-muted-foreground shrink-0" />
												</Link>
											)}
										</Button>
									))
								)}
							</CardContent>

							{slots.length > 0 && import.meta.env.MODE !== "workers" ? (
								<CardFooter className="border-t pt-4">
									{isClient ? (
										<Button asChild className="w-full">
											<Link
												params={{ expertId: expert.id }}
												search={{ slotId: slots[0]?.id }}
												to="/client/bookings/new/$expertId"
											>
												{t("Continue to booking")}
												<ArrowRightIcon data-icon="inline-end" />
											</Link>
										</Button>
									) : !user ? (
										<Button asChild className="w-full">
											<Link to="/login">
												{t("Sign in to book a session")}
												<ArrowRightIcon data-icon="inline-end" />
											</Link>
										</Button>
									) : null}
								</CardFooter>
							) : null}
						</Card>
					</div>
				)}
			</main>
		</PublicShell>
	);
}
