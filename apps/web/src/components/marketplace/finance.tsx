import {
	type Action,
	type Item,
	type Rules,
	type Summary,
	titles,
} from "@repo/contracts/finance";
import { attendanceLabel } from "@repo/contracts/room";
import { useState } from "react";
import { formatPrice as money } from "@/lib/format";
import {
	Field,
	panel,
	Save,
	selectStyle,
	useResource,
	useSave,
} from "./shared";

const toggles = {
	payments: "Accept payment submissions",
	payouts: "Accept withdrawal requests",
	wallet: "Wallet credit",
	original: "Original method refunds",
};
const amounts = {
	earlyRefund: "Early refund (%)",
	missedRefund: "Client absence refund (%)",
	expertRefund: "Expert cancellation or absence refund (%)",
	minimum: "Minimum withdrawal (cents)",
	maximum: "Maximum withdrawal (cents)",
	fee: "Withdrawal fee (cents)",
	interval: "Hours between requests",
};
const strings = {
	methods: "Payment methods (comma separated)",
	payoutMethods: "Payout methods (comma separated)",
	instructions: "Payment instructions",
	proof: "Evidence requirements",
};
export function FinanceSettings({
	value,
	onChange,
}: {
	value: Rules;
	onChange: (next: Rules) => void;
}) {
	return (
		<fieldset className="grid min-w-0 gap-4 border-y py-5 sm:grid-cols-2">
			<legend className="font-semibold">Manual payments and withdrawals</legend>
			{(Object.keys(toggles) as (keyof typeof toggles)[]).map((k) => (
				<label key={k} className="flex items-center gap-2 text-sm">
					<input
						type="checkbox"
						checked={value[k]}
						onChange={(e) => onChange({ ...value, [k]: e.target.checked })}
					/>
					{toggles[k]}
				</label>
			))}
			{(Object.keys(strings) as (keyof typeof strings)[]).map((k) => (
				<Field
					key={k}
					label={strings[k]}
					value={value[k]}
					onChange={(e) => onChange({ ...value, [k]: e.target.value })}
				/>
			))}
			{(Object.keys(amounts) as (keyof typeof amounts)[]).map((k) => (
				<Field
					key={k}
					label={amounts[k]}
					type="number"
					min={0}
					value={Number.isNaN(value[k]) ? "" : value[k]}
					onChange={(e) => onChange({ ...value, [k]: e.target.valueAsNumber })}
				/>
			))}
			<p className="text-muted-foreground col-span-full text-sm">
				Methods, payment intake and withdrawal rules apply immediately. Booking
				percentages, deadlines and refund choices are saved at booking. All
				transfers require manual confirmation.
			</p>
		</fieldset>
	);
}

export function Finance({
	audience: role,
	account,
}: {
	audience: "client" | "expert" | "admin";
	account?: string;
}) {
	const { data, error } = useResource<Summary>("finance");
	if (!data) return <p>{error?.message ?? "Loading payment history…"}</p>;
	const expert = role === "expert";
	const admin = role === "admin";
	const balances =
		role === "client"
			? { Wallet: data.wallet }
			: {
					Available: data.available,
					Held: data.pending,
					Disputed: data.disputed,
					Reserved: data.reserved,
					"Withdrawn (gross)": data.paid,
					...(admin ? { Commission: data.commission } : {}),
				};
	const items = data.items.filter((i) =>
		account ? i.account === account : !admin || i.events.length > 0,
	);
	return (
		<section className={panel}>
			<header>
				<h2 className="text-lg font-semibold">
					{admin
						? "Payment and dispute review"
						: expert
							? "Earnings and withdrawals"
							: "Payments and refunds"}
				</h2>
				<p className="text-muted-foreground text-sm">
					Simulation only · Use fictional references and notes. Never enter
					banking or card details.
				</p>
			</header>
			<dl className="flex flex-wrap gap-4">
				{Object.entries(balances).map(([label, amount]) => (
					<div className="bg-muted rounded-lg px-4 py-2" key={label}>
						<dt className="text-sm">{label}</dt>
						<dd className="text-lg font-semibold tabular-nums">
							{money(amount)}
						</dd>
					</div>
				))}
			</dl>
			{expert && (
				<>
					<p className="text-sm">
						Withdraw {money(data.rules.minimum)} to {money(data.rules.maximum)}{" "}
						· Fee {money(data.rules.fee)} · {data.rules.interval} hours between
						requests
					</p>
					{data.canRequest ? (
						<Decision key={data.version} data={data} />
					) : (
						<p className="text-sm">No withdrawal available right now.</p>
					)}
				</>
			)}
			{!items.length && (
				<p className="text-muted-foreground text-sm">
					{account
						? "No payment record for this booking."
						: "No financial activity yet."}
				</p>
			)}
			{items
				.sort(
					(a, b) =>
						Number(!!b.actions.length) - Number(!!a.actions.length) ||
						b.version - a.version,
				)
				.map((i) => (
					<details
						open={!!account}
						key={i.account}
						className="min-w-0 border-t pt-4 break-words"
					>
						<summary className="cursor-pointer text-sm">
							<strong>
								{i.status} · {money(i.amount)}
							</strong>{" "}
							{i.actions.length > 0 && (
								<span className="text-primary"> · Actions available</span>
							)}
							<span className="text-muted-foreground mt-1 block">
								{i.label.split(" · ").slice(0, -1).join(" · ")} ·{" "}
								{new Date(i.label.split(" · ").at(-1) ?? "").toLocaleString()}
							</span>
						</summary>
						<div className="mt-3 grid gap-3 text-sm">
							<p className="break-all">
								{i.account} · {i.method}
							</p>
							{i.until > 0 ? (
								<p>
									Expert {money(i.earned)} · Commission {money(i.commission)} ·
									Refund {money(i.refund)} {i.destination} · Earnings held until{" "}
									{new Date(i.until).toLocaleString()}
								</p>
							) : (
								<p>
									Net transfer {money(i.amount - i.fee)} · Fee {money(i.fee)}
								</p>
							)}
							{admin && i.until > 0 && (
								<p>Attendance · {attendanceLabel(i.attendance ?? {})}</p>
							)}
							{i.events.map((e) => (
								<div key={e.id} className="bg-muted rounded-lg p-3">
									<strong>{titles[e.entry.action]}</strong> · {e.entry.role} ·{" "}
									{new Date(e.createdAt).toLocaleString()}
									<p>
										{e.entry.reason} {e.entry.reference}
									</p>
									{admin && <small>Actor {e.actor}</small>}
								</div>
							))}
							{!!i.actions.length && (
								<Decision key={i.version} item={i} data={data} />
							)}
						</div>
					</details>
				))}
		</section>
	);
}

function Decision({ item, data }: { item?: Item; data: Summary }) {
	const actions: Action[] = item?.actions ?? ["request"];
	const [selection, set] = useState<Action>(actions[0]);
	const action = actions.includes(selection) ? selection : actions[0];
	const save = useSave("finance");
	const method =
		action === "submit"
			? data.rules.methods
			: action === "request"
				? data.rules.payoutMethods
				: "";
	const reference =
		action === "submit" ||
		action === "paid" ||
		(action === "refund" && item?.destination === "original");
	return (
		<form
			className="grid min-w-0 gap-3 rounded-xl border p-3"
			onSubmit={(e) => {
				e.preventDefault();
				const fields = new FormData(e.currentTarget);
				save.mutate({
					account: item?.account ?? "withdrawal",
					version: item?.version ?? data.version,
					action,
					reason: fields.get("reason"),
					reference: fields.get("reference") ?? "",
					method: fields.get("method") ?? "",
					amount: Math.round(
						Number(fields.get("amount")) * (action === "request" ? 100 : 1),
					),
				});
			}}
		>
			<label>
				Action
				<select
					className={selectStyle}
					value={action}
					onChange={(e) => set(e.target.value as Action)}
				>
					{actions.map((a) => (
						<option key={a} value={a}>
							{titles[a]}
						</option>
					))}
				</select>
			</label>
			<div key={action} className="grid min-w-0 gap-3">
				{action === "submit" && (
					<p>
						{data.rules.instructions} {data.rules.proof}
					</p>
				)}
				{method && (
					<label>
						Method
						<select name="method" className={selectStyle}>
							{method.split(",").map((m) => (
								<option key={m}>{m.trim()}</option>
							))}
						</select>
					</label>
				)}
				{reference && (
					<Field label="Unique test reference" name="reference" minLength={3} />
				)}
				{action === "request" && (
					<Field
						name="amount"
						label="Withdrawal amount (USD)"
						type="number"
						min={data.rules.minimum / 100}
						max={Math.min(data.available, data.rules.maximum) / 100}
						step="0.01"
					/>
				)}
				{action === "resolve" && (
					<Field
						name="amount"
						label="Client refund percentage (0 releases earnings)"
						type="number"
						min={0}
						max={100}
					/>
				)}
				{action === "replacement" && (
					<Field
						name="amount"
						label="Agreed replacement slot ID"
						type="number"
						min={1}
					/>
				)}
				<Field
					name="reason"
					label="Reason or test evidence"
					minLength={2}
					maxLength={400}
				/>
				<Save action={save} label={titles[action]} />
			</div>
		</form>
	);
}
