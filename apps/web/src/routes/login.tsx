import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth-card";
import { LoginForm } from "@/components/auth-forms";
import { useText } from "@/lib/language";

export const Route = createFileRoute("/login")({ component: LoginPage });

function LoginPage() {
	const t = useText();
	return (
		<AuthCard
			description={t("Enter your credentials to access your account")}
			footer={
				<p className="text-muted-foreground w-full text-center text-sm">
					{t("Don't have an account?")}{" "}
					<Link
						className="text-primary font-medium hover:underline"
						to="/register"
					>
						{t("Create an account")}
					</Link>
				</p>
			}
			title={t("Welcome back")}
		>
			<LoginForm />
		</AuthCard>
	);
}
