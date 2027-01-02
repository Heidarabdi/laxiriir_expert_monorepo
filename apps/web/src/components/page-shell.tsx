import type { PrimaryRole } from "@repo/contracts/auth";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
	BellIcon,
	BookmarkIcon,
	CalendarCheckIcon,
	CalendarDaysIcon,
	ChartNoAxesCombinedIcon,
	ChevronsUpDownIcon,
	CircleDollarSignIcon,
	CreditCardIcon,
	LayoutDashboardIcon,
	LifeBuoyIcon,
	LogOutIcon,
	MessageSquareIcon,
	MonitorIcon,
	MoonIcon,
	SearchIcon,
	SettingsIcon,
	ShieldCheckIcon,
	SunIcon,
	SunMoonIcon,
	UserRoundIcon,
	UsersIcon,
	WaypointsIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarRail,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser, useSignOut } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { LanguageSwitch, useText } from "@/lib/language";
import { InboxBell, useDashboard } from "./marketplace/dashboard";

interface NavigationItem {
	icon: typeof LayoutDashboardIcon;
	label: string;
	to: string;
}

interface NavigationGroup {
	items: NavigationItem[];
	label: string;
}

const navigation: Record<PrimaryRole, NavigationGroup[]> = {
	admin: [
		{
			items: [
				{ icon: LayoutDashboardIcon, label: "Dashboard", to: "/admin" },
				{
					icon: ShieldCheckIcon,
					label: "Expert review",
					to: "/admin/experts",
				},
				{
					icon: CalendarCheckIcon,
					label: "Bookings",
					to: "/admin/bookings",
				},
			],
			label: "Workspace",
		},
		{
			items: [
				{
					icon: BellIcon,
					label: "Notifications",
					to: "/admin/notifications",
				},
				{
					icon: CircleDollarSignIcon,
					label: "Finance",
					to: "/admin/finance",
				},
				{ icon: UsersIcon, label: "Users", to: "/admin/users" },
				{
					icon: ChartNoAxesCombinedIcon,
					label: "Analytics",
					to: "/admin/analytics",
				},
				{ icon: LifeBuoyIcon, label: "Support", to: "/admin/support" },
			],
			label: "Operations",
		},
	],
	client: [
		{
			items: [
				{ icon: LayoutDashboardIcon, label: "Dashboard", to: "/client" },
				{ icon: SearchIcon, label: "Experts", to: "/client/experts" },
				{
					icon: CalendarDaysIcon,
					label: "Sessions",
					to: "/client/bookings",
				},
			],
			label: "Workspace",
		},
		{
			items: [
				{ icon: MessageSquareIcon, label: "Messages", to: "/client/messages" },
				{
					icon: BookmarkIcon,
					label: "Saved experts",
					to: "/client/saved-experts",
				},
				{
					icon: BellIcon,
					label: "Notifications",
					to: "/client/notifications",
				},
				{
					icon: ChartNoAxesCombinedIcon,
					label: "Insights",
					to: "/client/insights",
				},
				{ icon: CreditCardIcon, label: "Billing", to: "/client/billing" },
				{ icon: LifeBuoyIcon, label: "Support", to: "/client/support" },
			],
			label: "Tools",
		},
	],
	expert: [
		{
			items: [
				{ icon: LayoutDashboardIcon, label: "Dashboard", to: "/expert" },
				{
					icon: CalendarDaysIcon,
					label: "Availability",
					to: "/expert/calendar",
				},
				{
					icon: CalendarCheckIcon,
					label: "Sessions",
					to: "/expert/sessions",
				},
			],
			label: "Workspace",
		},
		{
			items: [
				{ icon: MessageSquareIcon, label: "Messages", to: "/expert/messages" },
				{ icon: BellIcon, label: "Notifications", to: "/expert/notifications" },
				{
					icon: CircleDollarSignIcon,
					label: "Earnings",
					to: "/expert/earnings",
				},
				{ icon: LifeBuoyIcon, label: "Support", to: "/expert/support" },
			],
			label: "Business",
		},
	],
};

function isCurrentPath(pathname: string, target: string) {
	if (["/admin", "/client", "/expert"].includes(target)) {
		return pathname === target || pathname === `${target}/`;
	}
	return pathname === target || pathname.startsWith(`${target}/`);
}

export function PageShell({ children }: { children: React.ReactNode }) {
	const t = useText();
	const isMobile = useIsMobile();
	const { compact } = useDashboard();
	const navigate = useNavigate();
	const { setTheme, theme } = useTheme();
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const { data: user } = useCurrentUser();
	const signOutMutation = useSignOut();
	const groups = user ? navigation[user.primaryRole] : [];
	const items = groups.flatMap((group) => group.items);
	const currentItem = items.find((item) => isCurrentPath(pathname, item.to));
	const currentLabel = pathname.startsWith("/client/profile")
		? "Profile"
		: pathname.startsWith("/client/summaries")
			? "Session summary"
			: pathname.startsWith("/expert/profile")
				? "Expert profile"
				: pathname.startsWith("/expert/sessions/")
					? "Session room"
					: (currentItem?.label ?? "Workspace");
	const profilePath =
		user?.primaryRole === "client"
			? "/client/profile"
			: user?.primaryRole === "expert"
				? "/expert/profile"
				: null;
	const settingsPath = user ? `/${user.primaryRole}/settings` : null;

	async function handleSignOut() {
		try {
			await signOutMutation.mutateAsync();
		} catch {
			toast.error(t("Sign-out failed. Check your connection and try again."));
			return;
		}
		await navigate({ to: "/" });
	}

	return (
		<SidebarProvider>
			<Sidebar collapsible="icon">
				<SidebarHeader className="p-3 group-data-[collapsible=icon]:p-2">
					<SidebarMenu>
						<SidebarMenuItem>
							<SidebarMenuButton asChild size="lg" tooltip="Laxiriir Expert">
								<Link to="/">
									<span className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-10 items-center justify-center rounded-xl shadow-xs">
										<WaypointsIcon />
									</span>
									<span className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
										<span className="truncate font-semibold">
											Laxiriir Expert
										</span>
										<span className="text-sidebar-foreground/60 truncate text-xs capitalize">
											{user?.primaryRole ?? "Consultations"} {t("workspace")}
										</span>
									</span>
								</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarHeader>

				<SidebarContent>
					{groups.map((group) => (
						<SidebarGroup
							className="px-3 py-2 group-data-[collapsible=icon]:p-2"
							key={t(group.label)}
						>
							<SidebarGroupLabel>{group.label}</SidebarGroupLabel>
							<SidebarGroupContent>
								<SidebarMenu className="gap-1">
									{group.items.map((item) => {
										const Icon = item.icon;
										return (
											<SidebarMenuItem key={item.to}>
												<SidebarMenuButton
													asChild
													isActive={isCurrentPath(pathname, item.to)}
													tooltip={t(item.label)}
												>
													<Link to={item.to}>
														<Icon />
														<span>{t(item.label)}</span>
													</Link>
												</SidebarMenuButton>
											</SidebarMenuItem>
										);
									})}
								</SidebarMenu>
							</SidebarGroupContent>
						</SidebarGroup>
					))}
				</SidebarContent>

				<SidebarFooter className="border-sidebar-border/80 border-t p-3 group-data-[collapsible=icon]:p-2">
					<SidebarMenu>
						<SidebarMenuItem>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<SidebarMenuButton
										className="group-data-[collapsible=icon]:justify-center"
										size="lg"
									>
										<Avatar>
											<AvatarFallback>
												{user?.displayName.slice(0, 2).toUpperCase() ?? "LX"}
											</AvatarFallback>
										</Avatar>
										<span className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
											<span className="truncate font-medium">
												{user?.displayName ?? "Laxiriir user"}
											</span>
											<span className="truncate text-xs">{user?.email}</span>
										</span>
										<ChevronsUpDownIcon className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
									</SidebarMenuButton>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									align="end"
									className="min-w-64 rounded-lg"
									side={isMobile ? "top" : "right"}
									sideOffset={4}
								>
									<DropdownMenuLabel className="font-normal">
										<p className="text-sm font-medium">{user?.displayName}</p>
										<p className="text-muted-foreground truncate text-xs">
											{user?.email}
										</p>
									</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuGroup>
										{profilePath ? (
											<DropdownMenuItem asChild>
												<Link to={profilePath}>
													<UserRoundIcon />
													{t("Profile")}
												</Link>
											</DropdownMenuItem>
										) : null}
										{settingsPath ? (
											<DropdownMenuItem asChild>
												<Link to={settingsPath}>
													<SettingsIcon />
													{t("Settings")}
												</Link>
											</DropdownMenuItem>
										) : null}
										<DropdownMenuSub>
											<DropdownMenuSubTrigger>
												<SunMoonIcon />
												{t("Appearance")}
											</DropdownMenuSubTrigger>
											<DropdownMenuSubContent>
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
											</DropdownMenuSubContent>
										</DropdownMenuSub>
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
						</SidebarMenuItem>
					</SidebarMenu>
				</SidebarFooter>
				<SidebarRail />
			</Sidebar>

			<SidebarInset className="min-w-0">
				<header className="bg-background/90 flex min-h-16 shrink-0 items-center gap-2 border-b px-3 backdrop-blur-sm sm:px-6">
					<SidebarTrigger className="-ml-1 max-md:size-11" />
					<Separator className="mr-2 h-4!" orientation="vertical" />
					<p className="min-w-0 flex-1 truncate text-sm font-medium">
						{t(currentLabel)}
					</p>
					{user && <InboxBell key={user.userId} role={user.primaryRole} />}
					<LanguageSwitch />
				</header>
				<div
					className={
						compact
							? "dashboard-content flex min-w-0 flex-1 flex-col p-3 [&>div]:gap-3"
							: "dashboard-content flex min-w-0 flex-1 flex-col p-4 sm:p-5 lg:p-8"
					}
				>
					{children}
				</div>
			</SidebarInset>
		</SidebarProvider>
	);
}
