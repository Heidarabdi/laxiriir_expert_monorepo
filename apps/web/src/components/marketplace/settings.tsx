import { defaults } from "@repo/contracts/finance";
import {
	type Policy,
	type PolicyRevision,
	policySchema,
} from "@repo/contracts/marketplace";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useText as useDashboardText } from "@/lib/language";
import { CommunicationSettings } from "./communication-settings";
import { DashboardSettings } from "./dashboard";
import { FinanceSettings } from "./finance";
import { PromotionSettings, Promotions } from "./promotions";
import { Field, panel, Save, useResource, useSave } from "./shared";

type Settings = {
	turnReady: boolean;
	revision: number;
	policy: Policy;
	history: PolicyRevision[];
};
const labels = {
	commission: "Commission (%)",
	cancellationHours: "Change cutoff (hours)",
	lateRefund: "Late refund (%)",
	reschedules: "Maximum reschedules",
	graceMinutes: "Grace period (minutes)",
	disputeHours: "Dispute window (hours)",
	holdHours: "Earnings hold (hours)",
};
export function PlatformSettings() {
	const tr = useDashboardText();
	const { data, error } = useResource<Settings>("settings");
	return data ? (
		<>
			<Editor key={data.revision} {...data} />
			<Promotions />
		</>
	) : (
		<p>{error?.message ?? tr("Loading marketplace settings…")}</p>
	);
}
function Editor({ revision, policy, history, turnReady }: Settings) {
	const tr = useDashboardText();
	const [draft, set] = useState({
		...policy,
		finance: policy.finance ?? defaults,
	});
	const save = useSave("settings", "PUT");
	const result = policySchema.safeParse(draft);
	const changed = JSON.stringify(draft) !== JSON.stringify(policy);
	function update(index: number, patch: Partial<Policy["categories"][number]>) {
		set({
			...draft,
			categories: draft.categories.map((item, i) =>
				i === index ? { ...item, ...patch } : item,
			),
		});
	}
	return (
		<form
			className={panel}
			onSubmit={(e) => {
				e.preventDefault();
				if (result.success) save.mutate({ policy: result.data, revision });
			}}
		>
			<header>
				<h2 className="text-xl font-semibold">{tr("Marketplace settings")}</h2>
				<p className="text-muted-foreground text-sm">
					{tr("Version")} {revision}{" "}
					{tr(
						"· Changes apply to new bookings. Manual review only. No money moves in this preview.",
					)}
				</p>
			</header>
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
					<Field
						key={key}
						label={tr(labels[key])}
						type="number"
						min={0}
						value={Number.isNaN(draft[key]) ? "" : draft[key]}
						onChange={(e) => set({ ...draft, [key]: e.target.valueAsNumber })}
					/>
				))}
			</div>
			<DashboardSettings
				rules={draft.dashboard}
				change={(dashboard) => set({ ...draft, dashboard })}
			/>
			<CommunicationSettings
				rules={draft.communication}
				ready={turnReady}
				change={(communication) => set({ ...draft, communication })}
			/>
			<PromotionSettings
				value={draft.promotion}
				onChange={(promotion) => set({ ...draft, promotion })}
			/>
			<FinanceSettings
				value={draft.finance}
				onChange={(finance) => set({ ...draft, finance })}
			/>
			<div>
				<h3 className="font-semibold">{tr("Expert categories")}</h3>
				<p className="text-muted-foreground text-sm">
					{tr(
						"Pausing a category hides its experts and stops new applications and bookings.",
					)}
				</p>
			</div>
			{draft.categories.map((category, i) => (
				<div
					className="grid items-center gap-3 border-t pt-4 md:grid-cols-[1fr_2fr_auto]"
					key={policy.categories[i]?.name ?? "new-" + i}
				>
					{i < policy.categories.length ? (
						<strong className="text-sm">{category.name}</strong>
					) : (
						<Field
							label={tr("Category name")}
							value={category.name}
							onChange={(e) => update(i, { name: e.target.value })}
						/>
					)}
					<Field
						label={tr("Verification requirement")}
						value={category.requirement}
						onChange={(e) => update(i, { requirement: e.target.value })}
					/>
					<label className="flex items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={category.active}
							onChange={(e) => update(i, { active: e.target.checked })}
						/>
						{tr("Active")}
					</label>
				</div>
			))}
			<div className="flex flex-wrap gap-2">
				<Button
					type="button"
					variant="outline"
					onClick={() =>
						set({
							...draft,
							categories: [
								...draft.categories,
								{ name: "", requirement: "", active: true },
							],
						})
					}
				>
					{tr("Add category")}
				</Button>
				<Button type="button" variant="ghost" onClick={() => set(policy)}>
					{tr("Discard edits")}
				</Button>
			</div>
			{!result.success && <p role="alert">{result.error.issues[0]?.message}</p>}
			<Save
				action={save}
				label={tr("Save marketplace settings")}
				disabled={!result.success || !changed}
			/>
			<details>
				<summary className="cursor-pointer text-sm font-medium">
					{tr("Recent changes")}
				</summary>
				{history.length === 0 && <p>{tr("Using launch defaults.")}</p>}
				{history.map((item) => (
					<p key={item.revision} className="mt-2 text-sm">
						{tr("Version")} {item.revision} · {item.actor} ·{" "}
						{new Date(item.createdAt).toLocaleString()} ·{" "}
						{item.policy.categories.filter((c) => c.active).length}{" "}
						{tr("active categories ·")} {item.policy.commission}
						{tr("% commission")}
					</p>
				))}
			</details>
		</form>
	);
}
