import { describe, expect, it } from "vitest";
import { bookingSlots } from "./booking-slots";

const slot = {
	id: 7,
	expertId: "a",
	booked: false,
	createdAt: "2030-01-01T00:00:00Z",
	startsAt: "2030-01-02T09:00:00Z",
	endsAt: "2030-01-02T10:00:00Z",
};
const now = Date.parse(slot.createdAt);

describe("booking slot selection", () => {
	it("only selects the requested time while it is in the latest results", () => {
		const other = { ...slot, id: 8 };
		expect(bookingSlots([], "a", 7, now).selected).toBeUndefined();
		expect(bookingSlots([other, slot], "a", 7, now).selected).toBe(slot);
		expect(bookingSlots([other], "a", 7, now).selected).toBeUndefined();
		expect(bookingSlots([other], "a", 8, now).selected).toBe(other);
	});

	it.each([
		{ ...slot, booked: true },
		{ ...slot, expertId: "b" },
		{ ...slot, startsAt: slot.createdAt },
	])("excludes unavailable times from display and submission", (invalid) => {
		expect(bookingSlots([invalid], "a", 7, now)).toEqual({
			slots: [],
			selected: undefined,
		});
	});
});
