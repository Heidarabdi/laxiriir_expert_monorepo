import { BellIcon, CheckCheckIcon, CheckIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceHeading } from "@/components/workspace-heading";
import {
	useMarkAllNotificationsRead,
	useMarkNotificationRead,
	useNotifications,
} from "@/hooks/use-engagements";
import { dashboardDate } from "@/lib/dashboard-date";
import { messageFrom } from "@/lib/format";
import {
	useText as useDashboardText,
	useLanguage,
	useText,
} from "@/lib/language";

export function NotificationsWorkspace({
	description,
}: {
	description: string;
}) {
	const tr = useDashboardText();
	const language = useLanguage();
	const translate = useText();
	function detail(message: string) {
		if (language !== "so") return message;
		const date = (iso: string) =>
			dashboardDate(iso, language, {
				dateStyle: "medium",
				timeStyle: "short",
			});
		return translate(message)
			.replace(
				/^Your session with (.+) is scheduled for (\d{4}-.+Z)\.$/,
				(_, name, time) =>
					"Kulankaaga " + name + " waxaa loo qorsheeyey " + date(time),
			)
			.replace(
				/^Your session with (.+) was moved to (\d{4}-.+Z)\.$/,
				(_, name, time) =>
					"Kulankaaga " + name + " waxaa loo wareejiyey " + date(time),
			)
			.replace(
				/^Your session with (.+) was cancelled\.$/,
				"Kulankaaga $1 waa la joojiyey.",
			)
			.replace(
				/^A client booked your (\d{4}-.+Z) session\.$/,
				(_, time) => "Macmiil ayaa qabsaday kulanka " + date(time),
			)
			.replace(
				/^A client cancelled the (\d{4}-.+Z) session\.$/,
				(_, time) => "Macmiil ayaa joojiyey kulanka " + date(time),
			)
			.replace(
				/^A client moved their session to (\d{4}-.+Z)\.$/,
				(_, time) => "Macmiil ayaa kulanka u wareejiyey " + date(time),
			)
			.replace(
				/^(.+) sent a message about your consultation\.$/,
				"$1 ayaa farriin kaaga soo diray la-tashiga.",
			);
	}
	const notificationsQuery = useNotifications();
	const markReadMutation = useMarkNotificationRead();
	const markAllMutation = useMarkAllNotificationsRead();
	const notifications = notificationsQuery.data?.notifications ?? [];
	const unreadCount = notificationsQuery.data?.unreadCount ?? 0;

	async function markRead(notificationId: string) {
		try {
			await markReadMutation.mutateAsync(notificationId);
		} catch (error) {
			toast.error(
				messageFrom(error, tr("Unable to update this notification.")),
			);
		}
	}

	async function markAllRead() {
		try {
			await markAllMutation.mutateAsync();
			toast.success(tr("All notifications marked as read."));
		} catch (error) {
			toast.error(messageFrom(error, tr("Unable to update notifications.")));
		}
	}

	return (
		<div className="flex flex-col gap-6">
			<WorkspaceHeading
				actions={
					<Button
						disabled={unreadCount === 0 || markAllMutation.isPending}
						onClick={markAllRead}
						variant="outline"
					>
						<CheckCheckIcon data-icon="inline-start" />
						{tr("Mark all read")}
					</Button>
				}
				description={description}
				eyebrow={tr("Account")}
				title={tr("Notifications")}
			/>

			{notificationsQuery.error ? (
				<Alert variant="destructive">
					<AlertTitle>{tr("Unable to load notifications")}</AlertTitle>
					<AlertDescription>
						{messageFrom(notificationsQuery.error, tr("Please try again."))}
					</AlertDescription>
				</Alert>
			) : null}

			{notificationsQuery.isPending ? (
				<div className="flex flex-col gap-3">
					{[1, 2, 3].map((item) => (
						<Skeleton className="h-36" key={item} />
					))}
				</div>
			) : null}

			{!notificationsQuery.isPending && notifications.length > 0 ? (
				<div className="flex flex-col gap-3">
					{notifications.map((notification) => (
						<Card
							className={
								notification.readAt ? undefined : "bg-primary/5 ring-primary/20"
							}
							key={notification.id}
							size="sm"
						>
							<CardHeader>
								<CardTitle>{translate(notification.title)}</CardTitle>
								<CardDescription>
									<time dateTime={notification.createdAt}>
										{dashboardDate(notification.createdAt, language, {
											dateStyle: "medium",
											timeStyle: "short",
											timeZone: "UTC",
										})}{" "}
										UTC
									</time>
								</CardDescription>
								<CardAction>
									<Badge variant={notification.readAt ? "outline" : "default"}>
										{notification.readAt ? tr("Read") : tr("New")}
									</Badge>
								</CardAction>
							</CardHeader>
							<CardContent className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
								<p className="text-muted-foreground max-w-3xl text-sm">
									{notification.id.startsWith("reminder:")
										? dashboardDate(notification.message, language, {
												dateStyle: "full",
												timeStyle: "short",
											})
										: detail(notification.message)}
								</p>
								<div className="flex max-w-full flex-wrap gap-2 max-sm:[&>*]:flex-auto">
									{notification.href ? (
										<Button asChild size="sm" variant="outline">
											<a href={notification.href}>{tr("View details")}</a>
										</Button>
									) : null}
									{!notification.readAt ? (
										<Button
											disabled={markReadMutation.isPending}
											onClick={() => markRead(notification.id)}
											size="sm"
										>
											<CheckIcon data-icon="inline-start" />
											{tr("Mark read")}
										</Button>
									) : null}
								</div>
							</CardContent>
						</Card>
					))}
				</div>
			) : null}

			{!notificationsQuery.isPending && notifications.length === 0 ? (
				<Empty className="bg-card border">
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<BellIcon />
						</EmptyMedia>
						<EmptyTitle>{tr("You are all caught up")}</EmptyTitle>
						<EmptyDescription>
							{tr(
								"Booking confirmations, cancellations, and reschedules will appear here.",
							)}
						</EmptyDescription>
					</EmptyHeader>
				</Empty>
			) : null}
		</div>
	);
}
