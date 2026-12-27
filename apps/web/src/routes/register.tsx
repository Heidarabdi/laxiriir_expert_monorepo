import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthCard } from "@/components/auth-card";
import { RegisterForm } from "@/components/auth-forms";
import { useText } from "@/lib/language";

export const Route = createFileRoute("/register")({ component: RegisterPage });

function RegisterPage() {
	const t = useText();
	return (
		<AuthCard
			className="max-w-[480px]"
			description={t("Join Laxiriir to consult experts or grow your practice")}
			footer={
				<p className="text-muted-foreground w-full text-center text-sm">
					{t("Already have an account?")}{" "}
					<Link
						className="text-primary font-medium hover:underline"
						to="/login"
					>
						{t("Log In")}
					</Link>
				</p>
			}
			title={t("Create your account")}
		>
			<RegisterForm />
		</AuthCard>
	);
}
