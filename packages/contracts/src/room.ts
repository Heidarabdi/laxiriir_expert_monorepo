import { z } from "zod";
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
export type RecordData = {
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
]);
export type RoomAction = z.infer<typeof roomAction>;
export type RoomView = {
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
