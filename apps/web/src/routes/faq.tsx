import { createFileRoute } from "@tanstack/react-router";

import { StaticPage } from "@/components/static-page";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";

const faqItems = [
	{
		question: "How do bookings work?",
		answer:
			"Create a client account, browse the approved expert directory, and reserve one of their open availability slots. Both you and the expert receive an immediate confirmation.",
	},
	{
		question: "How do experts join?",
		answer:
			"Register with the expert role and complete your profile. An administrator reviews your application before your public directory listing and expert workspace unlock.",
	},
	{
		question: "Where are consultation times shown?",
		answer:
			"All availability slots and scheduled sessions are automatically displayed in your device's local timezone.",
	},
	{
		question: "Can I reschedule or cancel a session?",
		answer:
			"Yes. Confirmed bookings can be rescheduled to another open slot with the same expert or cancelled up to 24 hours before the scheduled start time.",
	},
	{
		question: "Can I message an expert?",
		answer:
			"Yes. Every booking includes a private workspace conversation shared only between the client and the expert.",
	},
	{
		question: "How do I get help?",
		answer:
			"Open Support from your client or expert workspace to submit a request. Administrators track and resolve each support case directly.",
	},
] as const;

export const Route = createFileRoute("/faq")({
	head: () => ({
		meta: [
			{ title: "FAQ | Laxiriir Expert" },
			{
				content:
					"Answers about expert approval, consultation bookings, messages, and support on Laxiriir Expert.",
				name: "description",
			},
		],
	}),
	component: () => (
		<StaticPage eyebrow="FAQ" title="Common questions">
			<Accordion className="w-full" collapsible type="single">
				{faqItems.map((item) => (
					<AccordionItem key={item.question} value={item.question}>
						<AccordionTrigger className="py-5 font-medium text-base text-foreground">
							{item.question}
						</AccordionTrigger>
						<AccordionContent className="text-base text-muted-foreground leading-relaxed">
							{item.answer}
						</AccordionContent>
					</AccordionItem>
				))}
			</Accordion>
		</StaticPage>
	),
});
