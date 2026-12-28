import { type Offering, servicesSchema } from "@repo/contracts/marketplace";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useText as useDashboardText } from "@/lib/language";
import { Field, panel, Save, selectStyle, useSave } from "./shared";
export function ServiceEditor({ initial }: { initial: Offering[] }) {
	const tr = useDashboardText();
	const [items, set] = useState(initial);
	const action = useSave("services", "PUT");
	const parsed = servicesSchema.safeParse(items);
	function update(i: number, patch: Partial<Offering>) {
		set(
			items.map((item, index) => (index === i ? { ...item, ...patch } : item)),
		);
	}
	return (
		<form
			className={panel}
			onSubmit={(e) => {
				e.preventDefault();
				if (parsed.success) action.mutate({ services: parsed.data });
			}}
		>
			<header>
				<h2 className="text-lg font-semibold">{tr("Consultation services")}</h2>
				<p className="text-muted-foreground text-sm">
					{tr(
						"Offer up to ten services. Only slots matching a service duration appear to clients. With no services, your profile rate applies to all slots.",
					)}
				</p>
			</header>
			{items.map((item, i) => (
				<fieldset
					className="grid min-w-0 items-end gap-3 border-t pt-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_auto]"
					key={"service-" + i}
				>
					<legend className="text-sm font-medium">
						{tr("Service")} {i + 1}
					</legend>
					<Field
						label={tr("Service name")}
						value={item.name}
						onChange={(e) => update(i, { name: e.target.value })}
					/>
					<label className="text-sm">
						{tr("Format")}
						<select
							className={selectStyle}
							value={item.format}
							onChange={(e) =>
								update(i, { format: e.target.value as Offering["format"] })
							}
						>
							<option>Video</option>
							<option>Voice</option>
							<option>Live chat</option>
						</select>
					</label>
					<Field
						label={tr("Minutes")}
						type="number"
						min={10}
						max={240}
						value={item.minutes || ""}
						onChange={(e) => update(i, { minutes: e.target.valueAsNumber })}
					/>
					<Field
						label={tr("Price (USD)")}
						type="number"
						min={0}
						max={10000}
						step="0.01"
						value={Number.isNaN(item.priceCents) ? "" : item.priceCents / 100}
						onChange={(e) =>
							update(i, {
								priceCents: Math.round(e.target.valueAsNumber * 100),
							})
						}
					/>
					<Button
						type="button"
						variant="ghost"
						onClick={() => set(items.filter((_, index) => index !== i))}
					>
						{tr("Remove")}
					</Button>
				</fieldset>
			))}
			<Button
				className="w-fit"
				type="button"
				variant="outline"
				disabled={items.length >= 10}
				onClick={() =>
					set([
						...items,
						{ name: "", minutes: 30, format: "Video", priceCents: 0 },
					])
				}
			>
				{tr("Add service")}
			</Button>
			{!parsed.success && <p role="alert">{parsed.error.issues[0]?.message}</p>}
			<Save
				action={action}
				disabled={
					!parsed.success || JSON.stringify(items) === JSON.stringify(initial)
				}
				label={tr("Save services")}
			/>
		</form>
	);
}
