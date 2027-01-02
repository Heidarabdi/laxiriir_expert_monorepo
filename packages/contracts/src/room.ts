import { z } from "zod";
export const communicationDefaults = {
	sockets: true,
	typing: true,
	receipts: true,
	presence: true,
	autoReconnect: true,
	deviceCheck: true,
	quality: true,
	audioFallback: true,
	media: true,
	turn: false,
	pollSeconds: 5,
	retries: 5,
	lossPercent: 8,
	videoHeight: 480 as const,
};
export const communicationSchema = z.object({
	sockets: z.boolean(),
	typing: z.boolean(),
	receipts: z.boolean(),
	presence: z.boolean(),
	autoReconnect: z.boolean(),
	deviceCheck: z.boolean(),
	quality: z.boolean(),
	audioFallback: z.boolean(),
	media: z.boolean(),
	turn: z.boolean(),
	pollSeconds: z.number().int().min(3).max(60),
	retries: z.number().int().min(1).max(12),
	lossPercent: z.number().int().min(1).max(50),
	videoHeight: z.union([z.literal(360), z.literal(480), z.literal(720)]),
});
export type Communication = z.infer<typeof communicationSchema>;
export const feedback = z.object({
	stars: z.number().int().min(1).max(5),
	comment: z.string().trim().min(3).max(500),
});
export type Side = "expert" | "client";
export type Presence = {
	first: number;
	last: number;
	seconds: number;
	left?: boolean;
	confirmed?: number;
};
export type Attendance = Partial<Record<Side, Presence>>;
export const summaryLimit = 2000;
export type RecordData = {
	summary?: { text: string; sharedAt: number };
	attendance: Attendance;
	review?: z.infer<typeof feedback> & { at: number };
	completed?: number;
};
export const signal = z.object({
	id: z.string().uuid(),
	type: z.enum(["offer", "answer"]),
	sdp: z.string().min(10).max(64000),
});
export type Signal = z.infer<typeof signal>;
export const roomAction = z.discriminatedUnion("action", [
	z.object({ action: z.literal("status") }),
	z.object({ action: z.literal("join") }),
	z.object({ action: z.literal("leave") }),
	z.object({ action: z.literal("pulse"), signal: signal.optional() }),
	z.object({ action: z.literal("confirm") }),
	z.object({ action: z.literal("review"), review: feedback }),
	z.object({
		action: z.literal("shareSummary"),
		text: z.string().trim().min(1).max(summaryLimit),
	}),
]);
export type RoomAction = z.infer<typeof roomAction>;
export const liveFrame = z.discriminatedUnion("kind", [
	z.object({ kind: z.literal("typing"), active: z.boolean() }),
	z.object({ kind: z.literal("signal"), signal: signal.nullable() }),
	z.object({ kind: z.literal("delivered"), id: z.string().min(1).max(120) }),
	z.object({ kind: z.literal("restart") }),
]);
export type Frame = z.infer<typeof liveFrame>;
export type LiveEvent =
	| Frame
	| { kind: "presence"; online: boolean }
	| { kind: "messages" | "read" | "ready" };
export type RoomView = {
	communication: Communication;
	side: Side;
	format: string;
	start: number;
	end: number;
	now: number;
	phase:
		| "Cancelled"
		| "Payment required"
		| "Scheduled"
		| "Live"
		| "Ended"
		| "Completed"
		| "In review"
		| "Closed";
	peerOnline: boolean;
	canConfirm: boolean;
	confirmed: boolean;
	canReview: boolean;
	canShareSummary: boolean;
	summary?: RecordData["summary"];
	reviewed: boolean;
	attendance: Attendance;
	signal?: Signal;
};
export function attendanceLabel(attendance: Attendance) {
	return (["client", "expert"] as const)
		.map((side) => {
			const p = attendance[side];
			return (
				side +
				" · " +
				(p
					? new Date(p.first).toLocaleTimeString() +
						" · " +
						Math.floor(p.seconds / 60) +
						"m " +
						(p.seconds % 60) +
						"s" +
						(p.confirmed ? " · confirmed" : "")
					: "no check-in")
			);
		})
		.join(" / ");
}
