import {
	type Communication,
	communicationDefaults,
	type Frame,
	type LiveEvent,
	type Signal,
} from "@repo/contracts/room";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { conversationsQueryKey } from "@/hooks/use-workspace";
import { API_BASE_URL } from "@/lib/api";

export function useLiveRoom(
	id: string,
	joined: boolean,
	rules: Communication = communicationDefaults,
) {
	const cache = useQueryClient();
	const socket = useRef<WebSocket | null>(null);
	const [online, setOnline] = useState(false);
	const [connected, setConnected] = useState(false);
	const [typing, setTyping] = useState(false);
	const [delivered, ack] = useState<Set<string>>(new Set());
	const [incoming, receive] = useState<Signal | null>();
	const [restart, bump] = useState(0);
	const outgoing = useRef<Signal | undefined>(undefined);
	const lastTyping = useRef(0);
	const emit = useCallback((frame: Frame) => {
		if (socket.current?.readyState === 1)
			socket.current.send(JSON.stringify(frame));
	}, []);
	const send = useCallback(
		(s?: Signal) => {
			outgoing.current = s;
			emit({ kind: "signal", signal: s ?? null });
		},
		[emit],
	);
	const type = useCallback(
		(active: boolean) => {
			if (!rules.typing) return;
			if (active && Date.now() - lastTyping.current < 1200) return;
			lastTyping.current = active ? Date.now() : 0;
			emit({ kind: "typing", active });
		},
		[rules.typing, emit],
	);
	useEffect(() => {
		if (!joined || !rules.sockets || typeof WebSocket === "undefined") return;
		let stop = false;
		let attempt = 0;
		let timer: ReturnType<typeof setTimeout>;
		let typingTimer: ReturnType<typeof setTimeout>;
		const sync = () =>
			void cache.invalidateQueries({
				queryKey: [...conversationsQueryKey, id],
			});
		function open() {
			if (stop) return;
			const url = new URL(
				API_BASE_URL +
					"/api/v1/marketplace/rooms/" +
					encodeURIComponent(id) +
					"/live",
				location.origin,
			);
			url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
			const ws = new WebSocket(url);
			socket.current = ws;
			ws.onmessage = (message) => {
				if (stop || socket.current !== ws) return;
				const event = JSON.parse(message.data) as LiveEvent;
				switch (event.kind) {
					case "ready":
						setConnected(true);
						attempt = 0;
						sync();
						if (outgoing.current)
							emit({ kind: "signal", signal: outgoing.current });
						break;
					case "messages":
					case "read":
						sync();
						break;
					case "presence":
						setOnline(event.online);
						if (!event.online) setTyping(false);
						if (event.online && outgoing.current)
							emit({ kind: "signal", signal: outgoing.current });
						break;
					case "typing":
						setTyping(event.active);
						clearTimeout(typingTimer);
						typingTimer = setTimeout(() => setTyping(false), 3000);
						break;
					case "delivered":
						ack((previous) => new Set([...previous, event.id].slice(-200)));
						break;
					case "signal":
						receive(event.signal);
						break;
					case "restart":
						bump((n) => n + 1);
						break;
				}
			};
			ws.onclose = (event) => {
				if (stop || socket.current !== ws) return;
				setConnected(false);
				setTyping(false);
				setOnline(false);
				receive(undefined);
				if (
					event.code !== 4001 &&
					event.code !== 1008 &&
					rules.autoReconnect &&
					attempt < rules.retries
				) {
					timer = setTimeout(open, Math.min(1000 * 2 ** attempt++, 15000));
				}
			};
		}
		open();
		return () => {
			stop = true;
			clearTimeout(timer);
			clearTimeout(typingTimer);
			socket.current?.close();
			socket.current = null;
			setConnected(false);
			setOnline(false);
			setTyping(false);
			receive(undefined);
		};
	}, [
		id,
		joined,
		rules.sockets,
		rules.retries,
		rules.autoReconnect,
		cache,
		emit,
	]);
	return {
		connected,
		online,
		emit,
		send,
		type,
		typing,
		delivered,
		incoming,
		restart,
		outgoing,
	};
}
