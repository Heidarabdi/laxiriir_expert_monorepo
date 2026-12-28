import type { Communication } from "@repo/contracts/room";
import { useText as useDashboardText } from "@/lib/language";
import { Field, selectStyle } from "./shared";

const switches = {
	sockets: "Live updates over WebSockets",
	typing: "Typing indicators",
	presence: "Online status",
	receipts: "Delivery and read indicators",
	autoReconnect: "Automatic reconnection",
	media: "Voice and video calls",
	deviceCheck: "Pre-call device check",
	quality: "Connection quality",
	audioFallback: "Switch to audio on weak connections",
	turn: "Cloudflare TURN relay fallback",
};
export function CommunicationSettings({
	rules,
	ready,
	change,
}: {
	rules: Communication;
	ready: boolean;
	change: (r: Communication) => void;
}) {
	const tr = useDashboardText();
	return (
		<fieldset className="grid min-w-0 gap-4 border-y py-5 sm:grid-cols-2">
			<legend className="font-semibold">{tr("Consultation rooms")}</legend>
			<p className="text-muted-foreground col-span-full text-sm">
				{tr(
					"Changes apply to live rooms on the next refresh. Chat stays available when calls are off. When sockets are unavailable, chat and signaling use polling.",
				)}
			</p>
			{(Object.keys(switches) as (keyof typeof switches)[]).map((k) => (
				<label key={k} className="flex items-center gap-2 text-sm">
					<input
						type="checkbox"
						className="size-4"
						checked={rules[k]}
						disabled={k === "turn" && !ready && !rules.turn}
						onChange={(e) => change({ ...rules, [k]: e.target.checked })}
					/>
					{tr(switches[k])}
				</label>
			))}
			{!ready && (
				<p className="bg-muted col-span-full rounded-lg p-3 text-sm">
					{tr(
						"TURN is locked off. Server authorization and relay credentials are required before enabling billable traffic.",
					)}
				</p>
			)}
			<Field
				label={tr("Fallback chat interval (seconds)")}
				type="number"
				min={3}
				max={60}
				value={rules.pollSeconds || ""}
				onChange={(e) =>
					change({ ...rules, pollSeconds: e.target.valueAsNumber })
				}
			/>
			<Field
				label={tr("Reconnect attempts")}
				type="number"
				min={1}
				max={12}
				value={rules.retries || ""}
				onChange={(e) => change({ ...rules, retries: e.target.valueAsNumber })}
			/>
			<Field
				label={tr("Audio fallback at packet loss (%)")}
				type="number"
				min={1}
				max={50}
				value={rules.lossPercent || ""}
				onChange={(e) =>
					change({ ...rules, lossPercent: e.target.valueAsNumber })
				}
			/>
			<label className="text-sm">
				{tr("Preferred camera resolution")}
				<select
					className={selectStyle}
					value={rules.videoHeight}
					onChange={(e) =>
						change({
							...rules,
							videoHeight: Number(
								e.target.value,
							) as Communication["videoHeight"],
						})
					}
				>
					{[360, 480, 720].map((n) => (
						<option key={n} value={n}>
							{n}p
						</option>
					))}
				</select>
			</label>
		</fieldset>
	);
}
