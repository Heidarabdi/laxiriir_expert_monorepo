import type { ExpertSummary } from "@repo/contracts/consultations";
import { somali } from "./somali";

export function searchExperts(
	experts: readonly ExpertSummary[],
	search: string,
) {
	const words = search
		.trim()
		.toLocaleLowerCase("en")
		.split(/\s+/)
		.filter(Boolean);
	return experts.filter((expert) => {
		const text = [
			expert.displayName,
			expert.title,
			expert.category,
			somali[expert.category],
			expert.languages,
			expert.location,
			expert.services?.map((item) => item.name).join(" "),
			expert.bio,
		]
			.join(" ")
			.toLocaleLowerCase("en");
		return words.every((word) => text.includes(word));
	});
}
