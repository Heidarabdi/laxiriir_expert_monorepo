import type { AdminBookingDetail } from "@repo/contracts/consultations";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useText as useDashboardText } from "@/lib/language";
import { useDashboard } from "./dashboard";
import { panel, selectStyle } from "./shared";

function csvCell(value: string | number) {
	const text = String(value);
	return (
		'"' +
		(/^[\s]*[=@+-]/.test(text) ? "'" : "") +
		text.replaceAll('"', '""') +
		'"'
	);
}
export function BookingReport({
	bookings,
}: {
	bookings: AdminBookingDetail[];
}) {
	const tr = useDashboardText();
	const { reportDays, csv } = useDashboard();
	const [days, period] = useState<number>();
	const [category, choose] = useState("");
	const duration = days ?? reportDays;
	const end = Date.now();
	const since = end - duration * 86400000;
	const categories = [
		...new Set(bookings.map((b) => b.expert.category)),
	].sort();
	const recent = bookings.filter(
		(b) =>
			Date.parse(b.createdAt) >= since &&
			Date.parse(b.createdAt) <= end &&
			(!category || b.expert.category === category),
	);
	const previous = bookings.filter(
		(b) =>
			Date.parse(b.createdAt) < since &&
			Date.parse(b.createdAt) >= since - duration * 86400000 &&
			(!category || b.expert.category === category),
	);
	const groups = new Map<
		string,
		{ total: number; cancelled: number; clients: Set<string> }
	>();
	for (const b of recent) {
		const name = b.expert.category;
		const group = groups.get(name) ?? {
			total: 0,
			cancelled: 0,
			clients: new Set<string>(),
		};
		group.total++;
		group.clients.add(b.client.id);
		if (b.status === "cancelled") group.cancelled++;
		groups.set(name, group);
	}
	const rows = [...groups.entries()].sort((a, b) => b[1].total - a[1].total);
	const difference = recent.length - previous.length;
	function download() {
		const data = [
			[
				"Period start UTC",
				"Period end UTC",
				"Category",
				"Bookings",
				"Confirmed",
				"Cancelled",
				"Unique clients",
			],
			...rows.map(([name, g]) => [
				new Date(since).toISOString(),
				new Date(end).toISOString(),
				name,
				g.total,
				g.total - g.cancelled,
				g.cancelled,
				g.clients.size,
			]),
		];
		const url = URL.createObjectURL(
			new Blob([data.map((row) => row.map(csvCell).join(",")).join("\r\n")], {
				type: "text/csv;charset=utf-8",
			}),
		);
		const link = document.createElement("a");
		link.href = url;
		link.download = "booking-report-" + duration + "d.csv";
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
	return (
		<section className={panel}>
			<h2 className="font-semibold">{tr("Booking report")}</h2>
			<div className="grid gap-3 sm:grid-cols-3">
				<select
					aria-label={tr("Period")}
					className={selectStyle}
					value={duration}
					onChange={(e) => period(Number(e.target.value))}
				>
					{[...new Set([7, 30, 90, 365, reportDays])]
						.sort((a, b) => a - b)
						.map((n) => (
							<option key={n} value={n}>
								{n} {tr("days")}
							</option>
						))}
				</select>
				<select
					aria-label={tr("Category")}
					className={selectStyle}
					value={category}
					onChange={(e) => choose(e.target.value)}
				>
					<option value="">{tr("All categories")}</option>
					{categories.map((c) => (
						<option key={c} value={c}>
							{c}
						</option>
					))}
				</select>
				{csv && (
					<Button variant="outline" onClick={download} disabled={!rows.length}>
						{tr("Export CSV")}
					</Button>
				)}
			</div>
			<div className="bg-muted grid gap-2 rounded-xl p-4 text-sm sm:grid-cols-3">
				<p>
					{tr("Bookings")} <strong>{recent.length}</strong>
				</p>
				<p>
					{tr("Unique clients")}{" "}
					<strong>{new Set(recent.map((b) => b.client.id)).size}</strong>
				</p>
				<p>
					{tr("Change from previous period")}{" "}
					<strong>
						{difference > 0 ? "+" : ""}
						{difference}
					</strong>
				</p>
			</div>
			{!rows.length && <p>{tr("No bookings in this period.")}</p>}
			{rows.map(([name, g]) => (
				<div key={name} className="grid gap-1 text-sm">
					<div className="flex flex-wrap justify-between gap-2">
						<strong>{name}</strong>
						<span>
							{g.total} · {g.cancelled} {tr("cancelled")}
						</span>
					</div>
					<progress
						aria-label={name}
						className="accent-primary h-2 w-full"
						max={recent.length}
						value={g.total}
					/>
				</div>
			))}
		</section>
	);
}
