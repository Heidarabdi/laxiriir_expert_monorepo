import {
	attendanceLabel,
	type RoomAction,
	type RoomView,
	type Signal,
} from "@repo/contracts/room";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/hooks/use-auth";
import { useConversation, useSendMessage } from "@/hooks/use-workspace";
import { Call } from "./call";
import { panel, request, selectStyle } from "./shared";

function Chat({ id }: { id: string }) {
	const { data: user } = useCurrentUser();
	const { data, refetch, error } = useConversation(id);
	const send = useSendMessage();
	const [body, set] = useState("");
	const log = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const timer = setInterval(
			() => void refetch({ cancelRefetch: false }),
			4000,
		);
		return () => clearInterval(timer);
	}, [refetch]);
	const count = data?.messages.length;
	useEffect(() => {
		if (count && log.current) log.current.scrollTop = log.current.scrollHeight;
	}, [count]);
	return (
		<div className="grid min-w-0 gap-3">
			<h3 className="font-medium">Session chat</h3>
			<div
				ref={log}
				role="log"
				className="bg-muted grid h-52 content-start gap-3 overflow-y-auto rounded-xl p-3"
			>
				{!count && (
					<p className="text-sm">
						Messages here also appear in your booking conversation.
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
						<small>{new Date(m.createdAt).toLocaleTimeString()}</small>
					</div>
				))}
			</div>
			<form
				className="grid gap-2"
				onSubmit={(e) => {
					e.preventDefault();
					if (body.trim() && !send.isPending)
						send.mutate(
							{ bookingId: id, message: { body: body.trim() } },
							{ onSuccess: () => set("") },
						);
				}}
			>
				<Textarea
					aria-label="Session message"
					readOnly={send.isPending}
					maxLength={4000}
					required
					value={body}
					onChange={(e) => set(e.target.value)}
					placeholder="Write a message"
				/>
				<Button disabled={send.isPending || !body.trim()}>Send message</Button>
			</form>
			{(send.error || error) && (
				<p role="alert">Unable to sync chat. Check your connection.</p>
			)}
		</div>
	);
}

export function ConsultationRoom({ id }: { id: string }) {
	const cache = useQueryClient();
	const [view, set] = useState<RoomView>();
	const [joined, join] = useState(false);
	const [error, fail] = useState("");
	const [pending, wait] = useState(false);
	const signal = useRef<Signal | undefined>(undefined);
	const sequence = useRef(0);
	const send = useCallback((s?: Signal) => {
		signal.current = s;
	}, []);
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
				set(next);
				if (next.phase !== "Live" || command.action === "leave") join(false);
				else if (command.action === "join") join(true);
				if (command.action === "confirm" || command.action === "review")
					void cache.invalidateQueries();
			} catch (e) {
				if (n === sequence.current) {
					fail(e instanceof Error ? e.message : "Could not reach the room.");
					if (command.action === "pulse" || command.action === "leave")
						join(false);
				}
			} finally {
				if (!silent) wait(false);
			}
		},
		[id, cache],
	);
	useEffect(() => {
		void update({ action: "status" });
		return () => {
			sequence.current++;
		};
	}, [update]);
	useEffect(() => {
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
				? 3500
				: view?.phase === "Scheduled"
					? Math.max(1000, Math.min(view.start - view.now, 30000))
					: 15000,
		);
		return () => clearTimeout(timer);
	}, [view, joined, pending, update]);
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
					{view?.format ?? "Consultation"} room
				</h2>
				<span className="bg-muted rounded-full px-3 py-1 text-sm">
					{view?.phase ?? "Connecting…"}
				</span>
			</div>
			{error && (
				<div role="alert">
					{error}{" "}
					<Button
						variant="outline"
						onClick={() => void update({ action: "status" })}
					>
						Refresh
					</Button>
				</div>
			)}
			{view?.phase === "Scheduled" && (
				<p>
					Opens at {new Date(view.start).toLocaleString()} in your time zone.
				</p>
			)}
			{view?.phase === "Payment required" && (
				<p>
					{view.side === "client"
						? "Submit your simulated payment below. "
						: ""}
					The room opens after payment approval at the scheduled time.
				</p>
			)}
			{view?.phase === "Live" && (
				<>
					<p className="text-sm">
						{view.peerOnline
							? "Other participant present"
							: "Waiting for the other participant"}{" "}
						· {Math.ceil((view.end - view.now) / 60000)} min remaining
					</p>
					{joined ? (
						<>
							<div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
								{view.format !== "Live chat" && (
									<Call
										side={view.side}
										video={view.format === "Video"}
										signal={view.signal}
										send={send}
									/>
								)}
								<Chat id={id} />
							</div>
							<Button
								variant="outline"
								onClick={() => {
									join(false);
									void update({ action: "leave" });
								}}
							>
								Leave room
							</Button>
						</>
					) : (
						<Button
							disabled={pending}
							onClick={() => void update({ action: "join" })}
						>
							Join consultation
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
							Confirm consultation completed
						</Button>
					) : (
						<p>
							{view.confirmed
								? "Waiting for the other participant to confirm."
								: "Attendance incomplete. Contact support or raise a dispute."}
						</p>
					)}
				</>
			)}
			{view?.phase === "In review" && (
				<p>Settlement is on hold while an admin reviews the dispute.</p>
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
						Rate your consultation
						<select
							name="rating"
							required
							defaultValue=""
							className={selectStyle}
						>
							<option value="" disabled>
								Choose a rating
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
						aria-label="Public review"
						placeholder="Public review · Leave out names and private details"
					/>
					<Button disabled={pending}>Publish review</Button>
				</form>
			)}
			{view?.reviewed && view.side === "client" && (
				<p>Thanks for reviewing this consultation.</p>
			)}
		</section>
	);
}
