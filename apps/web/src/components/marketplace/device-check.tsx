import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useText as useDashboardText } from "@/lib/language";
import { deviceError } from "./device-error";

export function DeviceCheck({
	video,
	height,
}: {
	video: boolean;
	height: number;
}) {
	const tr = useDashboardText();
	const [testing, start] = useState(false);
	const [error, setError] = useState("");
	const [ready, setReady] = useState(false);
	const [level, setLevel] = useState(0);
	const preview = useRef<HTMLVideoElement>(null);
	useEffect(() => {
		if (!testing) return;
		let disposed = false;
		let stream: MediaStream | undefined;
		let audio: AudioContext | undefined;
		let timer: ReturnType<typeof setInterval>;
		function release() {
			clearInterval(timer);
			for (const track of stream?.getTracks() ?? []) track.stop();
			void audio?.close();
		}
		async function test() {
			try {
				const active = await navigator.mediaDevices.getUserMedia({
					audio: true,
					video: video ? { height: { ideal: height } } : false,
				});
				if (disposed) {
					for (const track of active.getTracks()) track.stop();
					return;
				}
				stream = active;
				if (preview.current) preview.current.srcObject = stream;
				audio = new AudioContext();
				const analyser = audio.createAnalyser();
				audio.createMediaStreamSource(stream).connect(analyser);
				setReady(true);
				const samples = new Uint8Array(analyser.fftSize);
				timer = setInterval(() => {
					analyser.getByteTimeDomainData(samples);
					const peak = samples.reduce(
						(p, x) => Math.max(p, Math.abs(x - 128)),
						0,
					);
					setLevel(Math.min(100, peak * 3));
				}, 120);
			} catch (error) {
				if (!disposed) {
					setError(tr(deviceError(error, video)));
					start(false);
				}
			}
		}
		void test();
		return () => {
			disposed = true;
			release();
		};
	}, [testing, height, video]);
	return (
		<div className="bg-muted grid gap-2 rounded-lg p-3">
			<p className="text-sm">
				{tr("Private device check · Nothing is shared during this test.")}
			</p>
			{testing && (
				<>
					{video && (
						<video
							className="aspect-video max-h-60 w-full rounded-lg bg-black"
							ref={preview}
							muted
							autoPlay
							playsInline
						>
							<track kind="captions" />
						</video>
					)}
					{ready ? (
						<label className="grid gap-1 text-sm">
							{tr("Speak to test your microphone")}
							<meter className="w-full" min={0} max={100} value={level} />
						</label>
					) : (
						<p role="status">{tr("Waiting for device access…")}</p>
					)}
				</>
			)}
			<Button
				type="button"
				variant="outline"
				onClick={() => {
					setError("");
					setReady(false);
					setLevel(0);
					start(!testing);
				}}
			>
				{testing
					? tr("Stop device check")
					: video
						? tr("Test camera and microphone")
						: tr("Test microphone")}
			</Button>
			{error && <p role="alert">{error}</p>}
		</div>
	);
}
