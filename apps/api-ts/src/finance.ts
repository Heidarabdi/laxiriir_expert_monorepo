import {
	type Action,
	defaults,
	type EventRow,
	type Item,
	type Rules,
	type Session,
	type Summary,
	split,
} from "@repo/contracts/finance";

const hour = 3600000;
export function sessionItem(
	b: Session,
	events: EventRow[],
	role: string,
	live: Rules,
	now: number,
): Item {
	const p = b.policy;
	const rules = p.finance ?? defaults;
	const last = events.at(-1);
	const find = (...actions: Action[]) =>
		events.findLast((e) => actions.includes(e.entry.action))?.entry;
	const payment = find("submit", "approve", "reject", "walletPay");
	const paid = payment?.action === "approve" || payment?.action === "walletPay";
	const pending = payment?.action === "submit";
	const outcome = find(
		"complete",
		"expertMiss",
		"clientMiss",
		"cancel",
		"expertCancel",
	);
	const decision = find("resolve", "replacement");
	const contested = !!find("dispute") && !decision;
	const decisionIndex = events.findLastIndex(
		(e) => e.entry.action === "resolve",
	);
	const after = events.slice(decisionIndex + 1);
	const destination =
		after.find(
			(e) => e.entry.action === "wallet" || e.entry.action === "original",
		)?.entry.action ?? "";
	const refunded = !!find("refund");
	const until = b.end + p.holdHours * hour;
	const actions: Action[] = [];
	const admin = role === "admin";
	const client = role === "client";
	const expert = role === "expert";
	const allocation =
		paid && (decision || outcome) && !contested
			? split(
					b.price,
					decision?.rate ?? outcome?.rate ?? 0,
					outcome?.action === "complete" && decision?.action !== "replacement"
						? p.commission
						: 0,
				)
			: { refund: 0, commission: 0, earned: 0 };
	let status = b.cancelled
		? "Cancelled"
		: !b.price
			? "No charge"
			: pending
				? "Payment review"
				: paid
					? "Payment approved"
					: payment
						? "Payment rejected"
						: "Awaiting payment";
	if (!b.cancelled && !outcome && !contested && !decision) {
		if (client && live.payments && b.price && !pending && !paid) {
			actions.push("submit");
			if (live.wallet && rules.wallet) actions.push("walletPay");
		}
		if (admin && pending) actions.push("approve", "reject");
		if (!pending && now < b.start) {
			if (client) actions.push("cancel");
			if (expert) actions.push("expertCancel");
		}
		if (
			admin &&
			paid &&
			now >= b.end &&
			b.attendance?.expert &&
			b.attendance.client
		)
			actions.push("complete");
		if (admin && paid && now >= b.start + p.graceMinutes * 60000) {
			const expert = b.attendance?.expert;
			const client = b.attendance?.client;
			if (expert && !client && expert.seconds >= p.graceMinutes * 60)
				actions.push("clientMiss");
			if (client && !expert && client.seconds >= p.graceMinutes * 60)
				actions.push("expertMiss");
		}
	}
	if (outcome)
		status =
			outcome.action === "complete"
				? "Completed"
				: outcome.action === "clientMiss"
					? "Client absent"
					: outcome.action === "expertMiss"
						? "Expert absent"
						: "Cancelled";
	if (
		paid &&
		!refunded &&
		!decision &&
		!contested &&
		!admin &&
		now >= b.end &&
		now < b.end + p.disputeHours * hour
	)
		actions.push("dispute");
	if (contested) {
		status = "Disputed";
		if (admin) actions.push("resolve", "replacement");
		else actions.push("evidence");
	}
	if (decision)
		status =
			decision.action === "replacement"
				? "Replacement booked"
				: "Dispute resolved";
	if (allocation.refund) {
		if (refunded) status = "Refund completed";
		else if (!destination) {
			status = "Choose refund destination";
			if (client) {
				if (rules.original && payment?.action !== "walletPay")
					actions.push("original");
				if (rules.wallet || payment?.action === "walletPay")
					actions.push("wallet");
			}
		} else if (!after.some((e) => e.entry.action === "authorize")) {
			status = "Refund review";
			if (admin) actions.push("authorize");
		} else {
			status =
				last?.entry.action === "failed" ? "Refund failed" : "Refund authorized";
			if (
				admin &&
				(allocation.refund === b.price || now >= b.end + p.disputeHours * hour)
			)
				actions.push("refund", "failed");
		}
	}
	return {
		account: b.account,
		attendance: b.attendance,
		version: last?.id ?? 0,
		status,
		actions,
		amount: b.price,
		events,
		rules,
		label: b.name + " · " + new Date(b.start).toISOString(),
		method: find("submit", "walletPay")?.method ?? "",
		until,
		destination,
		fee: 0,
		...allocation,
	};
}

export function summarize(
	sessions: Session[],
	rows: (EventRow & { account: string })[],
	role: string,
	id: string,
	rules: Rules,
	now: number,
): Summary {
	const groups = new Map<string, EventRow[]>();
	for (const row of rows) {
		const entries = groups.get(row.account) ?? [];
		entries.push(row);
		groups.set(row.account, entries);
	}
	const items: Item[] = [];
	let available = 0;
	let pending = 0;
	let reserved = 0;
	let paid = 0;
	let wallet = 0;
	let commission = 0;
	let disputed = 0;
	let version = 0;
	let lastRequest = 0;
	const admin = role === "admin";
	for (const b of sessions) {
		if (!admin && (role === "client" ? b.client : b.expert) !== id) continue;
		const events = groups.get(b.account) ?? [];
		const item = sessionItem(b, events, role, rules, now);
		items.push(item);
		commission += item.commission;
		if (item.status === "Disputed") disputed += item.amount;
		else if (now < item.until) pending += item.earned;
		else available += item.earned;
		if (events.some((e) => e.entry.action === "walletPay"))
			wallet -= item.amount;
		if (item.destination === "wallet" && item.status === "Refund completed")
			wallet += item.refund;
	}
	for (const [account, events] of groups) {
		const first = events[0];
		const last = events.at(-1);
		if (
			!last ||
			first.entry.action !== "request" ||
			(!admin && (role !== "expert" || first.actor !== id))
		)
			continue;
		const { amount, method, fee } = first.entry;
		const action = last.entry.action;
		const actions: Action[] = [];
		if (action === "paid") paid += amount;
		else if (action !== "deny") {
			reserved += amount;
			if (admin)
				actions.push(
					...(action === "request"
						? (["allow", "deny"] as const)
						: (["paid", "failed", "deny"] as const)),
				);
		}
		lastRequest = Math.max(lastRequest, Date.parse(first.createdAt));
		version = Math.max(version, last.id);
		items.unshift({
			account,
			label: "Withdrawal · " + first.createdAt,
			events,
			status:
				action === "paid"
					? "Paid"
					: action === "deny"
						? "Rejected"
						: action === "request"
							? "Withdrawal review"
							: action === "failed"
								? "Transfer failed"
								: "Authorized",
			amount,
			method,
			fee,
			actions,
			version: last.id,
			commission: 0,
			earned: 0,
			refund: 0,
			destination: "",
			rules,
			until: 0,
		});
	}
	for (const item of items) {
		if (item.amount > wallet)
			item.actions = item.actions.filter((a) => a !== "walletPay");
		if (!admin)
			item.events = item.events.map((e) => ({
				...e,
				actor: e.entry.role,
				entry: {
					...e.entry,
					reference:
						e.entry.role === role || role === "client"
							? ""
							: e.entry.action === "paid"
								? e.entry.reference
								: "",
					reason:
						role === "expert" &&
						[
							"submit",
							"reject",
							"approve",
							"refund",
							"original",
							"wallet",
						].includes(e.entry.action)
							? ""
							: e.entry.reason,
				},
			}));
	}
	available -= reserved + paid;
	return {
		items,
		available,
		pending,
		reserved,
		paid,
		wallet,
		commission,
		disputed,
		rules,
		version,
		canRequest:
			role === "expert" &&
			rules.payouts &&
			available >= rules.minimum &&
			now >= lastRequest + rules.interval * hour,
	};
}
