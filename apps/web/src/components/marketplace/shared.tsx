import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ComponentProps, useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/hooks/use-auth";
import { API_BASE_URL } from "@/lib/api";
import { useText as useDashboardText } from "@/lib/language";

export async function request<T>(
	path: string,
	method = "GET",
	data?: unknown,
): Promise<T> {
	const response = await fetch(API_BASE_URL + "/api/v1/marketplace/" + path, {
		method,
		credentials: "include",
		...(data
			? {
					body: JSON.stringify(data),
					headers: { "Content-Type": "application/json" },
				}
			: {}),
	});
	if (!response.ok) {
		const error = await response.json().catch(() => null);
		throw new Error(
			error?.message ?? "Could not complete the request. Try again.",
		);
	}
	return response.json();
}
export function useResource<T>(path: string) {
	const { data: user } = useCurrentUser();
	return useQuery({
		queryKey: ["marketplace", path, user?.userId],
		queryFn: () => request<T>(path),
		enabled: !!user,
		retry: false,
	});
}
export function useSave(path: string, method = "POST") {
	const cache = useQueryClient();
	return useMutation({
		mutationFn: (data: unknown) => request(path, method, data),
		onSuccess: () => cache.invalidateQueries(),
	});
}
export function Save({
	action,
	label,
	disabled = false,
}: {
	action: ReturnType<typeof useSave>;
	label: string;
	disabled?: boolean;
}) {
	const tr = useDashboardText();
	return (
		<div className="flex flex-wrap items-center gap-3">
			<Button type="submit" disabled={disabled || action.isPending}>
				{action.isPending ? tr("Saving…") : label}
			</Button>
			{action.error && (
				<p role="alert" className="text-destructive">
					{action.error.message}
				</p>
			)}
		</div>
	);
}
export function Field({
	label,
	...props
}: ComponentProps<typeof Input> & { label: string }) {
	const id = useId();
	return (
		<label htmlFor={id} className="grid min-w-0 gap-2 text-sm font-medium">
			{label}
			<Input id={id} required {...props} />
		</label>
	);
}
export const selectStyle =
	"h-10 w-full rounded-lg border bg-background px-3 text-sm";
export const panel =
	"mb-6 grid min-w-0 gap-5 rounded-xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6";
