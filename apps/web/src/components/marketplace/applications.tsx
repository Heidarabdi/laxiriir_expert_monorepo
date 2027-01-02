import {
	type Application,
	applicationSchema,
	type Policy,
	reviewSchema,
	type Submission,
} from "@repo/contracts/marketplace";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { useText as useDashboardText } from "@/lib/language";
import {
	Field,
	panel,
	Save,
	selectStyle,
	useResource,
	useSave,
} from "./shared";

type Status = {
	categories: Policy["categories"];
	application: Omit<Submission, "expertId" | "name" | "createdAt"> | null;
};
export function ApplicationForm() {
	const tr = useDashboardText();
	const { data, error } = useResource<Status>("application");
	if (!data) return <p>{error?.message ?? tr("Loading application…")}</p>;
	const last = data.application;
	if (last && last.state !== "changes")
		return (
			<div className={panel}>
				<h2 className="font-semibold">
					{last.state === "submitted"
						? tr("Submitted for review")
						: last.state === "approve"
							? tr("Application approved")
							: tr("Application declined")}
				</h2>
				<p>{last.reason || "Check back here for a decision."}</p>
			</div>
		);
	return <Apply key={last?.revision} {...data} />;
}
function Apply({ categories, application }: Status) {
	const tr = useDashboardText();
	const [form, set] = useState<Application>(
		application?.details ?? {
			title: "",
			category: "",
			languages: "",
			bio: "",
			location: "",
			evidence: "",
		},
	);
	const save = useSave("application");
	const category = categories.find((c) => c.name === form.category);
	const result = applicationSchema.safeParse(form);
	return (
		<form
			className={panel}
			onSubmit={(e) => {
				e.preventDefault();
				if (result.success && category)
					save.mutate({
						details: result.data,
						revision: application?.revision ?? 0,
					});
			}}
		>
			<h2 className="text-lg font-semibold">
				{application
					? tr("Changes requested")
					: tr("Apply to offer consultations")}
			</h2>
			{application && (
				<p className="bg-muted rounded-lg p-3">{application.reason}</p>
			)}
			<Field
				label={tr("Professional title")}
				value={form.title}
				onChange={(e) => set({ ...form, title: e.target.value })}
			/>
			<label>
				{tr("Specialty")}
				<select
					required
					className={selectStyle}
					value={category?.name ?? ""}
					onChange={(e) => set({ ...form, category: e.target.value })}
				>
					<option value="">{tr("Choose a category")}</option>
					{categories.map((c) => (
						<option key={c.name}>{c.name}</option>
					))}
				</select>
			</label>
			<div className="grid gap-4 sm:grid-cols-2">
				<Field
					label={tr("Languages")}
					value={form.languages}
					onChange={(e) => set({ ...form, languages: e.target.value })}
				/>
				<Field
					label={tr("City or region")}
					value={form.location}
					onChange={(e) => set({ ...form, location: e.target.value })}
				/>
			</div>
			<label htmlFor="bio">
				{tr("Public bio (40–1200 characters)")}
				<Textarea
					id="bio"
					required
					minLength={40}
					maxLength={1200}
					value={form.bio}
					onChange={(e) => set({ ...form, bio: e.target.value })}
				/>
			</label>
			<div className="bg-muted grid gap-2 rounded-lg p-4">
				<strong>{tr("Private review · Test information only")}</strong>
				<p className="text-sm">{category?.requirement}</p>
				<p className="text-sm">
					{tr(
						"Describe a fictional ID and sample qualifications. Never enter real passport numbers, personal documents or private links.",
					)}
				</p>
				<label htmlFor="evidence">
					{tr("Test evidence (10–800 characters)")}
					<Textarea
						id="evidence"
						required
						minLength={10}
						maxLength={800}
						value={form.evidence}
						onChange={(e) => set({ ...form, evidence: e.target.value })}
					/>
				</label>
			</div>
			{form.evidence && !result.success && (
				<p role="alert">{result.error.issues[0]?.message}</p>
			)}
			<Save
				action={save}
				label={
					application ? tr("Resubmit application") : tr("Submit application")
				}
			/>
		</form>
	);
}
export function ReviewQueue() {
	const tr = useDashboardText();
	const { data, error } = useResource<{ items: Submission[] }>("reviews");
	return (
		<section className={panel}>
			<h2 className="text-lg font-semibold">
				{tr("Applications to review ·")} {data?.items.length ?? "…"}
			</h2>
			{error && <p role="alert">{error.message}</p>}
			{data?.items.length === 0 && (
				<p className="text-muted-foreground text-sm">
					{tr("No applications waiting for review.")}
				</p>
			)}
			{data?.items.map((item) => (
				<ReviewItem key={item.revision} item={item} />
			))}
		</section>
	);
}
function ReviewItem({ item }: { item: Submission }) {
	const tr = useDashboardText();
	const { details: d } = item;
	const action = useSave("reviews/" + encodeURIComponent(item.expertId));
	const [form, set] = useState({
		revision: item.revision,
		decision: "changes",
		identityChecked: false,
		credentialsChecked: false,
		reason: "",
	});
	const valid = reviewSchema.safeParse(form);
	return (
		<details className="min-w-0 border-t pt-4 break-words">
			<summary className="cursor-pointer font-medium">
				{item.name} · {d.title} · {d.category}
			</summary>
			<form
				className="mt-4 grid gap-4"
				onSubmit={(e) => {
					e.preventDefault();
					if (valid.success) action.mutate(valid.data);
				}}
			>
				<p>
					{d.location} · {d.languages}
				</p>
				<p>{d.bio}</p>
				<div className="bg-muted rounded-lg p-4">
					<strong>{tr("Private test evidence")}</strong>
					<p>{d.evidence}</p>
				</div>
				<label>
					<input
						type="checkbox"
						checked={form.identityChecked}
						onChange={(e) =>
							set({ ...form, identityChecked: e.target.checked })
						}
					/>{" "}
					{tr("Identity checked")}
				</label>
				<label>
					<input
						type="checkbox"
						checked={form.credentialsChecked}
						onChange={(e) =>
							set({ ...form, credentialsChecked: e.target.checked })
						}
					/>{" "}
					{tr("Specialty credentials checked")}
				</label>
				<label>
					{tr("Decision")}
					<select
						className={selectStyle}
						value={form.decision}
						onChange={(e) => set({ ...form, decision: e.target.value })}
					>
						<option value="changes">{tr("Request changes")}</option>
						<option value="approve">{tr("Approve and publish")}</option>
						<option value="reject">{tr("Reject")}</option>
					</select>
				</label>
				<label htmlFor={"reason-" + item.revision}>
					{tr("Feedback for the applicant")}
					<Textarea
						id={"reason-" + item.revision}
						required
						minLength={3}
						maxLength={500}
						value={form.reason}
						onChange={(e) => set({ ...form, reason: e.target.value })}
					/>
				</label>
				{form.decision === "approve" &&
					(!form.identityChecked || !form.credentialsChecked) && (
						<p>{tr("Complete both checks before approval.")}</p>
					)}
				<Save
					action={action}
					label={tr("Send decision")}
					disabled={!valid.success}
				/>
			</form>
		</details>
	);
}
