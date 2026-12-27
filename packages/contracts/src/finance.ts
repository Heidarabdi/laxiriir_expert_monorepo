import type { Attendance } from "@repo/contracts/room";
import { z } from "zod";
export const defaults = {
	payments: true,
	payouts: true,
	wallet: true,
	original: true,
	methods: "Manual test transfer",
	instructions: "Use a fictional payment reference only.",
	proof: "Enter a test receipt reference.",
	payoutMethods: "Manual test transfer",
	minimum: 100,
	maximum: 1000000,
	fee: 0,
	interval: 0,
	earlyRefund: 100,
	expertRefund: 100,
	missedRefund: 0,
};
const text = z.string().trim().min(2).max(400);
const methods = text.refine(
	(v) => v.split(",").every((s) => s.trim().length >= 2),
	"Separate method names with commas.",
);
const cents = z.number().int().min(0).max(100000000);
const percent = z.number().int().min(0).max(100);
export const rulesSchema = z
	.object({
		payments: z.boolean(),
		payouts: z.boolean(),
		wallet: z.boolean(),
		original: z.boolean(),
		methods,
		instructions: text,
		proof: text,
		payoutMethods: methods,
		minimum: cents,
		maximum: cents,
		fee: cents,
		interval: z.number().int().min(0).max(720),
		earlyRefund: percent,
		expertRefund: percent,
		missedRefund: percent,
	})
	.refine((r) => r.wallet || r.original, "Keep a refund destination enabled.")
	.refine(
		(r) => r.minimum > r.fee && r.maximum >= r.minimum,
		"Withdrawal minimum must exceed the fee and not exceed the maximum.",
	);
export type Rules = z.infer<typeof rulesSchema>;
export const titles = {
	sponsorRequest: "Request promotion",
	sponsorApprove: "Approve promotion",
	sponsorReject: "Reject promotion",
	sponsorStop: "End promotion",
	submit: "Submit payment",
	approve: "Approve payment",
	reject: "Reject payment",
	walletPay: "Use wallet credit",
	cancel: "Cancel as client",
	expertCancel: "Cancel as expert",
	complete: "Confirm completion",
	clientMiss: "Client missed session",
	expertMiss: "Expert missed session",
	dispute: "Open dispute",
	evidence: "Add evidence",
	resolve: "Settle dispute",
	replacement: "Grant replacement session",
	wallet: "Choose wallet credit",
	original: "Choose original method",
	authorize: "Approve refund",
	refund: "Confirm refund",
	failed: "Record failed attempt",
	request: "Request withdrawal",
	allow: "Approve withdrawal",
	deny: "Reject withdrawal",
	paid: "Confirm payout",
};
export type Action = keyof typeof titles;
export const commandSchema = z.object({
	action: z.enum(Object.keys(titles) as [Action, ...Action[]]),
	account: z.string().min(1).max(150),
	version: z.number().int().nonnegative(),
	reason: text,
	amount: cents.default(0),
	method: z.string().trim().max(400).default(""),
	reference: z.string().trim().max(100).default(""),
});
export type Command = z.infer<typeof commandSchema>;
export type Entry = Omit<Command, "version" | "account"> & {
	role: string;
	fee: number;
	end: number;
	rate: number;
};
export type EventRow = {
	id: number;
	actor: string;
	entry: Entry;
	createdAt: string;
};
export type Terms = {
	commission: number;
	holdHours: number;
	disputeHours: number;
	cancellationHours: number;
	lateRefund: number;
	graceMinutes: number;
	finance?: Rules;
};
export type Session = {
	attendance?: Attendance;
	account: string;
	client: string;
	expert: string;
	name: string;
	start: number;
	end: number;
	price: number;
	policy: Terms;
	cancelled: boolean;
};
export type Item = {
	attendance?: Attendance;
	account: string;
	version: number;
	label: string;
	status: string;
	amount: number;
	earned: number;
	commission: number;
	refund: number;
	actions: Action[];
	events: EventRow[];
	rules: Rules;
	method: string;
	until: number;
	destination: string;
	fee: number;
};
export type Summary = {
	items: Item[];
	available: number;
	pending: number;
	reserved: number;
	paid: number;
	disputed: number;
	wallet: number;
	commission: number;
	rules: Rules;
	version: number;
	canRequest: boolean;
};
export function split(
	price: number,
	refundPercent: number,
	commissionPercent: number,
) {
	const refund = Math.round((price * refundPercent) / 100);
	const commission = Math.round(((price - refund) * commissionPercent) / 100);
	return { refund, commission, earned: price - refund - commission };
}
