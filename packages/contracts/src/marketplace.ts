import { defaults, rulesSchema } from "@repo/contracts/finance";
import {
	communicationDefaults,
	communicationSchema,
} from "@repo/contracts/room";
import { z } from "zod";

const categoryName = z.string().trim().min(2).max(80);
const percent = z.number().int().min(0).max(100);
const hours = z.number().int().min(1).max(720);
export const promotionRules = z.object({
	enabled: z.boolean(),
	priceCents: z.number().int().min(0).max(1000000),
	days: z.number().int().min(1).max(90),
	slots: z.number().int().min(1).max(20),
});
export const launchPromotion = {
	enabled: false,
	priceCents: 0,
	days: 7,
	slots: 2,
};
export const dashboardSchema = z.object({
	defaultLanguage: z.enum(["en", "so"]),
	compact: z.boolean(),
	liveAlerts: z.boolean(),
	reminders: z.boolean(),
	reminderMinutes: z.number().int().min(1).max(1440),
	refreshSeconds: z.number().int().min(15).max(300),
	profileProgress: z.boolean(),
	bioTarget: z.number().int().min(30).max(500),
	weekView: z.boolean(),
	weekStarts: z.enum(["Saturday", "Sunday", "Monday"]),
	reportDays: z.number().int().min(1).max(365),
	csv: z.boolean(),
});
export type DashboardRules = z.infer<typeof dashboardSchema>;
export const dashboardDefaults: DashboardRules = {
	defaultLanguage: "en",
	compact: false,
	liveAlerts: true,
	reminders: true,
	reminderMinutes: 30,
	refreshSeconds: 60,
	profileProgress: true,
	bioTarget: 120,
	weekView: true,
	weekStarts: "Saturday",
	reportDays: 30,
	csv: true,
};
export const policySchema = z
	.object({
		dashboard: dashboardSchema.default(dashboardDefaults),
		communication: communicationSchema.default(communicationDefaults),
		promotion: promotionRules.default(launchPromotion),
		finance: rulesSchema.default(defaults),
		commission: percent,
		cancellationHours: hours,
		lateRefund: percent,
		reschedules: z.number().int().min(0).max(20),
		graceMinutes: z.number().int().min(0).max(60),
		disputeHours: hours,
		holdHours: hours,
		categories: z
			.array(
				z.object({
					name: categoryName,
					requirement: z.string().trim().min(2).max(200),
					active: z.boolean(),
				}),
			)
			.min(1)
			.max(100),
	})
	.refine(
		(p) => p.holdHours >= p.disputeHours,
		"The earnings hold must cover the dispute window.",
	)
	.refine(
		(p) => p.categories.some((c) => c.active),
		"Keep at least one category active.",
	)
	.refine(
		(p) =>
			new Set(p.categories.map((c) => c.name.toLowerCase())).size ===
			p.categories.length,
		"Use distinct category names.",
	);
export type Policy = z.infer<typeof policySchema>;
export const defaultPolicy: Policy = {
	dashboard: dashboardDefaults,
	communication: communicationDefaults,
	promotion: launchPromotion,
	finance: defaults,
	commission: 10,
	cancellationHours: 24,
	lateRefund: 50,
	reschedules: 2,
	graceMinutes: 10,
	disputeHours: 48,
	holdHours: 48,
	categories: [
		["Technology and IT", "Portfolio or documented work experience"],
		["Business and entrepreneurship", "Professional or business experience"],
		["Education and careers", "Qualifications or relevant experience"],
		["Finance and accounting", "Relevant professional credentials"],
		[
			"Legal and immigration",
			"Current authorization for the service and jurisdiction",
		],
		["Health and wellness", "Current professional license where applicable"],
	].map(([name, requirement]) => ({ name, requirement, active: true })),
};
export const serviceSchema = z.object({
	name: z.string().trim().min(2).max(70),
	format: z.enum(["Video", "Voice", "Live chat"]),
	minutes: z.number().int().min(10).max(240),
	priceCents: z.number().int().min(0).max(1000000),
});
export type Offering = z.infer<typeof serviceSchema>;
export const servicesSchema = z
	.array(serviceSchema)
	.max(10)
	.refine(
		(list) =>
			new Set(list.map((s) => s.name.toLowerCase())).size === list.length,
		"Give each service a unique name.",
	);
export const applicationSchema = z.object({
	category: categoryName,
	title: z.string().trim().min(2).max(100),
	bio: z.string().trim().min(40).max(1200),
	languages: z.string().trim().min(2).max(120),
	location: z.string().trim().min(2).max(100),
	evidence: z.string().trim().min(10).max(800),
});
export type Application = z.infer<typeof applicationSchema>;
export const reviewSchema = z
	.object({
		revision: z.number().int().positive(),
		decision: z.enum(["changes", "approve", "reject"]),
		reason: z.string().trim().min(3).max(500),
		identityChecked: z.boolean(),
		credentialsChecked: z.boolean(),
	})
	.refine(
		(r) =>
			r.decision !== "approve" || (r.identityChecked && r.credentialsChecked),
		"Complete both checks before approval.",
	);
export type Review = z.infer<typeof reviewSchema>;
export type Submission = {
	name: string;
	expertId: string;
	revision: number;
	details: Application;
	state: "submitted" | Review["decision"];
	reason: string;
	createdAt: string;
};
export type PolicyRevision = {
	revision: number;
	policy: Policy;
	actor: string;
	createdAt: string;
};
export type BookingTerms = {
	revision: number;
	policy: Omit<Policy, "categories">;
	service: Offering;
};
