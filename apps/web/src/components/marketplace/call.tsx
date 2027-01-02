import type { Communication, Frame, Side, Signal } from "@repo/contracts/room";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useText as useDashboardText } from "@/lib/language";
import { deviceError } from "./device-error";
import { request } from "./shared";

async function description(
	pc: RTCPeerConnection,
	id: string,
	type: Signal["type"],
): Promise<Signal> {
	await pc.setLocalDescription(
		type === "offer" ? await pc.createOffer() : await pc.createAnswer(),
	);
	if (pc.iceGatheringState !== "complete")
		await new Promise<void>((resolve) => {
			const timeout = setTimeout(resolve, 6000);
			pc.onicegatheringstatechange = () => {
				if (pc.iceGatheringState === "complete") {
					clearTimeout(timeout);
					resolve();
				}
			};
		});
	if (!pc.localDescription || pc.signalingState === "closed")
		throw Error("Call closed");
	return { type, id, sdp: pc.localDescription.sdp };
}

function monitor(
	pc: RTCPeerConnection,
	threshold: number,
	report: (bad: boolean) => void,
) {
	let streak = 0;
	return setInterval(() => {
		if (pc.connectionState !== "connected") return;
		void pc
			.getStats()
			.then((stats) => {
				let loss = 0;
				stats.forEach((row) => {
					if (
						row.type === "remote-inbound-rtp" &&
						typeof row.fractionLost === "number"
					)
						loss = Math.max(loss, row.fractionLost * 100);
				});
				streak = loss >= threshold ? streak + 1 : 0;
				report(streak >= 2);
			})
			.catch(() => {});
	}, 4000);
}
const noRoute =
	"No call connection available. Try another network and select Reconnect, or continue in chat.";
export function Call({
	id: booking,
	rules,
	emit,
	restart,
	side,
	video,
	signal,
	send,
}: {
	id: string;
	rules: Communication;
	emit: (frame: Frame) => void;
	restart: number;
	side: Side;
	video: boolean;
	signal?: Signal;
	send: (s?: Signal) => void;
}) {
	const tr = useDashboardText();
	const { turn, autoReconnect, retries, quality, audioFallback, lossPercent } =
		rules;
	const [epoch, reconnect] = useState(0);
	const attempts = useRef(0);
	const [weak, low] = useState(false);
	const [paused, pause] = useState(false);
	const [stream, setStream] = useState<MediaStream>();
	const [message, setMessage] = useState("");
	const [muted, mute] = useState(false);
	const [hidden, hide] = useState(false);
	const local = useRef<HTMLVideoElement>(null);
	const remote = useRef<HTMLVideoElement>(null);
	const mounted = useRef(false);
	const busy = useRef(false);
	const peer = useRef<RTCPeerConnection | null>(null);
	const offer = useRef("");
	const incoming = side === "expert" ? signal?.id : undefined;
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	useEffect(
		() => () => {
			for (const track of stream?.getTracks() ?? []) track.stop();
		},
		[stream],
	);
	async function start(camera: boolean) {
		if (busy.current) return;
		if (typeof RTCPeerConnection === "undefined") {
			setMessage(tr("This browser only supports chat."));
			return;
		}
		busy.current = true;
		try {
			const media = await navigator.mediaDevices.getUserMedia({
				audio: true,
				video: camera ? { height: { ideal: rules.videoHeight } } : false,
			});
			if (!mounted.current) {
				for (const track of media.getTracks()) track.stop();
				return;
			}
			attempts.current = 0;
			pause(false);
			setStream(media);
			mute(false);
			hide(false);
		} catch (error) {
			setMessage(tr(deviceError(error, camera)));
		} finally {
			busy.current = false;
		}
	}
	const received = useRef(signal);
	received.current = signal;
	useEffect(() => {
		if (!stream) return;
		low(false);
		if (local.current) local.current.srcObject = stream;
		setMessage(tr("Waiting for the other participant to start the call…"));
		if (side === "expert" && !incoming) return;
		const pc = new RTCPeerConnection({
			iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }],
		});
		peer.current = pc;
		for (const track of stream.getTracks()) pc.addTrack(track, stream);
		if (video && !stream.getVideoTracks().length && side === "client")
			pc.addTransceiver("video", { direction: "recvonly" });
		pc.ontrack = (e) => {
			if (remote.current) remote.current.srcObject = e.streams[0];
		};
		let retry: ReturnType<typeof setTimeout> | undefined;
		function recover() {
			if (peer.current !== pc || retry) return;
			if (!autoReconnect || attempts.current >= retries) {
				setMessage(tr("Connection lost. Reconnect or continue in chat."));
				return;
			}
			const delay = Math.min(15000, 2000 * 2 ** attempts.current++);
			setMessage(tr("Connection interrupted. Reconnecting…"));
			retry = setTimeout(() => {
				retry = undefined;
				if (side === "client") reconnect((n) => n + 1);
				else {
					emit({ kind: "restart" });
					recover();
				}
			}, delay);
		}
		pc.onconnectionstatechange = () => {
			if (peer.current !== pc) return;
			if (pc.connectionState === "connected") {
				clearTimeout(retry);
				retry = undefined;
				attempts.current = 0;
				setMessage(tr("Connected"));
			}
			if (["failed", "disconnected"].includes(pc.connectionState)) recover();
		};
		const stats =
			quality || audioFallback
				? monitor(pc, lossPercent, (bad) => {
						if (peer.current !== pc) return;
						low(bad);
						if (
							bad &&
							audioFallback &&
							stream.getVideoTracks().some((t) => t.enabled)
						)
							pause(true);
					})
				: undefined;
		async function connect() {
			if (turn) {
				try {
					const relay = await request<RTCConfiguration>(
						"rooms/" + encodeURIComponent(booking) + "/ice",
						"POST",
						{},
					);
					if (peer.current !== pc) return;
					pc.setConfiguration(relay);
				} catch {
					if (peer.current !== pc) return;
					setMessage(tr("Relay unavailable. Trying a direct call…"));
				}
			}
			const id = incoming ?? crypto.randomUUID();
			offer.current = id;
			if (incoming && received.current)
				await pc.setRemoteDescription({
					type: "offer",
					sdp: received.current.sdp,
				});
			const next = await description(pc, id, incoming ? "answer" : "offer");
			if (peer.current !== pc) return;
			send(next);
			if (
				!next.sdp.includes("a=candidate:") ||
				(incoming && !received.current?.sdp.includes("a=candidate:"))
			)
				setMessage(tr(noRoute));
		}
		void connect().catch(() => {
			if (peer.current === pc) recover();
		});
		return () => {
			clearTimeout(retry);
			clearInterval(stats);
			peer.current = null;
			pc.close();
			send(undefined);
		};
	}, [
		stream,
		incoming,
		send,
		side,
		video,
		booking,
		emit,
		turn,
		autoReconnect,
		retries,
		quality,
		audioFallback,
		lossPercent,
		epoch,
		restart,
	]);
	useEffect(() => {
		const camera = stream?.getVideoTracks()[0];
		if (!camera) return;
		camera.enabled = !hidden && !paused;
	}, [stream, hidden, paused]);
	useEffect(() => {
		const pc = peer.current;
		if (
			pc &&
			signal?.type === "answer" &&
			signal.id === offer.current &&
			pc.signalingState === "have-local-offer"
		) {
			if (!signal.sdp.includes("a=candidate:")) setMessage(tr(noRoute));
			void pc
				.setRemoteDescription({ type: "answer", sdp: signal.sdp })
				.catch(() => setMessage(tr("Please reconnect the call.")));
		}
	}, [signal]);
	return (
		<div className="grid gap-3">
			{!stream ? (
				<>
					<p className="text-muted-foreground text-sm">
						{tr(
							"Direct calls may reveal your IP address to the other participant. No recording. You can stay in chat.",
						)}
					</p>
					<Button type="button" onClick={() => void start(video)}>
						{video ? tr("Start video call") : tr("Start voice call")}
					</Button>
					{video && audioFallback && (
						<Button variant="outline" onClick={() => void start(false)}>
							{tr("Join with microphone only")}
						</Button>
					)}
				</>
			) : (
				<>
					<div
						className={
							video
								? "relative overflow-hidden rounded-xl bg-black"
								: "h-0 overflow-hidden"
						}
					>
						<video
							ref={remote}
							autoPlay
							playsInline
							controls
							className="aspect-video w-full object-contain"
						>
							<track kind="captions" />
						</video>
						{video && (
							<video
								ref={local}
								playsInline
								muted
								autoPlay
								className="pointer-events-none absolute top-2 right-2 w-1/4 rounded-lg shadow-lg ring-1 ring-white/30"
							>
								<track kind="captions" />
							</video>
						)}
					</div>
					<div className="flex flex-wrap gap-2 max-sm:[&>button]:flex-auto">
						<Button
							variant="outline"
							onClick={() => {
								for (const t of stream.getAudioTracks()) t.enabled = muted;
								mute(!muted);
							}}
						>
							{muted ? tr("Unmute") : tr("Mute")}
						</Button>
						{stream.getVideoTracks().length > 0 && (
							<Button
								variant="outline"
								onClick={() => {
									if (paused) {
										pause(false);
										hide(false);
									} else hide(!hidden);
								}}
							>
								{paused
									? tr("Resume video")
									: hidden
										? tr("Show camera")
										: tr("Hide camera")}
							</Button>
						)}
						<Button
							variant="outline"
							onClick={() => void remote.current?.play()}
						>
							{tr("Play audio")}
						</Button>
						<Button
							variant="outline"
							onClick={() => {
								attempts.current = 0;
								if (side === "expert") emit({ kind: "restart" });
								reconnect((n) => n + 1);
							}}
						>
							{tr("Reconnect")}
						</Button>
						<Button
							variant="destructive"
							onClick={() => {
								setStream(undefined);
								setMessage("");
							}}
						>
							{tr("End call")}
						</Button>
					</div>
				</>
			)}
			{stream && paused && (
				<p role="status">{tr("Camera paused to keep audio clear.")}</p>
			)}
			{stream && weak && quality && (
				<p role="status">{tr("Poor connection · packet loss is high")}</p>
			)}
			{message && (
				<p role="status" className="text-sm">
					{message}
				</p>
			)}
		</div>
	);
}
