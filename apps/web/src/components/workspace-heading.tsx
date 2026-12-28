export function WorkspaceHeading({
	actions,
	description,
	eyebrow,
	title,
}: {
	actions?: React.ReactNode;
	description: string;
	eyebrow: string;
	title: string;
}) {
	return (
		<header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
			<div className="flex min-w-0 flex-col gap-1.5 sm:flex-1 sm:basis-72">
				<p className="text-primary text-xs font-semibold tracking-widest uppercase">
					{eyebrow}
				</p>
				<h1 className="font-heading text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-3xl">
					{title}
				</h1>
				<p className="text-muted-foreground max-w-prose text-sm leading-relaxed text-pretty">
					{description}
				</p>
			</div>
			{actions ? (
				<div className="flex max-w-full flex-wrap items-center gap-2 max-sm:[&>*]:w-full">
					{actions}
				</div>
			) : null}
		</header>
	);
}
