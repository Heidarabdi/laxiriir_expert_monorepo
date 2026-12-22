import type { AvailabilitySlot } from "@repo/contracts/consultations";

export function bookingSlots(
	availability: readonly AvailabilitySlot[],
	expertId: string,
	slotId?: number,
	now = Date.now(),
) {
	const slots = availability.filter(
		(slot) =>
			slot.expertId === expertId &&
			!slot.booked &&
			Date.parse(slot.startsAt) > now,
	);
	return { slots, selected: slots.find((slot) => slot.id === slotId) };
}
