import { and, eq, gt, lte, or } from "drizzle-orm";
import { bookings } from "./db/consultation-schema.ts";
import { notifications } from "./db/engagement-schema.ts";
import type { AppDatabase } from "./db/postgres.ts";
import { userPreferences } from "./db/workspace-schema.ts";
import { currentPolicy } from "./marketplace.ts";

declare module "fastify" {
	interface FastifyInstance {
		alerts: AlertHub;
	}
}
export class AlertHub {
	private users = new Map<string, Set<() => void>>();
	subscribe(id: string, notify: () => void) {
		const users = this.users;
		const callbacks = users.get(id) ?? new Set<() => void>();
		users.set(id, callbacks);
		callbacks.add(notify);
		return () => {
			callbacks.delete(notify);
			if (!callbacks.size) users.delete(id);
		};
	}
	// Call only after the transaction commits. No private data travels over the socket.
	changed(...ids: string[]) {
		for (const id of new Set(ids))
			for (const notify of this.users.get(id) ?? []) notify();
	}
}
export async function reminders(db: AppDatabase, id: string, now = new Date()) {
	const { dashboard } = (await currentPolicy(db)).policy;
	if (!dashboard.reminders) return new Set<string>();
	const rows = await db
		.select({ booking: bookings, enabled: userPreferences.inAppBookingUpdates })
		.from(bookings)
		.leftJoin(userPreferences, eq(userPreferences.userId, id))
		.where(
			and(
				or(eq(bookings.clientUserId, id), eq(bookings.expertId, id)),
				eq(bookings.status, "confirmed"),
				gt(bookings.startsAt, now),
				lte(
					bookings.startsAt,
					new Date(+now + dashboard.reminderMinutes * 60000),
				),
			),
		);
	const due = rows.filter((r) => r.enabled !== false);
	const values = due.map(({ booking: b }) => ({
		id: "reminder:" + JSON.stringify([id, b.id, +b.startsAt]),
		userId: id,
		type: "consultation",
		title: "Upcoming consultation",
		message: b.startsAt.toISOString(),
		href:
			(b.clientUserId === id ? "/client/bookings/" : "/expert/sessions/") +
			encodeURIComponent(b.id),
	}));
	if (values.length)
		await db.insert(notifications).values(values).onConflictDoNothing();
	return new Set(values.map((v) => v.id));
}
