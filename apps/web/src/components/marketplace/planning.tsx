import type {
	AvailabilitySlot,
	ExpertSummary,
} from "@repo/contracts/consultations";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useOwnAvailability } from "@/hooks/use-consultations";
import { dashboardDate } from "@/lib/dashboard-date";
import { useText as useDashboardText, useLanguage } from "@/lib/language";
import { useDashboard } from "./dashboard";
import { panel } from "./shared";

export function ProfileProgress({ profile }: { profile: ExpertSummary }) {
	const tr = useDashboardText();
	const rules = useDashboard();
	const availability = useOwnAvailability();
	const language = useLanguage();
	if (!rules.profileProgress) return null;
	const offerings = profile.services ?? [];
	const next = availability.data?.slots
		.filter(
			(slot) =>
				!slot.booked &&
				Date.parse(slot.startsAt) > Date.now() &&
				(!offerings.length ||
					offerings.some(
						(s) =>
							s.minutes * 60000 ===
							Date.parse(slot.endsAt) - Date.parse(slot.startsAt),
					)),
		)
		.sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
	const steps = [
		{
			label: tr("Professional bio"),
			done: profile.bio.trim().length >= rules.bioTarget,
		},
		{ label: tr("Published service"), done: offerings.length > 0 },
		{ label: tr("Bookable time"), done: !!next },
	];
	const count = steps.filter((s) => s.done).length;
	return (
		<section className={panel}>
			<div className="flex flex-wrap justify-between gap-2">
				<h2 className="font-semibold">{tr("Profile checklist")}</h2>
				<span>
					{count} / {steps.length}
				</span>
			</div>
			<progress
				aria-label={tr("Profile checklist")}
				className="accent-primary h-2 w-full"
				value={count}
				max={steps.length}
			/>
			<ul className="grid gap-3 sm:grid-cols-3">
				{steps.map((s, i) => (
					<li key={s.label} className="bg-muted rounded-xl p-3 text-sm">
						{s.done ? "✓" : "○"} {s.label}
						{i === 0 && (
							<p>
								{profile.bio.trim().length} / {rules.bioTarget}
							</p>
						)}
						{i === 2 && next && (
							<p>
								{dashboardDate(next.startsAt, language, {
									dateStyle: "medium",
									timeStyle: "short",
								})}
							</p>
						)}
					</li>
				))}
			</ul>
			<div className="text-primary flex flex-wrap gap-4 text-sm font-medium underline">
				<a href={"/experts/" + encodeURIComponent(profile.id)}>
					{tr("Preview public profile")}
				</a>
				<a href="/expert/calendar">{tr("Manage availability")}</a>
			</div>
		</section>
	);
}

export function WeekPicker({
	slots,
	selected,
	select,
}: {
	slots: AvailabilitySlot[];
	selected: string;
	select: (v: string) => void;
}) {
	const tr = useDashboardText();
	const rules = useDashboard();
	const lang = useLanguage();
	const [offset, move] = useState(0);
	const start = new Date();
	start.setHours(12, 0, 0, 0);
	start.setDate(
		start.getDate() +
			7 * offset -
			((start.getDay() -
				{ Saturday: 6, Sunday: 0, Monday: 1 }[rules.weekStarts] +
				7) %
				7),
	);
	const days = Array.from({ length: 7 }, (_, i) => {
		const day = new Date(start);
		day.setDate(day.getDate() + i);
		return day;
	});
	function jump(delta: number) {
		move(offset + delta);
		select("");
	}
	return (
		<section className={panel}>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="font-semibold">
					{dashboardDate(start, lang, { month: "long", year: "numeric" })}
				</h2>
				<div className="flex gap-2">
					<Button
						variant="outline"
						aria-label={tr("Previous week")}
						onClick={() => jump(-1)}
					>
						←
					</Button>
					<Button variant="outline" onClick={() => jump(-offset)}>
						{tr("Today")}
					</Button>
					<Button
						variant="outline"
						aria-label={tr("Next week")}
						onClick={() => jump(1)}
					>
						→
					</Button>
				</div>
			</div>
			<div className="grid min-w-0 grid-cols-7 gap-1">
				{days.map((day) => {
					const key = day.toDateString();
					const group = slots.filter(
						(s) => new Date(s.startsAt).toDateString() === key,
					);
					const free = group.filter(
						(s) => !s.booked && Date.parse(s.startsAt) > Date.now(),
					).length;
					return (
						<button
							key={key}
							type="button"
							aria-pressed={selected === key}
							aria-label={dashboardDate(day, lang, { dateStyle: "full" })}
							className="hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground grid min-h-16 min-w-0 justify-items-center gap-1 rounded-lg border py-3 text-[0.6875rem] tabular-nums sm:text-xs"
							onClick={() => select(selected === key ? "" : key)}
						>
							<span>{dashboardDate(day, lang, { weekday: "short" })}</span>
							<strong className="text-base">{day.getDate()}</strong>
							<span>
								{free}/{group.length}
							</span>
						</button>
					);
				})}
			</div>
			<div className="flex flex-wrap justify-between gap-2 text-sm">
				<p>
					{tr("Open / total ·")}{" "}
					{Intl.DateTimeFormat().resolvedOptions().timeZone}
				</p>
				<button type="button" className="underline" onClick={() => select("")}>
					{tr("All dates")}
				</button>
			</div>
		</section>
	);
}
