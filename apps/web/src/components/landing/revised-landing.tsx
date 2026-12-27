import type { ExpertSummary } from "@repo/contracts/consultations";
import { Link } from "@tanstack/react-router";
import {
	ArrowDownIcon,
	ArrowRightIcon,
	RefreshCwIcon,
	SearchIcon,
} from "lucide-react";
import { useState } from "react";
import { Sponsored } from "@/components/marketplace/promotions";
import { PublicShell } from "@/components/public-shell";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
	InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useExperts } from "@/hooks/use-consultations";
import { searchExperts } from "@/lib/expert-search";
import { useText } from "@/lib/language";

const steps = [
	{
		title: t("Find your kind of expert."),
		copy: t(
			"Explore their background, specialty, and listed rate. Save profiles to come back to when you’re ready.",
		),
	},
	{
		title: t("Make time for the conversation."),
		copy: t(
			"Open a profile to see available slots. Choose a time that works for you and confirm your booking.",
		),
	},
	{
		title: t("Keep the details together."),
		copy: t(
			"Find your bookings, message your expert, and manage changes from your client workspace.",
		),
	},
];

const questions = [
	{
		question: t("Can I look around before creating an account?"),
		answer:
			"Yes. You can browse the expert directory, read profiles, and explore available times without an account. Sign in when you’re ready to book or save an expert.",
	},
	{
		question: t("How do I choose the right expert?"),
		answer:
			"Start with the question you want help with. Compare specialties, biographies, and listed rates, then check each expert’s available times. You can save profiles in your client workspace to revisit later.",
	},
	{
		question: t("What if I need to change my booking?"),
		answer:
			"Open your booking to see its change deadline, refund terms and remaining reschedules.",
	},
	{
		question: t("Can I join as an expert?"),
		answer:
			"Yes. Choose the expert role when creating an account, then complete your profile. You can manage your profile, availability, and client bookings from the expert workspace. Public listing is subject to account approval.",
	},
];

export function RevisedLanding() {
	const t = useText();
	return (
		<PublicShell landingVariant="revised">
			<main id="main-content" className="landing-revised">
				<section aria-labelledby="landing-title" className="revised-hero">
					<div className="revised-container revised-hero-copy flex flex-col items-center gap-6 text-center">
						<p className="text-primary text-sm font-medium">
							{t("A little perspective goes a long way.")}
						</p>
						<h1 id="landing-title" className="revised-hero-title">
							{t("Good advice.")}
							<br />
							<span className="text-primary">{t("Clearer decisions.")}</span>
						</h1>
						<p className="text-muted-foreground max-w-md text-lg leading-relaxed">
							{t(
								"Find someone who understands your challenge. Compare experts, choose a time, and take your next step.",
							)}
						</p>
						<div className="flex flex-wrap items-center justify-center gap-3">
							<Button asChild size="lg">
								<a href="#find-experts">
									{t("Find an expert")}
									<ArrowRightIcon data-icon="inline-end" />
								</a>
							</Button>
							<Button asChild size="lg" variant="ghost">
								<a href="#how-it-works">
									{t("How it works")}
									<ArrowDownIcon data-icon="inline-end" />
								</a>
							</Button>
						</div>
						<p className="text-muted-foreground text-sm">
							{t("Browse profiles before you sign up.")}
						</p>
					</div>
					<img
						className="revised-hero-art"
						src="/images/consultation-illustration.png"
						alt=""
						aria-hidden="true"
						width={1672}
						height={941}
						fetchPriority="high"
					/>
				</section>

				<section
					id="how-it-works"
					aria-labelledby="how-title"
					className="revised-container revised-process"
				>
					<div className="max-w-sm">
						<h2 id="how-title" className="revised-section-title">
							{t("From a question")}
							<br />
							{t("to a next step.")}
						</h2>
						<p className="text-muted-foreground mt-5 leading-relaxed">
							{t(
								"Less searching in circles. More time with someone who can help you think it through.",
							)}
						</p>
					</div>
					<div className="divide-border divide-y">
						{steps.map((step) => (
							<div className="py-6 first:pt-0 last:pb-0" key={t(step.title)}>
								<h3 className="text-xl font-semibold tracking-tight">
									{t(step.title)}
								</h3>
								<p className="text-muted-foreground mt-3 max-w-lg leading-relaxed">
									{t(step.copy)}
								</p>
							</div>
						))}
					</div>
				</section>

				<ExpertDirectory />

				{import.meta.env.MODE !== "workers" && (
					<section
						aria-labelledby="expert-invite-title"
						className="revised-container py-16 md:py-24"
					>
						<div className="revised-invite flex flex-col items-start gap-8 rounded-2xl border p-7 md:flex-row md:items-center md:justify-between md:p-12">
							<div className="max-w-xl">
								<h2 id="expert-invite-title" className="revised-section-title">
									{t("Your experience could")}
									<br />
									{t("be someone’s next step.")}
								</h2>
								<p className="text-muted-foreground mt-5 max-w-lg leading-relaxed">
									{t(
										"Create an expert profile, set your availability, and make room for the conversations you’re best placed to have.",
									)}
								</p>
							</div>
							<Button asChild size="lg" className="shrink-0">
								<Link to="/register">
									{t("Join as an expert")}
									<ArrowRightIcon data-icon="inline-end" />
								</Link>
							</Button>
						</div>
					</section>
				)}

				<section
					aria-labelledby="questions-title"
					className="revised-container grid gap-10 pb-20 md:grid-cols-[0.8fr_1.2fr] md:gap-20 md:pb-28"
				>
					<div>
						<h2 id="questions-title" className="revised-section-title">
							{t("Before you begin.")}
						</h2>
						<p className="text-muted-foreground mt-5">
							{t("Something else on your mind?")}
						</p>
						<Button asChild variant="link" className="mt-2 h-auto p-0">
							<Link to="/contact">
								{t("Talk to us")}
								<ArrowRightIcon data-icon="inline-end" />
							</Link>
						</Button>
					</div>
					<Accordion type="single" collapsible>
						{questions.map((item) => (
							<AccordionItem key={t(item.question)} value={t(item.question)}>
								<AccordionTrigger className="py-5 text-base">
									{t(item.question)}
								</AccordionTrigger>
								<AccordionContent className="text-muted-foreground max-w-xl leading-relaxed">
									{t(item.answer)}
								</AccordionContent>
							</AccordionItem>
						))}
					</Accordion>
				</section>
			</main>
		</PublicShell>
	);
}

function ExpertDirectory() {
	const t = useText();
	const query = useExperts();
	const [search, setSearch] = useState("");
	const experts = query.data?.experts ?? [];
	const matches = searchExperts(experts, search);
	const categories = [
		...new Set(experts.map((expert) => expert.category).filter(Boolean)),
	].slice(0, 6);

	return (
		<section
			id="find-experts"
			aria-labelledby="experts-title"
			className="revised-directory border-y py-16 md:py-24"
		>
			<div className="revised-container">
				<div className="max-w-xl">
					<h2 id="experts-title" className="revised-section-title">
						{t("Who can help you move forward?")}
					</h2>
					<p className="text-muted-foreground mt-5 leading-relaxed">
						{t(
							"Start with a name, a specialty, or the question you’re working on.",
						)}
					</p>
				</div>
				<div className="mt-9 flex flex-col gap-4">
					<Label htmlFor="landing-expert-search">{t("Search experts")}</Label>
					<InputGroup className="bg-background h-12 max-w-xl">
						<InputGroupInput
							id="landing-expert-search"
							type="search"
							placeholder={t("Try a specialty or a name")}
							value={search}
							onChange={(event) => setSearch(event.target.value)}
							aria-controls="landing-expert-results"
						/>
						<InputGroupAddon>
							<SearchIcon aria-hidden="true" />
						</InputGroupAddon>
					</InputGroup>
					{categories.length > 0 && (
						<fieldset
							className="flex flex-wrap gap-2"
							aria-label={t("Search by specialty")}
						>
							<Button
								size="sm"
								variant={!search ? "secondary" : "outline"}
								aria-pressed={!search}
								onClick={() => setSearch("")}
							>
								{t("All specialties")}
							</Button>
							{categories.map((category) => (
								<Button
									key={t(category)}
									size="sm"
									variant={search === category ? "secondary" : "outline"}
									aria-pressed={search === category}
									onClick={() => setSearch(category)}
								>
									{t(category)}
								</Button>
							))}
						</fieldset>
					)}
				</div>
				<div
					id="landing-expert-results"
					className="mt-8"
					aria-busy={query.isPending}
				>
					{query.isPending ? (
						<div role="status" className="grid gap-4">
							<span className="sr-only">{t("Loading experts")}</span>
							{[0, 1, 2].map((index) => (
								<Skeleton key={index} className="h-40 w-full rounded-xl" />
							))}
						</div>
					) : query.isError ? (
						<Empty className="bg-background border py-12">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<RefreshCwIcon />
								</EmptyMedia>
								<EmptyTitle>{t("We couldn’t load the directory.")}</EmptyTitle>
								<EmptyDescription>
									{t(
										"Please try again in a moment. Your search will stay here.",
									)}
								</EmptyDescription>
							</EmptyHeader>
							<EmptyContent>
								<Button
									variant="outline"
									disabled={query.isFetching}
									onClick={() => void query.refetch()}
								>
									{query.isFetching ? t("Trying again…") : t("Try again")}
								</Button>
							</EmptyContent>
						</Empty>
					) : matches.length === 0 ? (
						<Empty className="bg-background border py-12">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<SearchIcon />
								</EmptyMedia>
								<EmptyTitle>
									{experts.length
										? t("No experts match that search.")
										: t("The directory is quiet for now.")}
								</EmptyTitle>
								<EmptyDescription>
									{experts.length
										? t(
												"Try a different name or specialty, or see all experts.",
											)
										: t(
												"Expert profiles will appear here when they’re available.",
											)}
								</EmptyDescription>
							</EmptyHeader>
							{search && (
								<EmptyContent>
									<Button variant="outline" onClick={() => setSearch("")}>
										{t("Clear search")}
									</Button>
								</EmptyContent>
							)}
						</Empty>
					) : (
						<>
							<p role="status" className="text-muted-foreground mb-4 text-sm">
								{t("Showing")} {Math.min(3, matches.length)} / {matches.length}
							</p>
							<div className="grid gap-4">
								{matches.slice(0, 3).map((expert) => (
									<ExpertRow key={expert.id} expert={expert} />
								))}
							</div>
						</>
					)}
				</div>
				<Button asChild variant="link" className="mt-6 px-0">
					<Link to="/experts">
						{t("Open the full directory")}
						<ArrowRightIcon data-icon="inline-end" />
					</Link>
				</Button>
			</div>
		</section>
	);
}

function ExpertRow({ expert }: { expert: ExpertSummary }) {
	const t = useText();
	const price = new Intl.NumberFormat("en-US", {
		style: "currency",
		currency: "USD",
		maximumFractionDigits: 2,
	}).format(expert.hourlyRateCents / 100);
	return (
		<Card className="revised-expert-row py-6 shadow-none">
			<CardContent className="grid gap-6 px-6 sm:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_auto] lg:items-center">
				<Avatar className="size-16 rounded-xl sm:size-20">
					<AvatarImage
						className="object-cover"
						src={expert.avatarUrl}
						alt=""
						loading="lazy"
					/>
					<AvatarFallback className="bg-accent text-accent-foreground rounded-xl text-xl">
						{expert.displayName.slice(0, 2).toUpperCase()}
					</AvatarFallback>
				</Avatar>
				<div className="min-w-0">
					<div className="flex flex-wrap items-center gap-3">
						<h3 className="text-xl font-semibold tracking-tight">
							<Link
								to="/experts/$id"
								params={{ id: expert.id }}
								className="focus-visible:outline-ring rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
							>
								{expert.displayName}
							</Link>
						</h3>
						<Badge variant="secondary">
							{t(expert.category)} <Sponsored until={expert.sponsoredUntil} />
						</Badge>
					</div>
					<p className="text-primary mt-1 text-sm">{expert.title}</p>
					<p className="text-muted-foreground mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-pretty">
						{expert.bio}
					</p>
				</div>
				<div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5 sm:col-start-2 lg:col-start-auto lg:flex-col lg:items-end lg:gap-3 lg:border-t-0 lg:pt-0">
					<p className="text-muted-foreground text-right text-sm">
						{t("Listed rate")}{" "}
						<span className="text-foreground ml-1 font-semibold">{price}</span>
					</p>
					<Button asChild variant="outline">
						<Link to="/experts/$id" params={{ id: expert.id }}>
							{t("View profile")}
							<ArrowRightIcon data-icon="inline-end" />
						</Link>
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
