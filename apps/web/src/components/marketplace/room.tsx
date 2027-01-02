import {
	attendanceLabel,
	type RoomAction,
	type RoomView,
	summaryLimit,
} from "@repo/contracts/room";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-auth";
import {
	useConversation,
	useMarkConversationRead,
	useSendMessage,
} from "@/hooks/use-workspace";
import { useText as useDashboardText } from "@/lib/language";
import { Call } from "./call";
import { DeviceCheck } from "./device-check";
import { panel, request, selectStyle } from "./shared";
import { useLiveRoom } from "./use-live-room";

function Chat({
	id,
	live,
	rules,
}: {
	id: string;
	live: ReturnType<typeof useLiveRoom>;
	rules: RoomView["communication"];
}) {
	const tr = useDashboardText();
	const { data: user } = useCurrentUser();
	const { mutate: mark } = useMarkConversationRead();
	const { emit, connected } = live;
	const { data, refetch, error } = useConversation(id);
	const send = useSendMessage();
	const draft = useRef<{ body: string; clientMessageId: string } | undefined>(
		undefined,
	);
	const [body, set] = useState("");
	const log = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (connected) return;
		const timer = setInterval(
			() => void refetch({ cancelRefetch: false }),
			rules.pollSeconds * 1000,
		);
		return () => clearInterval(timer);
	}, [refetch, connected, rules.pollSeconds]);
	const seen = useRef("");
	useEffect(() => {
		if (!user || !rules.receipts) return;
		const latest = data?.messages
			.slice()
			.reverse()
			.find((m) => m.senderUserId !== user.userId && !m.readAt);
		if (!latest) return;
		if (connected) emit({ kind: "delivered", id: latest.id });
		const read = () => {
			if (
				document.visibilityState === "visible" &&
				seen.current !== latest.id
			) {
				seen.current = latest.id;
				mark(id, {
					onError: () => {
						seen.current = "";
					},
				});
			}
		};
		read();
		document.addEventListener("visibilitychange", read);
		return () => document.removeEventListener("visibilitychange", read);
	}, [id, data, user, rules.receipts, connected, emit, mark]);
	const count = data?.messages.length;
	useEffect(() => {
		if (count && log.current) log.current.scrollTop = log.current.scrollHeight;
	}, [count]);
	return (
		<div className="grid min-w-0 gap-3">
			<h3 className="font-medium">
				{tr("Session chat ·")} {connected ? tr("Live") : tr("Polling")}
			</h3>
			{rules.typing && live.typing && (
				<p aria-live="polite" className="text-sm">
					{tr("Typing…")}
				</p>
			)}
			<div
				ref={log}
				role="log"
				className="bg-muted grid h-[clamp(13rem,34dvh,24rem)] grid-cols-1 content-start gap-3 overflow-y-auto overscroll-contain rounded-xl p-3"
			>
				{!count && (
					<p className="text-sm">
						{tr("Messages here also appear in your booking conversation.")}
					</p>
				)}
				{data?.messages.map((m) => (
					<div
						key={m.id}
						className={
							m.senderUserId === user?.userId
								? "bg-primary text-primary-foreground max-w-[88%] justify-self-end rounded-xl px-3 py-2"
								: "bg-background max-w-[88%] justify-self-start rounded-xl px-3 py-2"
						}
					>
						<p className="text-sm break-words whitespace-pre-wrap">{m.body}</p>
						<small>
							{new Date(m.createdAt).toLocaleTimeString()}{" "}
							{rules.receipts &&
								m.senderUserId === user?.userId &&
								(m.readAt
									? " · " + tr("Read")
									: live.delivered.has(m.id)
										? " · " + tr("Delivered")
										: " · " + tr("Sent"))}
						</small>
					</div>
				))}
			</div>
			<form
				className="grid gap-2"
				onSubmit={(e) => {
					e.preventDefault();
					if (!body.trim() || send.isPending) return;
					if (draft.current?.body !== body.trim())
						draft.current = {
							body: body.trim(),
							clientMessageId: crypto.randomUUID(),
						};
					send.mutate(
						{ bookingId: id, message: draft.current },
						{
							onSuccess: () => {
								draft.current = undefined;
								set("");
								live.type(false);
							},
						},
					);
				}}
			>
				<Textarea
					aria-label={tr("Session message")}
					readOnly={send.isPending}
					maxLength={4000}
					required
					value={body}
					onBlur={() => live.type(false)}
					onChange={(e) => {
						set(e.target.value);
						live.type(!!e.target.value);
					}}
					placeholder={tr("Write a message")}
				/>
				<Button disabled={send.isPending || !body.trim()}>
					{tr("Send message")}
				</Button>
			</form>
			{(send.error || error) && (
				<p role="alert">{tr("Unable to sync chat. Check your connection.")}</p>
			)}
		</div>
	);
}

export function ConsultationRoom({ id }: { id: string }) {
	const tr = useDashboardText();
	const cache = useQueryClient();
	const [view, set] = useState<RoomView>();
	const [joined, join] = useState(false);
	const [error, fail] = useState("");
	const [pending, wait] = useState(false);
	const [missed, retry] = useState(0);
	const limit = useRef(0);
	const sequence = useRef(0);
	const live = useLiveRoom(id, joined, view?.communication);
	const signal = live.outgoing;
	const update = useCallback(
		async (command: RoomAction) => {
			const n = ++sequence.current;
			const silent = command.action === "status" || command.action === "pulse";
			if (!silent) wait(true);
			try {
				const next = await request<RoomView>(
					"rooms/" + encodeURIComponent(id),
					"POST",
					command,
				);
				if (n !== sequence.current) return;
				fail("");
				retry(0);
				limit.current = next.communication.autoReconnect
					? Math.min(2, next.communication.retries)
					: 0;
				set(next);
				if (next.phase !== "Live" || command.action === "leave") join(false);
				else if (command.action === "join") join(true);
				if (command.action === "confirm" || command.action === "review")
					void cache.invalidateQueries();
			} catch (e) {
				if (n === sequence.current) {
					fail(
						e instanceof Error ? e.message : tr("Could not reach the room."),
					);
					if (command.action === "leave") join(false);
					if (silent) retry((n) => n + 1);
				}
			} finally {
				if (!silent) wait(false);
			}
		},
		[id, cache, tr],
	);
	useEffect(() => {
		void update({ action: "status" });
		return () => {
			sequence.current++;
		};
	}, [update]);
	useEffect(() => {
		if (joined && missed > limit.current) {
			join(false);
			return;
		}
		if (
			pending ||
			view?.phase === "Cancelled" ||
			view?.phase === "Closed" ||
			view?.phase === "Completed"
		)
			return;
		const timer = setTimeout(
			() =>
				void update(
					joined
						? { action: "pulse", signal: signal.current }
						: { action: "status" },
				),
			joined
				? live.connected && !missed
					? 8000
					: 3500
				: view?.phase === "Scheduled"
					? Math.max(1000, Math.min(view.start - view.now, 30000))
					: 15000,
		);
		return () => clearTimeout(timer);
	}, [view, joined, pending, update, live.connected, missed, signal]);
	useEffect(() => {
		if (!joined || !view) return;
		const timer = setTimeout(
			() => {
				join(false);
				void update({ action: "status" });
			},
			Math.max(0, view.end - view.now),
		);
		return () => clearTimeout(timer);
	}, [view, joined, update]);
	return (
		<section className={panel}>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="text-lg font-semibold">
					{tr(view?.format ?? "Consultation")} {tr("room")}
				</h2>
				<span className="bg-muted rounded-full px-3 py-1 text-sm">
					{tr(view?.phase ?? "Connecting…")}
				</span>
			</div>
			{error && (
				<div role="alert">
					{error}{" "}
					<Button
						variant="outline"
						onClick={() => void update({ action: "status" })}
					>
						{tr("Refresh")}
					</Button>
				</div>
			)}
			{view &&
				!joined &&
				view.communication.media &&
				view.communication.deviceCheck &&
				view.format !== "Live chat" &&
				["Scheduled", "Live"].includes(view.phase) && (
					<DeviceCheck
						video={view.format === "Video"}
						height={view.communication.videoHeight}
					/>
				)}
			{view?.phase === "Scheduled" && (
				<p>
					{tr("Opens at")} {new Date(view.start).toLocaleString()}{" "}
					{tr("in your time zone.")}
				</p>
			)}
			{view?.phase === "Payment required" && (
				<p>
					{view.side === "client"
						? tr("Submit your simulated payment below. ")
						: ""}
					{tr("The room opens after payment approval at the scheduled time.")}
				</p>
			)}
			{view?.phase === "Live" && (
				<>
					<p className="text-sm">
						{view.communication.presence &&
							((live.connected ? live.online : view.peerOnline)
								? tr("Other participant present")
								: tr("Waiting for the other participant"))}{" "}
						· {Math.ceil((view.end - view.now) / 60000)} {tr("min remaining")}
					</p>
					{joined ? (
						<>
							<div className="grid min-w-0 grid-cols-1 items-start gap-5 xl:has-[>div:nth-child(2)]:grid-cols-2">
								{view.communication.media && view.format !== "Live chat" && (
									<Call
										side={view.side}
										video={view.format === "Video"}
										id={id}
										rules={view.communication}
										restart={live.restart}
										emit={live.emit}
										signal={
											live.connected && live.incoming !== undefined
												? (live.incoming ?? undefined)
												: view.signal
										}
										send={live.send}
									/>
								)}
								<Chat id={id} rules={view.communication} live={live} />
							</div>
							<Button
								variant="outline"
								onClick={() => {
									join(false);
									void update({ action: "leave" });
								}}
							>
								{tr("Leave room")}
							</Button>
						</>
					) : (
						<Button
							disabled={pending}
							onClick={() => void update({ action: "join" })}
						>
							{tr("Join consultation")}
						</Button>
					)}
				</>
			)}
			{view && Object.keys(view.attendance).length > 0 && (
				<p className="text-muted-foreground text-sm">
					{attendanceLabel(view.attendance)}
				</p>
			)}
			{view?.phase === "Ended" && (
				<>
					{view.canConfirm ? (
						<Button
							disabled={pending}
							onClick={() => void update({ action: "confirm" })}
						>
							{tr("Confirm consultation completed")}
						</Button>
					) : (
						<p>
							{view.confirmed
								? tr("Waiting for the other participant to confirm.")
								: tr(
										"Attendance incomplete. Contact support or raise a dispute.",
									)}
						</p>
					)}
				</>
			)}
			{view?.phase === "In review" && (
				<p>{tr("Settlement is on hold while an admin reviews the dispute.")}</p>
			)}
			{view?.canShareSummary && (
				<form
					className="grid gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						const data = new FormData(e.currentTarget);
						const text = String(data.get("summary") ?? "").trim();
						if (text) void update({ action: "shareSummary", text });
					}}
				>
					<label htmlFor={"summary-" + id} className="grid gap-2 font-medium">
						{tr("Session summary")}
						<Textarea
							required
							id={"summary-" + id}
							name="summary"
							maxLength={summaryLimit}
							disabled={pending}
							placeholder={tr("Key points and agreed next steps")}
							onChange={(e) =>
								e.currentTarget.setCustomValidity(
									e.target.value.trim() ? "" : tr("Enter a summary."),
								)
							}
						/>
					</label>
					<p className="text-muted-foreground text-sm">
						{tr(
							"Only you and this client can read the summary. Check it before sharing. It cannot be edited afterwards.",
						)}
					</p>
					<Button disabled={pending}>{tr("Share summary with client")}</Button>
				</form>
			)}
			{view?.summary && view.side === "expert" && (
				<div className="grid gap-2">
					<h3 className="font-medium">{tr("Summary shared with client")}</h3>
					<p className="break-words whitespace-pre-wrap">{view.summary.text}</p>
				</div>
			)}
			{view?.side === "client" &&
				(view.phase === "Completed" || view.summary) && (
					<Button variant="outline" asChild>
						<Link to="/client/summaries/$bookingId" params={{ bookingId: id }}>
							{tr("View session summary")}
						</Link>
					</Button>
				)}
			{view?.canReview && (
				<form
					className="grid gap-3"
					onSubmit={(e) => {
						e.preventDefault();
						const data = new FormData(e.currentTarget);
						void update({
							action: "review",
							review: {
								stars: Number(data.get("rating")),
								comment: String(data.get("comment")),
							},
						});
					}}
				>
					<label>
						{tr("Rate your consultation")}
						<select
							name="rating"
							required
							defaultValue=""
							className={selectStyle}
						>
							<option value="" disabled>
								{tr("Choose a rating")}
							</option>
							{[5, 4, 3, 2, 1].map((n) => (
								<option key={n} value={n}>
									{n} / 5
								</option>
							))}
						</select>
					</label>
					<Textarea
						required
						minLength={3}
						maxLength={500}
						name="comment"
						aria-label={tr("Public review")}
						placeholder={tr(
							"Public review · Leave out names and private details",
						)}
					/>
					<Button disabled={pending}>{tr("Publish review")}</Button>
				</form>
			)}
			{view?.reviewed && view.side === "client" && (
				<p>{tr("Thanks for reviewing this consultation.")}</p>
			)}
		</section>
	);
}
