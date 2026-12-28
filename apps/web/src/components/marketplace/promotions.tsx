import type { Policy } from "@repo/contracts/marketplace";
import { useState } from "react";
import { useCurrentUser } from "@/hooks/use-auth";
import { formatPrice } from "@/lib/format";
import { useText as useDashboardText, useText } from "@/lib/language";
import {
	Field,
	panel,
	Save,
	selectStyle,
	useResource,
	useSave,
} from "./shared";

type Rules = Policy["promotion"];
type Promotion = {
	expertId: string;
	name: string;
	version: number;
	action: string;
	price: number;
	days: number;
	end: number;
	reason: string;
	reference: string;
	active: boolean;
};

export function Sponsored({ until }: { until?: number }) {
	const t = useText();
	if (!until || until <= Date.now()) return null;
	return (
		<span className="inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-950">
			{t("Sponsored")}
		</span>
	);
}
export function PromotionSettings({
	value,
	onChange,
}: {
	value: Rules;
	onChange: (r: Rules) => void;
}) {
	const tr = useDashboardText();
	return (
		<fieldset className="grid gap-4 border-y py-4 sm:grid-cols-3">
			<legend className="font-semibold">{tr("Sponsored experts")}</legend>
			<label className="col-span-full">
				<input
					type="checkbox"
					checked={value.enabled}
					onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
				/>{" "}
				{tr("Accept requests and show active placements")}
			</label>
			<p className="text-muted-foreground col-span-full text-sm">
				{tr(
					"Disabling hides placements immediately. Existing end dates stay fixed. The oldest active placements keep priority if you reduce capacity. Prices and durations apply to new requests.",
				)}
			</p>
			{(["priceCents", "days", "slots"] as const).map((key) => (
				<Field
					key={key}
					type="number"
					min={key === "priceCents" ? 0 : 1}
					label={
						{
							priceCents: "Price (USD cents)",
							days: "Duration (days)",
							slots: "Sponsored spaces",
						}[key]
					}
					value={Number.isNaN(value[key]) ? "" : value[key]}
					onChange={(e) =>
						onChange({ ...value, [key]: e.target.valueAsNumber })
					}
				/>
			))}
		</fieldset>
	);
}
export function Promotions() {
	const tr = useDashboardText();
	const { data: user } = useCurrentUser();
	const { data, error } = useResource<{ rules: Rules; items: Promotion[] }>(
		"promotions",
	);
	const admin = user?.primaryRole === "admin";
	if (!data || !user) return error ? <p role="alert">{error.message}</p> : null;
	const { rules, items } = data;
	if (!admin && !rules.enabled && !items.length) return null;
	return (
		<section className={panel}>
			<h2 className="text-lg font-semibold">{tr("Sponsored listings")}</h2>
			<p className="text-sm">
				{rules.enabled
					? formatPrice(rules.priceCents) + " for " + rules.days + " days"
					: tr("Placements paused")}{" "}
				{tr(
					"· Optional, labeled placement in the directory. Simulation only. No change to verification or ratings.",
				)}
			</p>
			{admin && !items.length && <p>{tr("No requests yet.")}</p>}
			{items.map((item) => (
				<PromotionForm
					key={item.version}
					item={item}
					admin={admin}
					rules={rules}
					expertId={item.expertId}
				/>
			))}
			{!admin && !items.length && (
				<PromotionForm admin={false} rules={rules} expertId={user.userId} />
			)}
		</section>
	);
}
function PromotionForm({
	item,
	admin,
	rules,
	expertId,
}: {
	item?: Promotion;
	admin: boolean;
	rules: Rules;
	expertId: string;
}) {
	const tr = useDashboardText();
	const save = useSave("promotions");
	const pending = item?.action === "sponsorRequest";
	const [action, set] = useState(
		admin ? (item?.active ? "sponsorStop" : "sponsorReject") : "sponsorRequest",
	);
	const canAct = admin
		? pending || item?.active
		: rules.enabled && !pending && !item?.active;
	return (
		<div className="grid gap-3 border-t pt-3 text-sm">
			{item && (
				<>
					<strong>
						{item.name} · {formatPrice(item.price)} / {item.days} {tr("days")}
					</strong>
					<p>
						{pending
							? tr("Pending approval")
							: item.active
								? "Approved through " + new Date(item.end).toLocaleString()
								: item.action === "sponsorReject"
									? tr("Declined")
									: tr("Ended")}{" "}
						· {item.reason}
					</p>
				</>
			)}
			{canAct && (
				<form
					className="grid gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						const f = new FormData(e.currentTarget);
						save.mutate({
							action,
							expertId,
							version: item?.version ?? 0,
							price: admin ? item?.price : rules.priceCents,
							days: admin ? item?.days : rules.days,
							reason: f.get("reason"),
							reference: f.get("reference") ?? "",
						});
					}}
				>
					{admin && pending && (
						<label>
							{tr("Decision")}
							<select
								className={selectStyle}
								value={action}
								onChange={(e) => set(e.target.value)}
							>
								<option value="sponsorReject">{tr("Decline")}</option>
								<option disabled={!rules.enabled} value="sponsorApprove">
									{tr("Approve and start")}
								</option>
							</select>
						</label>
					)}
					<Field
						label={admin ? tr("Decision reason") : tr("Promotion request note")}
						name="reason"
						minLength={3}
						maxLength={300}
					/>
					{action === "sponsorApprove" && !!item?.price && (
						<Field
							label={tr("Verified simulated payment reference")}
							name="reference"
							minLength={3}
							maxLength={80}
						/>
					)}
					<Save
						action={save}
						label={
							admin
								? pending
									? tr("Record decision")
									: tr("End promotion")
								: tr("Request sponsored placement")
						}
					/>
				</form>
			)}
		</div>
	);
}
