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
		title: "24-hour flexibility",
		description:
			"Confirmed bookings can be rescheduled to another open slot or cancelled up to 24 hours before start.",
	},
] as const;

function ExpertProfilePage() {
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
							Back to directory
						</Link>
					</Button>
				</div>

				{expertsQuery.isPending ? (
					<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
						<Skeleton className="h-96 rounded-xl" />
						<Skeleton className="h-80 rounded-xl" />
					</div>
				) : !expert ? (
					<Empty className="border bg-card py-16">
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<CalendarDaysIcon />
							</EmptyMedia>
							<EmptyTitle>Expert profile not found</EmptyTitle>
							<EmptyDescription>
								This specialist profile may have been moved or is not currently
								accepting public bookings.
							</EmptyDescription>
						</EmptyHeader>
						<EmptyContent>
							<Button asChild variant="outline">
								<Link to="/experts">Browse expert directory</Link>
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
												{isSaved ? "Saved" : "Save expert"}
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
											<AvatarFallback className="rounded-2xl bg-accent font-medium text-2xl text-accent-foreground">
												{expert.displayName.slice(0, 2).toUpperCase()}
											</AvatarFallback>
										</Avatar>
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<Badge variant="secondary">{expert.category}</Badge>
											</div>
											<h1 className="mt-2 font-semibold text-3xl tracking-tight sm:text-4xl">
												{expert.displayName}
											</h1>
											<p className="mt-1 font-medium text-base text-primary">
												{expert.title}
											</p>
										</div>
									</div>
								</CardHeader>

								<CardContent className="flex flex-col gap-6">
									<Separator />
									<div>
										<h2 className="font-semibold text-base tracking-tight">
											About {expert.displayName}
										</h2>
										<p className="mt-3 whitespace-pre-line text-pretty text-muted-foreground leading-relaxed">
											{expert.bio}
										</p>
									</div>
								</CardContent>
							</Card>

							<Card className="border bg-[var(--revised-section)] shadow-none">
								<CardHeader>
									<CardTitle className="text-lg">
										What comes with every consultation
									</CardTitle>
									<CardDescription>
										Clear expectations from booking through your conversation.
									</CardDescription>
								</CardHeader>
								<CardContent className="grid gap-5 sm:grid-cols-3">
									{consultationHighlights.map((item) => {
										const Icon = item.icon;
										return (
											<div className="flex flex-col gap-2" key={item.title}>
												<span className="flex size-9 items-center justify-center rounded-lg border bg-background text-primary">
													<Icon className="size-4" />
												</span>
												<h3 className="font-semibold text-sm">{item.title}</h3>
												<p className="text-muted-foreground text-xs leading-relaxed">
													{item.description}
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
										<p className="text-muted-foreground text-xs uppercase tracking-wider">
											Listed rate
										</p>
										<CardTitle className="mt-1 text-2xl tabular-nums">
											{formatPrice(expert.hourlyRateCents)}
											<span className="ml-1 font-normal text-muted-foreground text-sm">
												/ session
											</span>
										</CardTitle>
									</div>
									<Badge variant="outline">
										{slots.length}{" "}
										{slots.length === 1 ? "open slot" : "open slots"}
									</Badge>
								</div>
								<CardDescription className="mt-2">
									Times are shown in your local timezone. Select a time below to
									continue.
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
												No open times right now
											</EmptyTitle>
											<EmptyDescription className="text-xs">
												Save this profile or check back soon for newly published
												availability.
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
														<CalendarDaysIcon className="shrink-0 text-primary" />
														<span className="flex flex-col">
															<span className="font-medium text-sm">
																{formatDate(slot.startsAt, "full")}
															</span>
															<span className="font-normal text-muted-foreground text-xs">
																{formatTimeRange(slot.startsAt, slot.endsAt)}
															</span>
														</span>
													</span>
													<ArrowRightIcon className="shrink-0 text-muted-foreground" />
												</Link>
											) : (
												<Link
													to="/login"
													disabled={import.meta.env.MODE === "workers"}
												>
													<span className="flex items-center gap-3">
														<CalendarDaysIcon className="shrink-0 text-primary" />
														<span className="flex flex-col">
															<span className="font-medium text-sm">
																{formatDate(slot.startsAt, "full")}
															</span>
															<span className="font-normal text-muted-foreground text-xs">
																{formatTimeRange(slot.startsAt, slot.endsAt)}
															</span>
														</span>
													</span>
													<ArrowRightIcon className="shrink-0 text-muted-foreground" />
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
												Continue to booking
												<ArrowRightIcon data-icon="inline-end" />
											</Link>
										</Button>
									) : !user ? (
										<Button asChild className="w-full">
											<Link to="/login">
												Sign in to book a session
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
