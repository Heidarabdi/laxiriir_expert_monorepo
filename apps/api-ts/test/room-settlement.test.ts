import { defaults, type EventRow, type Session } from "@repo/contracts/finance";
import { defaultPolicy } from "@repo/contracts/marketplace";
import { expect, it } from "vitest";
import { sessionItem } from "../src/finance.js";

const booking: Session = {
	account: "session",
	expert: "expert",
	client: "client",
	name: "Test session",
	start: 0,
	end: 3600000,
	price: 10000,
	policy: defaultPolicy,
	cancelled: false,
};
const paid: EventRow = {
	actor: "admin",
	id: 1,
	createdAt: new Date(0).toISOString(),
	entry: {
		action: "approve",
		role: "admin",
		reference: "",
		fee: 0,
		reason: "Test",
		method: "",
		end: booking.end,
		amount: booking.price,
		rate: 0,
	},
};
const attendance = { first: 0, last: 600000, seconds: 600 };
it("requires exactly one attending participant through the grace period for a no-show decision", () => {
	const options = (presence: Session["attendance"], now = booking.end) =>
		sessionItem(
			{ ...booking, attendance: presence },
			[paid],
			"admin",
			defaults,
			now,
		).actions;
	expect(options({})).toEqual([]);
	expect(options({ expert: attendance }, 599999)).toEqual([]);
	expect(options({ expert: { ...attendance, seconds: 599 } })).toEqual([]);
	expect(options({ expert: attendance })).toEqual(["clientMiss"]);
	expect(options({ client: attendance })).toEqual(["expertMiss"]);
	expect(options({ expert: attendance, client: attendance })).toEqual([
		"complete",
	]);
});
it("does not charge commission for a missed session", () => {
	for (const action of ["clientMiss", "expertMiss"] as const) {
		const result = sessionItem(
			booking,
			[
				paid,
				{
					...paid,
					id: 2,
					entry: {
						...paid.entry,
						action,
						rate: action === "expertMiss" ? 100 : 0,
					},
				},
			],
			"admin",
			defaults,
			booking.end,
		);
		expect(result.commission).toBe(0);
		expect(result.earned).toBe(action === "expertMiss" ? 0 : booking.price);
		expect(result.earned + result.refund).toBe(booking.price);
	}
});
