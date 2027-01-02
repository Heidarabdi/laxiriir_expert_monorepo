import { serviceSchema, servicesSchema } from "@repo/contracts/marketplace";
import { z } from "zod";

export const bookingStatusSchema = z.enum(["cancelled", "confirmed"]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const expertSchema = z.object({
	sponsoredUntil: z.number().optional(),
	reviews: z
		.array(z.object({ stars: z.number(), comment: z.string(), at: z.number() }))
		.optional(),
	services: servicesSchema.optional(),
	credentialsChecked: z.boolean().optional(),
	languages: z.string().nullish(),
	location: z.string().nullish(),
	avatarUrl: z.string().url(),
	bio: z.string(),
	category: z.string(),
	createdAt: z.string().datetime(),
	displayName: z.string(),
	hourlyRateCents: z.number().int().nonnegative(),
	id: z.string(),
	title: z.string(),
	updatedAt: z.string().datetime(),
});
export type ExpertSummary = z.infer<typeof expertSchema>;

export const expertProfileInputSchema = z.object({
	avatarUrl: z.string().url(),
	bio: z.string().trim().min(40).max(1200),
	category: z.string().trim().min(2).max(80),
	displayName: z.string().trim().min(2).max(100),
	hourlyRateCents: z.number().int().min(0).max(1_000_000),
	title: z.string().trim().min(2).max(120),
});
export type ExpertProfileInput = z.infer<typeof expertProfileInputSchema>;

export const expertResponseSchema = z.object({ expert: expertSchema });
export type ExpertResponse = z.infer<typeof expertResponseSchema>;

export const availabilitySlotSchema = z.object({
	booked: z.boolean(),
	createdAt: z.string().datetime(),
	endsAt: z.string().datetime(),
	expertId: z.string(),
	id: z.number().int().positive(),
	startsAt: z.string().datetime(),
});
export type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

export const bookingSchema = z.object({
	terms: z
		.object({
			revision: z.number(),
			service: serviceSchema.extend({
				minutes: z.number().positive(),
				priceCents: z.number().int().nonnegative(),
			}),
			policy: z.object({
				cancellationHours: z.number(),
				reschedules: z.number(),
				commission: z.number(),
				lateRefund: z.number(),
				disputeHours: z.number(),
				holdHours: z.number(),
				graceMinutes: z.number(),
			}),
		})
		.nullish(),
	reschedules: z.number().optional(),
	availabilitySlotId: z.number().int().positive(),
	clientUserId: z.string(),
	createdAt: z.string().datetime(),
	endsAt: z.string().datetime(),
	expert: expertSchema,
	id: z.string(),
	startsAt: z.string().datetime(),
	status: bookingStatusSchema,
});
export type BookingDetail = z.infer<typeof bookingSchema>;

export const expertListResponseSchema = z.object({
	experts: z.array(expertSchema),
});
export type ExpertListResponse = z.infer<typeof expertListResponseSchema>;

export const availabilityListResponseSchema = z.object({
	slots: z.array(availabilitySlotSchema),
});
export type AvailabilityListResponse = z.infer<
	typeof availabilityListResponseSchema
>;

export const availabilityResponseSchema = z.object({
	slot: availabilitySlotSchema,
});
export type AvailabilityResponse = z.infer<typeof availabilityResponseSchema>;

export const bookingResponseSchema = z.object({ booking: bookingSchema });
export type BookingResponse = z.infer<typeof bookingResponseSchema>;

export const bookingListResponseSchema = z.object({
	bookings: z.array(bookingSchema),
});
export type BookingListResponse = z.infer<typeof bookingListResponseSchema>;

export const adminBookingSchema = z.object({
	client: z.object({
		displayName: z.string(),
		email: z.string().email(),
		id: z.string(),
	}),
	createdAt: z.string().datetime(),
	endsAt: z.string().datetime(),
	expert: expertSchema,
	id: z.string(),
	startsAt: z.string().datetime(),
	status: bookingStatusSchema,
});
export type AdminBookingDetail = z.infer<typeof adminBookingSchema>;

export const adminBookingListResponseSchema = z.object({
	bookings: z.array(adminBookingSchema),
});
export type AdminBookingListResponse = z.infer<
	typeof adminBookingListResponseSchema
>;

export const expertBookingScopeSchema = z.enum(["upcoming", "past"]);
export type ExpertBookingScope = z.infer<typeof expertBookingScopeSchema>;

export const expertBookingQuerySchema = z.object({
	scope: expertBookingScopeSchema.default("upcoming"),
});

export const expertBookingSchema = z.object({
	terms: bookingSchema.shape.terms,
	availabilitySlotId: z.number().int().positive(),
	client: z.object({
		displayName: z.string().nullable(),
		id: z.string(),
	}),
	createdAt: z.string().datetime(),
	endsAt: z.string().datetime(),
	id: z.string(),
	startsAt: z.string().datetime(),
	status: bookingStatusSchema,
});
export type ExpertBookingDetail = z.infer<typeof expertBookingSchema>;

export const expertBookingListResponseSchema = z.object({
	bookings: z.array(expertBookingSchema),
});
export type ExpertBookingListResponse = z.infer<
	typeof expertBookingListResponseSchema
>;

export const expertDashboardSummarySchema = z.object({
	nextBooking: expertBookingSchema.nullable(),
	openAvailability: z.number().int().nonnegative(),
	pastBookings: z.number().int().nonnegative(),
	upcomingBookings: z.number().int().nonnegative(),
});
export type ExpertDashboardSummary = z.infer<
	typeof expertDashboardSummarySchema
>;

export const createBookingInputSchema = z.object({
	policyRevision: z.number().int().nonnegative().optional(),
	service: serviceSchema.optional(),
	availabilitySlotId: z.number().int().positive(),
});
export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export const availabilityInputSchema = z
	.object({
		endsAt: z.string().datetime(),
		startsAt: z.string().datetime(),
	})
	.refine((input) => new Date(input.endsAt) > new Date(input.startsAt), {
		message: "endsAt must be after startsAt",
		path: ["endsAt"],
	});
export type AvailabilityInput = z.infer<typeof availabilityInputSchema>;

export const expertParamsSchema = z.object({
	id: z.string().trim().min(1),
});

export const bookingParamsSchema = z.object({
	id: z.string().trim().min(1),
});

export const availabilityParamsSchema = z.object({
	id: z.coerce.number().int().positive(),
});

export const errorResponseSchema = z.object({ message: z.string() });
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const emptyResponseSchema = z.null();
