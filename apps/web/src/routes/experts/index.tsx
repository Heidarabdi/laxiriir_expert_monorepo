import type { ExpertSummary } from "@repo/contracts/consultations";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowRightIcon,
	BookmarkCheckIcon,
	BookmarkIcon,
	RefreshCwIcon,
	SearchIcon,
	XIcon,
} from "lucide-react";
import { useState } from "react";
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
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-auth";
import { useExperts } from "@/hooks/use-consultations";
import {
	useRemoveSavedExpert,
	useSavedExperts,
	useSaveExpert,
} from "@/hooks/use-engagements";
import { searchExperts } from "@/lib/expert-search";
import { formatPrice, messageFrom } from "@/lib/format";
import { useText } from "@/lib/language";

export const Route = createFileRoute("/experts/")({
	validateSearch: (
		search: Record<string, unknown>,
	): { category?: string; q?: string } => ({
		category:
			typeof search.category === "string" && search.category.trim()
				? search.category.trim()
				: undefined,
		q:
			typeof search.q === "string" && search.q.trim()
				? search.q.trim()
				: undefined,
	}),
	component: ExpertsPage,
	head: () => ({
		meta: [
			{ title: "Expert Directory | Laxiriir Expert" },
			{
				name: "description",
				content:
					"Browse approved specialists, filter by specialty, compare rates, and explore available consultation times.",
			},
		],
	}),
});

function ExpertsPage() {
	const t = useText();
	const initialSearch = Route.useSearch();
	const [searchQuery, setSearchQuery] = useState(initialSearch.q ?? "");
	const [selectedCategory, setSelectedCategory] = useState(
		initialSearch.category ?? "",
	);
	const query = useExperts();
	const { data: user } = useCurrentUser();
	const isClient = user?.primaryRole === "client";
	const savedExpertsQuery = useSavedExperts(isClient);
	const saveExpertMutation = useSaveExpert();
	const removeSavedExpertMutation = useRemoveSavedExpert();

	const experts = query.data?.experts ?? [];
	const categories = [
		...new Set(experts.map((expert) => expert.category).filter(Boolean)),
	];
	const savedIds = new Set(
		savedExpertsQuery.data?.savedExperts.map((item) => item.expert.id) ?? [],
	);

	const categoryFiltered = selectedCategory
		? experts.filter((expert) => expert.category === selectedCategory)
		: experts;
	const matches = searchExperts(categoryFiltered, searchQuery);
	const hasActiveFilter = Boolean(searchQuery.trim() || selectedCategory);

	async function handleToggleSave(expert: ExpertSummary) {
		const currentlySaved = savedIds.has(expert.id);
		try {
			if (currentlySaved) {
				await removeSavedExpertMutation.mutateAsync(expert.id);
				toast.success(`Removed ${expert.displayName} from saved experts.`);
			} else {
				await saveExpertMutation.mutateAsync(expert.id);
				toast.success(`Saved ${expert.displayName}.`);
			}
		} catch (error) {
			toast.error(messageFrom(error, "Unable to update saved experts."));
		}
	}

	function clearFilters() {
		setSearchQuery("");
		setSelectedCategory("");
	}

	return (
		<PublicShell>
			<main id="main-content" className="landing-revised min-h-[75svh]">
				<section
					aria-labelledby="directory-heading"
					className="border-b bg-[var(--revised-section)] py-14 md:py-20"
				>
					<div className="revised-container">
						<div className="max-w-2xl">
							<p className="text-primary text-sm font-medium tracking-[0.18em] uppercase">
								{t("Expert Directory")}
							</p>
							<h1 id="directory-heading" className="revised-section-title mt-3">
								{t("Find the right specialist for your next conversation.")}
							</h1>
							<p className="text-muted-foreground mt-4 text-lg leading-relaxed">
								{t(
									"Explore approved experts, compare backgrounds and session rates, and open any profile to inspect live consultation availability.",
								)}
							</p>
						</div>

						<div className="mt-8 flex flex-col gap-4">
							<Label htmlFor="experts-directory-search" className="sr-only">
								{t("Search experts by name, specialty, or topic")}
							</Label>
							<InputGroup className="bg-background h-12 max-w-xl">
								<InputGroupAddon>
									<SearchIcon aria-hidden="true" />
								</InputGroupAddon>
								<InputGroupInput
									id="experts-directory-search"
									type="search"
									placeholder={t("Search by name, specialty, or question…")}
									value={searchQuery}
									onChange={(event) => setSearchQuery(event.target.value)}
									aria-controls="experts-directory-results"
								/>
								{searchQuery ? (
									<InputGroupAddon align="inline-end">
										<InputGroupButton
											aria-label={t("Clear search query")}
											onClick={() => setSearchQuery("")}
											size="icon-xs"
											type="button"
											variant="ghost"
										>
											<XIcon />
										</InputGroupButton>
									</InputGroupAddon>
								) : null}
							</InputGroup>

							{categories.length > 0 ? (
								<fieldset
									aria-label={t("Filter by specialty")}
									className="flex flex-wrap gap-2"
								>
									<Button
										size="sm"
										type="button"
										variant={!selectedCategory ? "default" : "outline"}
										aria-pressed={!selectedCategory}
										onClick={() => setSelectedCategory("")}
									>
										{t("All specialties")}
									</Button>
									{categories.map((category) => (
										<Button
											key={category}
											size="sm"
											type="button"
											variant={
												selectedCategory === category ? "default" : "outline"
											}
											aria-pressed={selectedCategory === category}
											onClick={() =>
												setSelectedCategory((current) =>
													current === category ? "" : category,
												)
											}
										>
											{t(category)}
										</Button>
									))}
								</fieldset>
							) : null}
						</div>
					</div>
				</section>

				<section
					id="experts-directory-results"
					aria-busy={query.isPending}
					className="revised-container py-12 md:py-16"
				>
					{query.isPending ? (
						<div
							role="status"
							className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
						>
							<span className="sr-only">{t("Loading approved experts")}</span>
							{[1, 2, 3, 4, 5, 6].map((item) => (
								<Skeleton className="h-72 rounded-xl" key={item} />
							))}
						</div>
					) : query.isError ? (
						<Empty className="bg-card border py-14">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<RefreshCwIcon />
								</EmptyMedia>
								<EmptyTitle>
									{t("Unable to load the expert directory")}
								</EmptyTitle>
								<EmptyDescription>
									{messageFrom(
										query.error,
										"Please try again in a moment. Your filters will stay in place.",
									)}
								</EmptyDescription>
							</EmptyHeader>
							<EmptyContent>
								<Button
									disabled={query.isFetching}
									onClick={() => void query.refetch()}
									variant="outline"
								>
									{query.isFetching ? t("Trying again…") : t("Try again")}
								</Button>
							</EmptyContent>
						</Empty>
					) : matches.length === 0 ? (
						<Empty className="bg-card border py-14">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<SearchIcon />
								</EmptyMedia>
								<EmptyTitle>
									{experts.length > 0
										? t("No experts match your current filters")
										: t("No approved experts are available yet")}
								</EmptyTitle>
								<EmptyDescription>
									{experts.length > 0
										? t(
												"Try searching for a broader topic or clear your active specialty filter.",
											)
										: t(
												"Approved expert profiles will appear here as soon as they publish availability.",
											)}
								</EmptyDescription>
							</EmptyHeader>
							{hasActiveFilter ? (
								<EmptyContent>
									<Button onClick={clearFilters} variant="outline">
										{t("Clear filters")}
									</Button>
								</EmptyContent>
							) : null}
						</Empty>
					) : (
						<>
							<div className="mb-6 flex flex-wrap items-center justify-between gap-3">
								<p role="status" className="text-muted-foreground text-sm">
									{t("Showing")}{" "}
									<span className="text-foreground font-medium">
										{matches.length}
									</span>{" "}
									{matches.length === 1
										? t("approved expert")
										: t("approved experts")}
									{selectedCategory ? ` · ${t(selectedCategory)}` : ""}
								</p>
								{hasActiveFilter ? (
									<Button
										className="h-auto p-0 text-sm"
										onClick={clearFilters}
										variant="link"
									>
										{t("Reset filters")}
									</Button>
								) : null}
							</div>

							<div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
								{matches.map((expert) => {
									const isSaved = savedIds.has(expert.id);
									return (
										<Card
											className="hover:border-primary/40 flex flex-col justify-between shadow-none transition-colors"
											key={expert.id}
										>
											<CardHeader className="gap-4">
												<div className="flex items-start justify-between gap-3">
													<div className="flex min-w-0 items-center gap-3.5">
														<Avatar className="size-14 shrink-0 rounded-xl">
															<AvatarImage
																alt=""
																className="object-cover"
																loading="lazy"
																src={expert.avatarUrl}
															/>
															<AvatarFallback className="bg-accent text-accent-foreground rounded-xl font-medium">
																{expert.displayName.slice(0, 2).toUpperCase()}
															</AvatarFallback>
														</Avatar>
														<div className="min-w-0">
															<Badge className="mb-1.5" variant="secondary">
																{t(expert.category)}{" "}
																<Sponsored until={expert.sponsoredUntil} />
															</Badge>
															<CardTitle className="truncate text-xl tracking-tight">
																<Link
																	className="focus-visible:outline-ring rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
																	params={{ id: expert.id }}
																	to="/experts/$id"
																>
																	{expert.displayName}
																</Link>
															</CardTitle>
														</div>
													</div>
													{isClient ? (
														<CardAction>
															<Button
																aria-label={
																	isSaved
																		? `Remove ${expert.displayName} from saved experts`
																		: `Save ${expert.displayName}`
																}
																disabled={
																	saveExpertMutation.isPending ||
																	removeSavedExpertMutation.isPending
																}
																onClick={() => void handleToggleSave(expert)}
																size="icon-sm"
																variant={isSaved ? "secondary" : "ghost"}
															>
																{isSaved ? (
																	<BookmarkCheckIcon />
																) : (
																	<BookmarkIcon />
																)}
															</Button>
														</CardAction>
													) : null}
												</div>
												<p className="text-primary text-sm font-medium">
													{expert.title}
												</p>
											</CardHeader>
											<CardContent className="flex-1">
												<p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed text-pretty">
													{expert.bio}
												</p>
											</CardContent>
											<CardFooter className="mt-2 flex-wrap items-center justify-between gap-3 border-t pt-4">
												<div>
													<p className="text-muted-foreground text-xs">
														{t("Session rate")}
													</p>
													<p className="text-foreground text-base font-semibold">
														{expert.services?.length ? t("From ") : ""}
														{formatPrice(expert.hourlyRateCents)}
													</p>
												</div>
												<Button asChild variant="outline">
													<Link params={{ id: expert.id }} to="/experts/$id">
														{t("View profile")}
														<ArrowRightIcon data-icon="inline-end" />
													</Link>
												</Button>
											</CardFooter>
										</Card>
									);
								})}
							</div>
						</>
					)}
				</section>
			</main>
		</PublicShell>
	);
}
