import { PublicShell } from "@/components/public-shell";

export function StaticPage({
	children,
	eyebrow,
	title,
}: {
	children: React.ReactNode;
	eyebrow: string;
	title: string;
}) {
	return (
		<PublicShell>
			<main id="main-content" className="landing-revised min-h-[70svh]">
				<section className="border-b bg-[var(--revised-section)] py-14 md:py-20">
					<div className="revised-container">
						<div className="max-w-2xl">
							<p className="font-medium text-primary text-sm uppercase tracking-[0.18em]">
								{eyebrow}
							</p>
							<h1 className="revised-section-title mt-3">{title}</h1>
						</div>
					</div>
				</section>
				<section className="revised-container py-12 md:py-16">
					<div className="max-w-3xl space-y-5 text-lg text-muted-foreground leading-8">
						{children}
					</div>
				</section>
			</main>
		</PublicShell>
	);
}
