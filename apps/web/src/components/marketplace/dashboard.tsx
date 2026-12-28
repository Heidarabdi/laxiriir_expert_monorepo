import {
	type DashboardRules,
	dashboardDefaults,
} from "@repo/contracts/marketplace";
import { useQueryClient } from "@tanstack/react-query";
import { BellIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
	notificationsQueryKey,
	useNotifications,
} from "@/hooks/use-engagements";
import { API_BASE_URL } from "@/lib/api";
import { applyDefaultLanguage, useText } from "@/lib/language";
import { Field, selectStyle, useResource } from "./shared";

export function useDashboard() {
	return useResource<DashboardRules>("dashboard").data ?? dashboardDefaults;
}
const toggles = {
	liveAlerts: "Live in-app alerts",
	reminders: "Booking reminders",
	compact: "Compact dashboard layout",
	profileProgress: "Expert profile checklist",
	weekView: "Weekly availability calendar",
	csv: "Show CSV export on analytics",
};
const limits = {
	reminderMinutes: ["Minutes before a session", 1, 1440],
	refreshSeconds: ["Inbox refresh interval (seconds)", 15, 300],
	bioTarget: ["Suggested bio length", 30, 500],
	reportDays: ["Default reporting period (days)", 1, 365],
} as const;
export function DashboardSettings({
	rules,
	change,
}: {
	rules: DashboardRules;
	change: (r: DashboardRules) => void;
}) {
	const t = useText();
	return (
		<fieldset className="grid gap-4 border-t py-5 sm:grid-cols-2">
			<legend className="font-semibold">{t("Dashboard preferences")}</legend>
			{Object.entries(toggles).map(([key, label]) => (
				<label className="flex items-center gap-2 text-sm" key={key}>
					<input
						type="checkbox"
						checked={!!rules[key as keyof typeof toggles]}
						onChange={(e) => change({ ...rules, [key]: e.target.checked })}
					/>
					{t(label)}
				</label>
			))}
			<label>
				{t("Default language")}
				<select
					className={selectStyle}
					value={rules.defaultLanguage}
					onChange={(e) =>
						change({
							...rules,
							defaultLanguage: e.target.value === "so" ? "so" : "en",
						})
					}
				>
					<option value="en">English</option>
					<option value="so">Soomaali</option>
				</select>
			</label>
			<label>
				{t("Week starts on")}
				<select
					className={selectStyle}
					value={rules.weekStarts}
					onChange={(e) =>
						change({
							...rules,
							weekStarts: e.target.value as DashboardRules["weekStarts"],
						})
					}
				>
					{["Saturday", "Sunday", "Monday"].map((d) => (
						<option key={d} value={d}>
							{t(d)}
						</option>
					))}
				</select>
			</label>
			{Object.entries(limits).map(([key, [label, min, max]]) => (
				<Field
					key={key}
					label={t(label)}
					min={min}
					max={max}
					type="number"
					value={rules[key as keyof typeof limits] || ""}
					onChange={(e) => change({ ...rules, [key]: e.target.valueAsNumber })}
				/>
			))}
			<p className="text-muted-foreground col-span-full text-sm">
				{t(
					"Reminders appear while the dashboard is open. A saved language choice takes priority.",
				)}
			</p>
		</fieldset>
	);
}
export function InboxBell({ role }: { role: string }) {
	const rules = useDashboard();
	const cache = useQueryClient();
	const t = useText();
	const { data } = useNotifications();
	const [live, setLive] = useState(false);
	const last = useRef<string | undefined>(undefined);
	useEffect(
		() => applyDefaultLanguage(rules.defaultLanguage),
		[rules.defaultLanguage],
	);
	useEffect(() => {
		let stopped = false;
		let socket: WebSocket | undefined;
		let retry: ReturnType<typeof setTimeout>;
		const sync = () =>
			void cache.invalidateQueries({ queryKey: notificationsQueryKey });
		function connect() {
			if (stopped || !rules.liveAlerts || typeof WebSocket === "undefined")
				return;
			const url = new URL(
				API_BASE_URL + "/api/v1/notifications/live",
				location.origin,
			);
			url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
			socket = new WebSocket(url);
			socket.onmessage = () => {
				if (!stopped) {
					setLive(true);
					sync();
				}
			};
			socket.onclose = () => {
				if (stopped) return;
				setLive(false);
				retry = setTimeout(connect, 15000);
			};
		}
		connect();
		const timer = setInterval(() => {
			sync();
			void cache.invalidateQueries({ queryKey: ["marketplace", "dashboard"] });
		}, rules.refreshSeconds * 1000);
		return () => {
			stopped = true;
			clearInterval(timer);
			clearTimeout(retry);
			socket?.close();
			setLive(false);
		};
	}, [cache, rules.liveAlerts, rules.refreshSeconds]);
	useEffect(() => {
		if (!data) return;
		const latest = data.notifications[0];
		if (
			latest &&
			!latest.readAt &&
			last.current !== undefined &&
			latest.id !== last.current &&
			rules.liveAlerts
		)
			toast(t(latest.title));
		last.current = latest?.id ?? "";
	}, [data, rules.liveAlerts, t]);
	const count = data?.unreadCount ?? 0;
	return (
		<a
			href={"/" + role + "/notifications"}
			aria-label={t("Notifications") + " (" + count + ")"}
			title={t(live ? "Live updates" : "Notifications")}
			className="hover:bg-muted relative grid size-10 shrink-0 place-items-center rounded-full"
		>
			<BellIcon className="size-5" />
			{count > 0 && (
				<span className="bg-primary text-primary-foreground absolute top-0 -right-0.5 rounded-full px-1.5 text-xs font-semibold">
					{count > 99 ? "99+" : count}
				</span>
			)}
		</a>
	);
}
