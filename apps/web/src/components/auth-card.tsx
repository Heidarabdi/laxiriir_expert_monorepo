import { Link } from "@tanstack/react-router";
import { VideoIcon } from "lucide-react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { LanguageSwitch, useText } from "@/lib/language";
import { cn } from "@/lib/utils";

interface AuthCardProps {
	children: React.ReactNode;
	className?: string;
	description: string;
	footer?: React.ReactNode;
	title: string;
}

export function AuthCard({
	children,
	className,
	description,
	footer,
	title,
}: AuthCardProps) {
	const t = useText();
	return (
		<main className="auth-canvas flex min-h-svh items-center justify-center px-3 py-6 sm:p-10">
			<div className={cn("w-full max-w-[440px]", className)}>
				<Card className="bg-surface gap-5 py-6 shadow-lg [--card-spacing:--spacing(5)] sm:gap-6 sm:py-9 sm:[--card-spacing:--spacing(9)]">
					<CardHeader className="items-center justify-items-center gap-2 text-center">
						<Link
							aria-label={t("Laxiriir Expert home")}
							className="bg-primary text-primary-foreground mb-1 flex size-10 items-center justify-center rounded-xl"
							to="/"
						>
							<VideoIcon className="size-[22px]" />
						</Link>
						<LanguageSwitch />
						<CardTitle className="text-[22px] font-bold text-balance">
							{title}
						</CardTitle>
						<CardDescription className="text-pretty">
							{description}
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-5">
						{children}
						{footer}
					</CardContent>
				</Card>
			</div>
		</main>
	);
}
