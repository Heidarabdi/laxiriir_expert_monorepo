import { TanStackDevtools } from "@tanstack/react-devtools";
import { QueryClientProvider } from "@tanstack/react-query";
import {
	createRootRouteWithContext,
	HeadContent,
	Link,
	Outlet,
	Scripts,
	useLocation,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { ThemeProvider } from "next-themes";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLanguage, useText } from "@/lib/language";
import type { RouterContext } from "@/router";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RootApplication,
	head: () => ({
		links: [{ href: appCss, rel: "stylesheet" }],
		meta: [
			{ charSet: "utf-8" },
			{
				content: "width=device-width, initial-scale=1",
				name: "viewport",
			},
			{
				content:
					"Discover approved experts, reserve real availability, and manage consultations in one focused workspace.",
				name: "description",
			},
			{ content: "Laxiriir Expert", property: "og:site_name" },
			{ content: "website", property: "og:type" },
			{ content: "summary", name: "twitter:card" },
			{ title: "Laxiriir Expert" },
		],
	}),
	notFoundComponent: NotFound,
	shellComponent: RootDocument,
});

function RootApplication() {
	const t = useText();
	const { queryClient } = Route.useRouteContext();
	const pathname = useLocation({ select: (location) => location.pathname });
	const preview = import.meta.env.MODE === "workers";
	const restricted =
		/^\/(login|register|forgot-password|reset-password|verify-email|bookings|admin|client|expert)(\/|$)/.test(
			pathname,
		);

	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			disableTransitionOnChange
			enableSystem
		>
			<QueryClientProvider client={queryClient}>
				<TooltipProvider>
					{import.meta.env.MODE === "sandbox" && (
						<p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-950">
							{t(
								"Test site · Use a made-up @example.test address and a test password. Bookings are simulated. No emails are sent.",
							)}
						</p>
					)}
					{preview && (
						<p className="bg-primary text-primary-foreground px-4 py-2 text-center text-sm">
							{t(
								"Public preview · Explore experts and availability. Accounts and bookings are disabled.",
							)}
						</p>
					)}
					{preview && restricted ? (
						<main className="p-12 text-center">
							<h1 className="mb-6 text-2xl font-semibold">
								{t("Accounts are unavailable during the preview")}
							</h1>
							<Button asChild>
								<Link to="/experts">{t("Browse experts")}</Link>
							</Button>
						</main>
					) : (
						<Outlet />
					)}
					<Toaster richColors />
				</TooltipProvider>
			</QueryClientProvider>
		</ThemeProvider>
	);
}

function NotFound() {
	const t = useText();
	return (
		<main className="flex min-h-svh items-center justify-center p-6">
			<div className="flex max-w-md flex-col items-center gap-4 text-center">
				<p className="text-muted-foreground text-sm font-medium">404</p>
				<h1 className="text-3xl font-semibold tracking-tight">
					{t("Page not found")}
				</h1>
				<p className="text-muted-foreground">
					{t("The page you requested does not exist or has moved.")}
				</p>
				<Button asChild>
					<Link to="/">{t("Return home")}</Link>
				</Button>
			</div>
		</main>
	);
}

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang={useLanguage()} suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body className="antialiased" suppressHydrationWarning>
				{children}
				{import.meta.env.DEV ? (
					<TanStackDevtools
						config={{ position: "bottom-right" }}
						plugins={[
							{
								name: "TanStack Router",
								render: <TanStackRouterDevtoolsPanel />,
							},
						]}
					/>
				) : null}
				<Scripts />
			</body>
		</html>
	);
}
