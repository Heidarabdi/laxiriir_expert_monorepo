import type { PrimaryRole } from "@repo/contracts/auth";
import { Link, useNavigate } from "@tanstack/react-router";
import {
	ArrowRightIcon,
	LayoutDashboardIcon,
	LogOutIcon,
	MenuIcon,
	MonitorIcon,
	MoonIcon,
	SettingsIcon,
	SunIcon,
	SunMoonIcon,
	UserRoundIcon,
	VideoIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser, useSignOut } from "@/hooks/use-auth";
import { LanguageSwitch, useText } from "@/lib/language";

const publicLinks = [
	{ label: "Find Experts", to: "/experts" },
	{ label: "Pricing", to: "/pricing" },
	{ label: "About", to: "/about" },
	{ label: "FAQ", to: "/faq" },
	{ label: "Contact", to: "/contact" },
] as const;

function dashboardPath(role: PrimaryRole) {
	switch (role) {
		case "admin":
			return "/admin" as const;
		case "expert":
			return "/expert" as const;
		case "client":
			return "/client" as const;
	}
}

function profilePath(role: PrimaryRole) {
	switch (role) {
		case "admin":
			return "/admin/settings" as const;
		case "expert":
			return "/expert/profile" as const;
		case "client":
			return "/client/profile" as const;
	}
}

function settingsPath(role: PrimaryRole) {
	switch (role) {
		case "admin":
			return "/admin/settings" as const;
		case "expert":
			return "/expert/settings" as const;
		case "client":
			return "/client/settings" as const;
	}
}

function Brand() {
	return (
		<Link
			aria-label="Laxiriir Expert"
			className="flex shrink-0 items-center gap-2.5 text-lg font-bold"
			to="/"
		>
			<span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg shadow-xs">
				<VideoIcon />
			</span>
			<span className="hidden sm:inline">Laxiriir.expert</span>
		</Link>
	);
}

function ThemeMenu() {
	const t = useText();
	const { setTheme, theme } = useTheme();

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					aria-label={t("Change theme")}
					className="size-9 rounded-full"
					size="icon-sm"
					variant="secondary"
				>
					<SunMoonIcon />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-40">
				<DropdownMenuLabel>{t("Appearance")}</DropdownMenuLabel>
				<DropdownMenuRadioGroup
					onValueChange={setTheme}
					value={theme ?? "system"}
				>
					<DropdownMenuRadioItem value="light">
						<SunIcon />
						{t("Light")}
					</DropdownMenuRadioItem>
					<DropdownMenuRadioItem value="dark">
						<MoonIcon />
						{t("Dark")}
					</DropdownMenuRadioItem>
					<DropdownMenuRadioItem value="system">
						<MonitorIcon />
						{t("System")}
					</DropdownMenuRadioItem>
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function UserMenu() {
	const t = useText();
	const navigate = useNavigate();
	const { data: user, isPending } = useCurrentUser();
	const signOutMutation = useSignOut();

	async function handleSignOut() {
		try {
			await signOutMutation.mutateAsync();
		} catch {
			toast.error(t("Sign-out failed. Check your connection and try again."));
			return;
		}
		await navigate({ to: "/" });
	}

	if (import.meta.env.MODE === "workers")
		return (
			<span className="text-muted-foreground text-xs">{t("Browse only")}</span>
		);
	if (isPending) return <Skeleton className="size-9 rounded-full" />;
	if (!user) {
		return (
			<>
				<Button asChild size="sm" variant="outline">
					<Link to="/login">{t("Log In")}</Link>
				</Button>
				<Button asChild className="hidden sm:inline-flex" size="sm">
					<Link to="/register">
						{t("Get Started")}
						<ArrowRightIcon data-icon="inline-end" />
					</Link>
				</Button>
			</>
		);
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					aria-label={`Open ${user.displayName}'s account menu`}
					className="rounded-full"
					size="icon-sm"
					variant="ghost"
				>
					<Avatar>
						<AvatarFallback>
							{user.displayName.slice(0, 2).toUpperCase()}
						</AvatarFallback>
					</Avatar>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-64">
				<DropdownMenuLabel className="font-normal">
					<p className="text-sm font-medium">{user.displayName}</p>
					<p className="text-muted-foreground truncate text-xs">{user.email}</p>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem asChild>
						<Link to={dashboardPath(user.primaryRole)}>
							<LayoutDashboardIcon />
							{t("Dashboard")}
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem asChild>
						<Link to={profilePath(user.primaryRole)}>
							<UserRoundIcon />
							{t("Profile")}
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem asChild>
						<Link to={settingsPath(user.primaryRole)}>
							<SettingsIcon />
							{t("Settings")}
						</Link>
					</DropdownMenuItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuGroup>
					<DropdownMenuItem
						disabled={signOutMutation.isPending}
						onSelect={() => void handleSignOut()}
						variant="destructive"
					>
						{signOutMutation.isPending ? <Spinner /> : <LogOutIcon />}
						{t("Sign out")}
					</DropdownMenuItem>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

function MobileNavigation() {
	const t = useText();
	return (
		<Sheet>
			<SheetTrigger asChild>
				<Button
					aria-label={t("Open navigation")}
					className="xl:hidden"
					size="icon-sm"
					variant="ghost"
				>
					<MenuIcon />
				</Button>
			</SheetTrigger>
			<SheetContent>
				<SheetHeader>
					<SheetTitle>{t("Navigation")}</SheetTitle>
					<SheetDescription>{t("Explore Laxiriir Expert.")}</SheetDescription>
				</SheetHeader>
				<nav className="flex flex-col gap-1 px-4">
					{publicLinks.map((item) => (
						<SheetClose asChild key={item.to}>
							<Button asChild className="justify-start" variant="ghost">
								<Link
									activeProps={{ className: "bg-secondary text-foreground" }}
									to={item.to}
								>
									{t(item.label)}
								</Link>
							</Button>
						</SheetClose>
					))}
				</nav>
			</SheetContent>
		</Sheet>
	);
}

export function PublicShell({
	children,
	landingVariant = "revised",
}: {
	children: React.ReactNode;
	landingVariant?: "pen" | "revised";
}) {
	const t = useText();
	return (
		<div
			className="public-shell bg-background text-foreground min-h-svh"
			data-landing={landingVariant}
		>
			{landingVariant === "revised" && (
				<a
					href="#main-content"
					className="focus:bg-background focus:text-primary sr-only focus:not-sr-only focus:block focus:p-4"
				>
					{t("Skip to content")}
				</a>
			)}
			<header className="bg-surface border-b">
				<div className="mx-auto flex h-18 max-w-7xl items-center gap-1 px-2 sm:gap-4 sm:px-6">
					<Brand />
					<nav className="text-muted-foreground mx-auto hidden items-center gap-4 text-sm font-medium xl:flex">
						{publicLinks.map((item) => (
							<Link
								activeProps={{ className: "text-foreground" }}
								className="hover:text-foreground transition-colors"
								key={item.to}
								to={item.to}
							>
								{t(item.label)}
							</Link>
						))}
					</nav>
					<div className="ml-auto flex items-center gap-1 sm:gap-3 xl:ml-0">
						<LanguageSwitch />
						<ThemeMenu />
						<UserMenu />
						<MobileNavigation />
					</div>
				</div>
			</header>
			{children}
			<footer className="bg-background border-t">
				<div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-0">
					<div className="grid gap-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
						<div className="flex max-w-xl flex-col gap-3">
							<p className="text-xl font-extrabold">Laxiriir.expert</p>
							<p className="text-muted-foreground text-sm leading-6">
								{landingVariant === "revised"
									? t(
											"A place to find expert perspectives, make time for a conversation, and take your next step.",
										)
									: "The video-first professional consultation platform engineered for secure, verified sessions worldwide."}
							</p>
						</div>
						<FooterColumn
							links={[
								["Find Experts", "/experts"],
								["Browse Categories", "/experts"],
								["Pricing Plans", "/pricing"],
								["FAQ", "/faq"],
							]}
							title={t("Platform")}
						/>
						<FooterColumn
							links={[
								["About Us", "/about"],
								["Contact Support", "/contact"],
								["Expert Application", "/register"],
								["Trust & Safety", "/about"],
							]}
							title={t("Company")}
						/>
						<FooterColumn
							links={
								landingVariant === "revised"
									? [
											["Privacy Policy", "/privacy"],
											["Terms of Service", "/terms"],
										]
									: [
											["Privacy Policy", "/privacy"],
											["Terms of Service", "/terms"],
											["Escrow Agreement", "/terms"],
											["Cookie Settings", "/privacy"],
										]
							}
							title={t("Legal")}
						/>
					</div>
					<div className="text-muted-foreground mt-12 flex flex-col gap-3 border-t pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
						<p>{t("© 2026 Laxiriir Expert Inc. All rights reserved.")}</p>
						{landingVariant !== "revised" && (
							<p className="flex items-center gap-2">
								<span className="bg-accent-foreground size-1.5 rounded-full" />
								{t("Systems Operational")}
							</p>
						)}
					</div>
				</div>
			</footer>
		</div>
	);
}

function FooterColumn({
	links,
	title,
}: {
	links: ReadonlyArray<readonly [string, string]>;
	title: string;
}) {
	const t = useText();
	return (
		<div className="flex flex-col gap-3 text-sm">
			<p className="text-xs font-bold tracking-wider uppercase">{title}</p>
			{links.map(([label, to]) => (
				<Link
					className="text-muted-foreground hover:text-foreground"
					key={label}
					to={to}
				>
					{t(label)}
				</Link>
			))}
		</div>
	);
}
